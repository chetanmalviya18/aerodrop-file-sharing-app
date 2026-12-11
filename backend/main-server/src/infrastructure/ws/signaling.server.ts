import crypto from "crypto";
import http from "http";
import { WebSocket, WebSocketServer } from "ws";
import { IRoomRegistry } from "../../application/ports/room-registry.port";
import {
  MAX_SIGNALING_PAYLOAD_BYTES,
  WS_HEARTBEAT_INTERVAL_MS,
} from "../../domain/constants";
import {
  ClientSignalingMessage,
  parseClientSignalingMessage,
  ServerSignalingMessage,
} from "../../domain/signaling.types";
import { logger } from "../logging/logger";

export interface SignalingServerOptions {
  server: http.Server;
  roomRegistry: IRoomRegistry;
  path?: string;
  heartbeatIntervalMs?: number;
  idleSweepIntervalMs?: number;
}

interface TrackedSocket {
  id: string;
  ws: WebSocket;
  isAlive: boolean;
}

/**
 * WebSocket signaling coordinator for WebRTC P2P pairing and SDP/ICE relay.
 * Enforces a strict 64 KB frame cap so file binary data never traverses the server.
 */
export class SignalingServer {
  private readonly wss: WebSocketServer;
  private readonly roomRegistry: IRoomRegistry;
  private readonly peers = new Map<string, TrackedSocket>();
  private readonly heartbeatTimer: NodeJS.Timeout;
  private readonly sweepTimer: NodeJS.Timeout;

  constructor(options: SignalingServerOptions) {
    this.roomRegistry = options.roomRegistry;
    this.wss = new WebSocketServer({
      server: options.server,
      path: options.path ?? "/ws",
      maxPayload: MAX_SIGNALING_PAYLOAD_BYTES,
    });

    this.wss.on("connection", (ws) => this.handleConnection(ws));
    this.wss.on("error", (err) => {
      logger.error({ err }, "[SignalingServer] WebSocketServer error");
    });

    const heartbeatMs = options.heartbeatIntervalMs ?? WS_HEARTBEAT_INTERVAL_MS;
    this.heartbeatTimer = setInterval(() => this.runHeartbeat(), heartbeatMs);
    this.heartbeatTimer.unref();

    const sweepMs = options.idleSweepIntervalMs ?? 60_000;
    this.sweepTimer = setInterval(() => this.runIdleSweep(), sweepMs);
    this.sweepTimer.unref();

    logger.info(
      `[SignalingServer] WebSocket signaling attached at ${options.path ?? "/ws"}`,
    );
  }

  private handleConnection(ws: WebSocket): void {
    const peerId = crypto.randomUUID();
    const tracked: TrackedSocket = { id: peerId, ws, isAlive: true };
    this.peers.set(peerId, tracked);

    logger.info(`[SignalingServer] Peer connected: ${peerId.slice(0, 8)}`);

    ws.on("pong", () => {
      tracked.isAlive = true;
    });

    ws.on("message", (data, isBinary) => {
      if (isBinary) {
        this.sendToPeer(peerId, {
          type: "error",
          code: "INVALID_MESSAGE",
          message: "Binary frames are not permitted on signaling channel.",
        });
        return;
      }

      const raw = typeof data === "string" ? data : data.toString("utf8");
      if (Buffer.byteLength(raw, "utf8") > MAX_SIGNALING_PAYLOAD_BYTES) {
        this.sendToPeer(peerId, {
          type: "error",
          code: "PAYLOAD_TOO_LARGE",
          message: "Signaling message exceeds maximum allowed size.",
        });
        return;
      }

      const message = parseClientSignalingMessage(raw);
      if (!message) {
        this.sendToPeer(peerId, {
          type: "error",
          code: "INVALID_MESSAGE",
          message: "Malformed or unsupported signaling message.",
        });
        return;
      }

      this.handleMessage(peerId, message);
    });

    ws.on("close", () => {
      this.handleDisconnect(peerId);
    });

    ws.on("error", (err) => {
      logger.warn(
        { err, peerId: peerId.slice(0, 8) },
        "[SignalingServer] Peer socket error",
      );
      this.handleDisconnect(peerId);
    });
  }

