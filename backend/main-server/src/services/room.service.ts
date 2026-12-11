import crypto from "crypto";
import {
  DEFAULT_ROOM_IDLE_TTL_MS,
  PAIRING_CODE_ALPHABET,
  PAIRING_CODE_LENGTH,
} from "../domain/constants";
import {
  PeerRole,
  Room,
  RoomStatsDTO,
  RoomSummaryDTO,
} from "../domain/room.types";
import { SignalingErrorCode } from "../domain/signaling.types";

export interface RoomServiceOptions {
  idleTtlMs?: number;
  now?: () => number;
  idGenerator?: () => string;
  codeGenerator?: () => string;
}

export type RoomOperationResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: SignalingErrorCode; message: string };

export interface PeerLeftNotification {
  roomId: string;
  leftRole: PeerRole;
  partnerId: string | null;
}

export interface PeerPartnerLookup {
  targetPeerId: string;
  senderRole: PeerRole;
}

const defaultCodeGenerator = (): string => {
  let code = "";
  for (let i = 0; i < PAIRING_CODE_LENGTH; i++) {
    const idx = crypto.randomInt(0, PAIRING_CODE_ALPHABET.length);
    code += PAIRING_CODE_ALPHABET[idx];
  }
  return code;
};

/**
 * In-memory P2P signaling room registry enforcing 1-to-1 room isolation,
 * collision-free pairing codes, idle TTL expiry, and anonymized telemetry.
 */
export class RoomService {
  private readonly roomsById = new Map<string, Room>();
  private readonly roomIdByCode = new Map<string, string>();
  private readonly peerLocation = new Map<
    string,
    { roomId: string; role: PeerRole }
  >();

  private readonly idleTtlMs: number;
  private readonly now: () => number;
  private readonly idGenerator: () => string;
  private readonly codeGenerator: () => string;

  constructor(options: RoomServiceOptions = {}) {
    this.idleTtlMs = options.idleTtlMs ?? DEFAULT_ROOM_IDLE_TTL_MS;
    this.now = options.now ?? (() => Date.now());
    this.idGenerator = options.idGenerator ?? (() => crypto.randomUUID());
    this.codeGenerator = options.codeGenerator ?? defaultCodeGenerator;
  }

  /** Creates a new transfer room owned by `senderId`. */
  createRoom(senderId: string): Room {
    if (this.peerLocation.has(senderId)) {
      this.leavePeer(senderId);
    }

    const createdAt = this.now();
    const id = this.idGenerator();
    const code = this.generateUniqueCode();

    const room: Room = {
      id,
      code,
      state: "waiting",
      sender: { id: senderId, role: "sender", joinedAt: createdAt },
      receiver: null,
      createdAt,
      expiresAt: createdAt + this.idleTtlMs,
    };

    this.roomsById.set(id, room);
    this.roomIdByCode.set(code, id);
    this.peerLocation.set(senderId, { roomId: id, role: "sender" });

    return room;
  }

  /** Joins an existing room by `roomId` or 6-character pairing `code`. */
  joinRoom(receiverId: string, identifier: string): RoomOperationResult<Room> {
    this.purgeExpiredRooms();

    const trimmed = identifier.trim();
    const roomId =
      this.roomsById.has(trimmed)
        ? trimmed
        : this.roomIdByCode.get(trimmed.toUpperCase());

    if (!roomId) {
      return {
        ok: false,
        code: "ROOM_NOT_FOUND",
        message: "Transfer room not found or expired.",
      };
    }

    const room = this.roomsById.get(roomId);
    if (!room || room.state === "closed") {
      return {
        ok: false,
        code: "ROOM_NOT_FOUND",
        message: "Transfer room not found or expired.",
      };
    }

    if (room.sender?.id === receiverId) {
      return {
        ok: false,
        code: "UNAUTHORIZED_ROLE",
        message: "Sender cannot join their own room as a receiver.",
      };
    }

    if (room.receiver !== null) {
      return {
        ok: false,
        code: "ROOM_FULL",
        message: "This transfer room already has two connected peers.",
      };
    }

    if (this.peerLocation.has(receiverId)) {
      this.leavePeer(receiverId);
    }

    const joinedAt = this.now();
    room.receiver = { id: receiverId, role: "receiver", joinedAt };
    room.state = "paired";
    this.peerLocation.set(receiverId, { roomId: room.id, role: "receiver" });

    return { ok: true, data: room };
  }

