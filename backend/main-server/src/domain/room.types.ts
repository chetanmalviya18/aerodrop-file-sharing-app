export type PeerRole = "sender" | "receiver";

export type RoomState = "waiting" | "paired" | "closed";

export interface RoomPeer {
  id: string;
  role: PeerRole;
  joinedAt: number;
}

export interface Room {
  id: string;
  code: string;
  state: RoomState;
  sender: RoomPeer | null;
  receiver: RoomPeer | null;
  createdAt: number;
  expiresAt: number;
}

export interface RoomSummaryDTO {
  roomIdPreview: string;
  state: RoomState;
  peerCount: number;
  createdAt: number;
  expiresAt: number;
}

export interface RoomStatsDTO {
  activeRooms: number;
  waitingRooms: number;
  pairedRooms: number;
  connectedPeers: number;
  rooms: RoomSummaryDTO[];
}
