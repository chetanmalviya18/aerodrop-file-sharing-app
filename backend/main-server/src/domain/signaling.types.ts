import { PeerRole } from "./room.types";

/** Minimal WebRTC session description shape (browser/Node independent). */
export interface SessionDescriptionPayload {
  type: "offer" | "answer" | "pranswer" | "rollback";
  sdp?: string;
}

/** Minimal WebRTC ICE candidate shape (browser/Node independent). */
export interface IceCandidatePayload {
  candidate: string;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
  usernameFragment?: string | null;
}

export type ClientSignalingMessage =
  | { type: "create-room" }
  | { type: "join-room"; identifier: string }
  | { type: "offer"; roomId: string; sdp: SessionDescriptionPayload }
  | { type: "answer"; roomId: string; sdp: SessionDescriptionPayload }
  | { type: "ice-candidate"; roomId: string; candidate: IceCandidatePayload }
  | { type: "leave-room"; roomId: string };

export type SignalingErrorCode =
  | "INVALID_MESSAGE"
  | "PAYLOAD_TOO_LARGE"
  | "ROOM_NOT_FOUND"
  | "ROOM_FULL"
  | "UNAUTHORIZED_ROLE"
  | "PEER_UNAVAILABLE";

export type ServerSignalingMessage =
  | { type: "room-created"; roomId: string; code: string; expiresAt: number }
  | { type: "room-joined"; roomId: string; role: "receiver" }
  | { type: "peer-joined"; roomId: string }
  | { type: "offer"; roomId: string; sdp: SessionDescriptionPayload }
  | { type: "answer"; roomId: string; sdp: SessionDescriptionPayload }
  | { type: "ice-candidate"; roomId: string; candidate: IceCandidatePayload }
  | { type: "peer-left"; roomId: string; role: PeerRole }
  | { type: "error"; code: SignalingErrorCode; message: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

/**
 * Validates and parses an incoming JSON signaling frame from a client.
 * Returns null if the payload is malformed or unsupported.
 */
export function parseClientSignalingMessage(
  raw: string,
): ClientSignalingMessage | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || typeof parsed.type !== "string") {
    return null;
  }

  switch (parsed.type) {
    case "create-room":
      return { type: "create-room" };

    case "join-room":
      if (!isNonEmptyString(parsed.identifier)) return null;
      return { type: "join-room", identifier: parsed.identifier.trim() };

    case "offer":
    case "answer": {
      if (!isNonEmptyString(parsed.roomId) || !isRecord(parsed.sdp)) {
        return null;
      }
      if (
        parsed.sdp.type !== "offer" &&
        parsed.sdp.type !== "answer" &&
        parsed.sdp.type !== "pranswer" &&
        parsed.sdp.type !== "rollback"
      ) {
        return null;
      }
      return {
        type: parsed.type,
        roomId: parsed.roomId.trim(),
        sdp: {
          type: parsed.sdp.type,
          ...(typeof parsed.sdp.sdp === "string" ? { sdp: parsed.sdp.sdp } : {}),
        },
      };
    }

    case "ice-candidate": {
      if (
        !isNonEmptyString(parsed.roomId) ||
        !isRecord(parsed.candidate) ||
        typeof parsed.candidate.candidate !== "string"
      ) {
        return null;
      }
      return {
        type: "ice-candidate",
        roomId: parsed.roomId.trim(),
        candidate: {
          candidate: parsed.candidate.candidate,
          sdpMid:
            typeof parsed.candidate.sdpMid === "string" ||
            parsed.candidate.sdpMid === null
              ? parsed.candidate.sdpMid
              : undefined,
          sdpMLineIndex:
            typeof parsed.candidate.sdpMLineIndex === "number" ||
            parsed.candidate.sdpMLineIndex === null
              ? parsed.candidate.sdpMLineIndex
              : undefined,
          usernameFragment:
            typeof parsed.candidate.usernameFragment === "string" ||
            parsed.candidate.usernameFragment === null
              ? parsed.candidate.usernameFragment
              : undefined,
        },
      };
    }

    case "leave-room":
      if (!isNonEmptyString(parsed.roomId)) return null;
      return { type: "leave-room", roomId: parsed.roomId.trim() };

    default:
      return null;
  }
}