  private handleMessage(peerId: string, msg: ClientSignalingMessage): void {
    switch (msg.type) {
      case "create-room": {
        const room = this.roomRegistry.createRoom(peerId);
        logger.info(
          `[SignalingServer] Room created: ${room.id.slice(0, 8)} (code: ${room.code})`,
        );
        this.sendToPeer(peerId, {
          type: "room-created",
          roomId: room.id,
          code: room.code,
          expiresAt: room.expiresAt,
        });
        return;
      }

      case "join-room": {
        const result = this.roomRegistry.joinRoom(peerId, msg.identifier);
        if (!result.ok) {
          this.sendToPeer(peerId, {
            type: "error",
            code: result.code,
            message: result.message,
          });
          return;
        }

        const room = result.data;
        logger.info(
          `[SignalingServer] Peer ${peerId.slice(0, 8)} joined room ${room.id.slice(0, 8)}`,
        );

        this.sendToPeer(peerId, {
          type: "room-joined",
          roomId: room.id,
          role: "receiver",
        });

        if (room.sender) {
          this.sendToPeer(room.sender.id, {
            type: "peer-joined",
            roomId: room.id,
          });
        }
        return;
      }

      case "offer": {
        const lookup = this.roomRegistry.getPeerPartner(
          msg.roomId,
          peerId,
          "sender",
        );
        if (!lookup.ok) {
          this.sendToPeer(peerId, {
            type: "error",
            code: lookup.code,
            message: lookup.message,
          });
          return;
        }
        this.sendToPeer(lookup.data.targetPeerId, {
          type: "offer",
          roomId: msg.roomId,
          sdp: msg.sdp,
        });
        return;
      }

      case "answer": {
        const lookup = this.roomRegistry.getPeerPartner(
          msg.roomId,
          peerId,
          "receiver",
        );
        if (!lookup.ok) {
          this.sendToPeer(peerId, {
            type: "error",
            code: lookup.code,
            message: lookup.message,
          });
          return;
        }
        this.sendToPeer(lookup.data.targetPeerId, {
          type: "answer",
          roomId: msg.roomId,
          sdp: msg.sdp,
        });
        return;
      }

      case "ice-candidate": {
        const lookup = this.roomRegistry.getPeerPartner(msg.roomId, peerId);
        if (!lookup.ok) {
          this.sendToPeer(peerId, {
            type: "error",
            code: lookup.code,
            message: lookup.message,
          });
          return;
        }
        this.sendToPeer(lookup.data.targetPeerId, {
          type: "ice-candidate",
          roomId: msg.roomId,
          candidate: msg.candidate,
        });
        return;
      }

      case "leave-room": {
        const notification = this.roomRegistry.leaveRoom(peerId, msg.roomId);
        if (notification?.partnerId) {
          this.sendToPeer(notification.partnerId, {
            type: "peer-left",
            roomId: notification.roomId,
            role: notification.leftRole,
          });
        }
      }
    }
  }

  private handleDisconnect(peerId: string): void {
    if (!this.peers.delete(peerId)) {
      return;
    }

    const notification = this.roomRegistry.leavePeer(peerId);
    if (notification) {
      logger.info(
        `[SignalingServer] ${notification.leftRole} left room ${notification.roomId.slice(0, 8)}`,
      );
      if (notification.partnerId) {
        this.sendToPeer(notification.partnerId, {
          type: "peer-left",
          roomId: notification.roomId,
          role: notification.leftRole,
        });
      }
    }
  }

  private sendToPeer(peerId: string, payload: ServerSignalingMessage): void {
    const target = this.peers.get(peerId);
    if (!target || target.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    target.ws.send(JSON.stringify(payload));
  }

  private runHeartbeat(): void {
    for (const [peerId, tracked] of this.peers.entries()) {
      if (!tracked.isAlive) {
        logger.warn(
          `[SignalingServer] Terminating unresponsive peer ${peerId.slice(0, 8)}`,
        );
        tracked.ws.terminate();
        this.handleDisconnect(peerId);
        continue;
      }
      tracked.isAlive = false;
      tracked.ws.ping();
    }
  }

  private runIdleSweep(): void {
    const expired = this.roomRegistry.purgeExpiredRooms();
    for (const room of expired) {
      logger.info(
        `[SignalingServer] Expired idle room ${room.id.slice(0, 8)}`,
      );
      if (room.sender) {
        this.sendToPeer(room.sender.id, {
          type: "error",
          code: "ROOM_NOT_FOUND",
          message: "Transfer room expired due to inactivity.",
        });
      }
    }
  }

  async close(): Promise<void> {
    clearInterval(this.heartbeatTimer);
    clearInterval(this.sweepTimer);

    for (const tracked of this.peers.values()) {
      tracked.ws.close(1001, "Server shutting down");
    }
    this.peers.clear();

    await new Promise<void>((resolve) => {
      this.wss.close(() => resolve());
    });
  }
}
