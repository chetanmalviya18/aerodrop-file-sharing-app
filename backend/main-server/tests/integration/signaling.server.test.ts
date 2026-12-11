import http from "http";
import { AddressInfo } from "net";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { createApp } from "../../src/app";
import { IceConfigService } from "../../src/application/services/iceConfig.service";
import { RoomService } from "../../src/application/services/room.service";
import { MAX_FILE_SIZE_BYTES } from "../../src/domain/constants";
import { ServerSignalingMessage } from "../../src/domain/signaling.types";
import { SignalingServer } from "../../src/infrastructure/ws/signaling.server";

class BufferedWsClient {
  private readonly queue: ServerSignalingMessage[] = [];
  private readonly waiters: Array<(msg: ServerSignalingMessage) => void> = [];

  constructor(readonly ws: WebSocket) {
    ws.on("message", (data) => {
      const parsed = JSON.parse(data.toString("utf8")) as ServerSignalingMessage;
      const waiter = this.waiters.shift();
      if (waiter) {
        waiter(parsed);
      } else {
        this.queue.push(parsed);
      }
    });
  }

  static async connect(url: string): Promise<BufferedWsClient> {
    const ws = new WebSocket(url);
    const client = new BufferedWsClient(ws);
    await new Promise<void>((resolve, reject) => {
      ws.once("open", () => resolve());
      ws.once("error", reject);
    });
    return client;
  }

  send(payload: unknown): void {
    this.ws.send(JSON.stringify(payload));
  }

  nextMessage(): Promise<ServerSignalingMessage> {
    const queued = this.queue.shift();
    if (queued) return Promise.resolve(queued);
    return new Promise<ServerSignalingMessage>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error("Timed out waiting for WebSocket message"));
      }, 3000);
      this.waiters.push((msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
    });
  }

  async close(): Promise<void> {
    if (
      this.ws.readyState === WebSocket.CLOSED ||
      this.ws.readyState === WebSocket.CLOSING
    ) {
      return;
    }
    await new Promise<void>((resolve) => {
      this.ws.once("close", () => resolve());
      this.ws.close();
    });
  }
}

