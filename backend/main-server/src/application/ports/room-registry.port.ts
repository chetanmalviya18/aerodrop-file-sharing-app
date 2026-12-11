import { PeerRole, Room, RoomStatsDTO } from "../../domain/room.types";
import { SignalingErrorCode } from "../../domain/signaling.types";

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

/**
 * Contract for managing ephemeral P2P signaling rooms.
 * Allows swapping the in-memory store for a distributed adapter (e.g., Redis)
 * without changing signaling transport or presentation code.
 */
export interface IRoomRegistry {
  createRoom(senderId: string): Room;
  joinRoom(receiverId: string, identifier: string): RoomOperationResult<Room>;
  getPeerPartner(
    roomId: string,
    peerId: string,
    expectedRole?: PeerRole,
  ): RoomOperationResult<PeerPartnerLookup>;
  leaveRoom(peerId: string, roomId: string): PeerLeftNotification | null;
  leavePeer(peerId: string): PeerLeftNotification | null;
  purgeExpiredRooms(): Room[];
  getStats(): RoomStatsDTO;
}