  /**
   * Resolves the opposite peer in `roomId` for relaying SDP/ICE messages,
   * optionally validating the sender's expected role.
   */
  getPeerPartner(
    roomId: string,
    peerId: string,
    expectedRole?: PeerRole,
  ): RoomOperationResult<PeerPartnerLookup> {
    const room = this.roomsById.get(roomId);
    if (!room || room.state === "closed") {
      return {
        ok: false,
        code: "ROOM_NOT_FOUND",
        message: "Transfer room not found or expired.",
      };
    }

    let senderRole: PeerRole | null = null;
    let targetPeerId: string | null = null;

    if (room.sender?.id === peerId) {
      senderRole = "sender";
      targetPeerId = room.receiver?.id ?? null;
    } else if (room.receiver?.id === peerId) {
      senderRole = "receiver";
      targetPeerId = room.sender?.id ?? null;
    }

    if (!senderRole) {
      return {
        ok: false,
        code: "UNAUTHORIZED_ROLE",
        message: "Peer does not belong to this room.",
      };
    }

    if (expectedRole && senderRole !== expectedRole) {
      return {
        ok: false,
        code: "UNAUTHORIZED_ROLE",
        message: `Only ${expectedRole} can send this signaling message.`,
      };
    }

    if (!targetPeerId) {
      return {
        ok: false,
        code: "PEER_UNAVAILABLE",
        message: "Target peer is not connected to the room.",
      };
    }

    return { ok: true, data: { targetPeerId, senderRole } };
  }

  /** Removes a peer from a specific room if they belong to it. */
  leaveRoom(peerId: string, roomId: string): PeerLeftNotification | null {
    const location = this.peerLocation.get(peerId);
    if (!location || location.roomId !== roomId) {
      return null;
    }
    return this.leavePeer(peerId);
  }

  /** Cleans up room membership when a peer disconnects or leaves. */
  leavePeer(peerId: string): PeerLeftNotification | null {
    const location = this.peerLocation.get(peerId);
    if (!location) {
      return null;
    }

    this.peerLocation.delete(peerId);
    const room = this.roomsById.get(location.roomId);
    if (!room) {
      return null;
    }

    if (location.role === "sender") {
      const partnerId = room.receiver?.id ?? null;
      this.destroyRoom(room);
      return { roomId: room.id, leftRole: "sender", partnerId };
    }

    // Receiver left: return room to waiting state if sender is still present
    const partnerId = room.sender?.id ?? null;
    room.receiver = null;
    if (room.sender) {
      room.state = "waiting";
      room.expiresAt = this.now() + this.idleTtlMs;
    } else {
      this.destroyRoom(room);
    }

    return { roomId: room.id, leftRole: "receiver", partnerId };
  }

  /** Removes expired waiting rooms and returns them for notification/logging. */
  purgeExpiredRooms(): Room[] {
    const currentTime = this.now();
    const expired: Room[] = [];

    for (const room of this.roomsById.values()) {
      if (room.state === "waiting" && currentTime >= room.expiresAt) {
        this.destroyRoom(room);
        expired.push(room);
      }
    }

    return expired;
  }

  /** Returns anonymized aggregate stats for the monitoring dashboard. */
  getStats(): RoomStatsDTO {
    this.purgeExpiredRooms();

    const rooms: RoomSummaryDTO[] = [];
    let waitingRooms = 0;
    let pairedRooms = 0;
    let connectedPeers = 0;

    for (const room of this.roomsById.values()) {
      const peerCount = (room.sender ? 1 : 0) + (room.receiver ? 1 : 0);
      connectedPeers += peerCount;
      if (room.state === "waiting") waitingRooms++;
      if (room.state === "paired") pairedRooms++;

      rooms.push({
        roomIdPreview: room.id.slice(0, 8),
        state: room.state,
        peerCount,
        createdAt: room.createdAt,
        expiresAt: room.expiresAt,
      });
    }

    return {
      activeRooms: rooms.length,
      waitingRooms,
      pairedRooms,
      connectedPeers,
      rooms,
    };
  }

  private destroyRoom(room: Room): void {
    room.state = "closed";
    if (room.sender) this.peerLocation.delete(room.sender.id);
    if (room.receiver) this.peerLocation.delete(room.receiver.id);
    this.roomIdByCode.delete(room.code);
    this.roomsById.delete(room.id);
  }

  private generateUniqueCode(): string {
    for (let attempt = 0; attempt < 25; attempt++) {
      const candidate = this.codeGenerator();
      if (!this.roomIdByCode.has(candidate)) {
        return candidate;
      }
    }
    throw new Error("Unable to allocate a unique pairing code.");
  }
}