describe("SignalingServer & System HTTP API", () => {
  let server: http.Server;
  let signalingServer: SignalingServer;
  let baseUrl: string;
  let wsUrl: string;
  const openClients: BufferedWsClient[] = [];

  beforeEach(async () => {
    const roomRegistry = new RoomService({ idleTtlMs: 60_000 });
    const iceConfigService = new IceConfigService({
      stunUrls: ["stun:stun.l.google.com:19302"],
      turnUrls: ["turn:localhost:3478"],
      turnSecret: "integration-test-secret",
    });

    const app = createApp({
      roomRegistry,
      iceConfigService,
      frontendUrl: "http://localhost:5173",
      adminUrl: "http://localhost:5174",
    });

    server = http.createServer(app);
    signalingServer = new SignalingServer({ server, roomRegistry });

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });

    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
    wsUrl = `ws://127.0.0.1:${addr.port}/ws`;
  });

  afterEach(async () => {
    await Promise.all(openClients.map((c) => c.close()));
    openClients.length = 0;
    await signalingServer.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("serves health, ice-config, rooms/stats, and logs endpoints", async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    expect(await healthRes.json()).toEqual({
      status: "OK",
      service: "aerodrop-signaling",
    });

    const iceRes = await fetch(`${baseUrl}/api/ice-config`);
    expect(iceRes.status).toBe(200);
    const iceJson = (await iceRes.json()) as {
      iceServers: Array<{ urls: string[]; username?: string; credential?: string }>;
      maxFileSizeBytes: number;
    };
    expect(iceJson.maxFileSizeBytes).toBe(MAX_FILE_SIZE_BYTES);
    expect(iceJson.iceServers).toHaveLength(2);
    expect(iceJson.iceServers[1].username).toBeTruthy();
    expect(iceJson.iceServers[1].credential).toBeTruthy();

    const statsRes = await fetch(`${baseUrl}/api/rooms/stats`);
    expect(statsRes.status).toBe(200);
    expect(await statsRes.json()).toEqual({
      activeRooms: 0,
      waitingRooms: 0,
      pairedRooms: 0,
      connectedPeers: 0,
      rooms: [],
    });

    const logsRes = await fetch(`${baseUrl}/api/logs`);
    expect(logsRes.status).toBe(200);
    expect(Array.isArray(await logsRes.json())).toBe(true);

    // Verify CORS allows both frontend and standalone admin app origins
    const frontendCorsRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "http://localhost:5173" },
    });
    expect(frontendCorsRes.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5173",
    );

    const adminCorsRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "http://localhost:5174" },
    });
    expect(adminCorsRes.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5174",
    );
  });

  it("pairs sender and receiver via code, relays SDP/ICE, blocks 3rd peer, and notifies on disconnect", async () => {
    const sender = await BufferedWsClient.connect(wsUrl);
    const receiver = await BufferedWsClient.connect(wsUrl);
    const intruder = await BufferedWsClient.connect(wsUrl);
    openClients.push(sender, receiver, intruder);

    sender.send({ type: "create-room" });
    const created = await sender.nextMessage();
    expect(created.type).toBe("room-created");
    if (created.type !== "room-created") throw new Error("Expected room-created");

    receiver.send({ type: "join-room", identifier: created.code });
    const joined = await receiver.nextMessage();
    const peerJoined = await sender.nextMessage();

    expect(joined).toEqual({
      type: "room-joined",
      roomId: created.roomId,
      role: "receiver",
    });
    expect(peerJoined).toEqual({
      type: "peer-joined",
      roomId: created.roomId,
    });

    // Relay offer -> answer -> ice-candidate
    sender.send({
      type: "offer",
      roomId: created.roomId,
      sdp: { type: "offer", sdp: "v=0-offer" },
    });
    expect(await receiver.nextMessage()).toEqual({
      type: "offer",
      roomId: created.roomId,
      sdp: { type: "offer", sdp: "v=0-offer" },
    });

    receiver.send({
      type: "answer",
      roomId: created.roomId,
      sdp: { type: "answer", sdp: "v=0-answer" },
    });
    expect(await sender.nextMessage()).toEqual({
      type: "answer",
      roomId: created.roomId,
      sdp: { type: "answer", sdp: "v=0-answer" },
    });

    sender.send({
      type: "ice-candidate",
      roomId: created.roomId,
      candidate: { candidate: "candidate:1 1 UDP 2122252543 192.0.2.1 5000 typ host" },
    });
    expect(await receiver.nextMessage()).toEqual({
      type: "ice-candidate",
      roomId: created.roomId,
      candidate: { candidate: "candidate:1 1 UDP 2122252543 192.0.2.1 5000 typ host" },
    });

    // 3rd peer rejected with ROOM_FULL
    intruder.send({ type: "join-room", identifier: created.roomId });
    const fullErr = await intruder.nextMessage();
    expect(fullErr.type).toBe("error");
    if (fullErr.type === "error") {
      expect(fullErr.code).toBe("ROOM_FULL");
    }

    // Active stats check
    const statsRes = await fetch(`${baseUrl}/api/rooms/stats`);
    const statsJson = (await statsRes.json()) as {
      activeRooms: number;
      pairedRooms: number;
      connectedPeers: number;
    };
    expect(statsJson.activeRooms).toBe(1);
    expect(statsJson.pairedRooms).toBe(1);
    expect(statsJson.connectedPeers).toBe(2);

    // Sender disconnects -> receiver notified
    await sender.close();
    expect(await receiver.nextMessage()).toEqual({
      type: "peer-left",
      roomId: created.roomId,
      role: "sender",
    });

    const statsAfter = (await (await fetch(`${baseUrl}/api/rooms/stats`)).json()) as {
      activeRooms: number;
    };
    expect(statsAfter.activeRooms).toBe(0);
  });

  it("rejects malformed JSON and binary frames with INVALID_MESSAGE", async () => {
    const client = await BufferedWsClient.connect(wsUrl);
    openClients.push(client);

    client.ws.send("not-json");
    const invalidJsonErr = await client.nextMessage();
    expect(invalidJsonErr.type).toBe("error");
    if (invalidJsonErr.type === "error") {
      expect(invalidJsonErr.code).toBe("INVALID_MESSAGE");
    }

    client.ws.send(Buffer.from([1, 2, 3, 4]), { binary: true });
    const binaryErr = await client.nextMessage();
    expect(binaryErr.type).toBe("error");
    if (binaryErr.type === "error") {
      expect(binaryErr.code).toBe("INVALID_MESSAGE");
    }
  });
});
