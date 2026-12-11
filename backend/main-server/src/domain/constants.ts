/** Maximum supported P2P transfer file size for initial release (1 GB). */
export const MAX_FILE_SIZE_BYTES = 1024 * 1024 * 1024; // 1,073,741,824 bytes

/** Strict 1-to-1 room capacity: 1 Sender + 1 Receiver. */
export const MAX_PEERS_PER_ROOM = 2;

/** Maximum WebSocket signaling frame size (64 KB) to prevent payload abuse. */
export const MAX_SIGNALING_PAYLOAD_BYTES = 64 * 1024;

/** Length and unambiguous alphabet for human-friendly pairing codes. */
export const PAIRING_CODE_LENGTH = 6;
export const PAIRING_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Default idle lifetime for an unpaired waiting room (15 minutes). */
export const DEFAULT_ROOM_IDLE_TTL_MS = 15 * 60 * 1000;

/** Default ephemeral coturn credential TTL (1 hour). */
export const DEFAULT_TURN_TTL_SECONDS = 3600;

/** WebSocket heartbeat interval for detecting dead connections. */
export const WS_HEARTBEAT_INTERVAL_MS = 30_000;
