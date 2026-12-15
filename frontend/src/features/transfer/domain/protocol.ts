/** Maximum supported P2P transfer file size (2 GB). */
export const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024 * 1024; // 2,147,483,648 bytes

/** Optimal cross-browser WebRTC RTCDataChannel binary slice size (64 KB). */
export const CHUNK_SIZE = 64 * 1024;

/** Backpressure thresholds for RTCDataChannel.bufferedAmount. */
export const BUFFERED_AMOUNT_HIGH_WATER = 1024 * 1024; // 1 MB
export const BUFFERED_AMOUNT_LOW_WATER = 256 * 1024; // 256 KB

export const DEFAULT_FILE_NAME = "aerodrop-file";
export const MAX_FILE_NAME_LENGTH = 200;

export interface FileMetadataPayload {
  fileName: string;
  fileSize: number;
  mimeType: string;
  chunkSize: number;
  totalChunks: number;
}

export type DataChannelControlMessage =
  | {
      type: "KEY_EXCHANGE";
      role: "sender" | "receiver";
      publicKey: string;
      salt?: string;
      useShareSecret?: boolean;
    }
  | {
      type: "SEALED";
      seq: number;
      iv: string;
      ciphertext: string;
    }
  | ({ type: "FILE_META" } & FileMetadataPayload)
  | { type: "ACCEPT" }
  | { type: "DECLINE" }
  | { type: "CANCEL"; reason?: string }
  | { type: "COMPLETE"; totalChunks: number; totalBytes: number }
  | { type: "RECEIVED" }
  | { type: "ERROR"; message: string };

export type FileSizeValidationResult =
  | { valid: true }
  | { valid: false; reason: string };

export function formatLimitLabel(bytes: number): string {
  const gb = 1024 * 1024 * 1024;
  if (bytes >= gb) {
    const val = bytes / gb;
    return `${Number.isInteger(val) ? val : val.toFixed(1)} GB`;
  }
  const mb = 1024 * 1024;
  if (bytes >= mb) {
    const val = bytes / mb;
    return `${Number.isInteger(val) ? val : val.toFixed(0)} MB`;
  }
  return `${bytes} bytes`;
}

/** Validates that a file size is strictly within 1 byte .. configured maxBytes. */
export function validateFileSize(
  sizeBytes: number,
  maxBytes: number = MAX_FILE_SIZE_BYTES,
): FileSizeValidationResult {
  if (!Number.isFinite(sizeBytes) || !Number.isInteger(sizeBytes) || sizeBytes < 0) {
    return { valid: false, reason: "Invalid file size." };
  }
  if (sizeBytes === 0) {
    return { valid: false, reason: "Empty files (0 bytes) cannot be transferred." };
  }
  if (sizeBytes > maxBytes) {
    return {
      valid: false,
      reason: `File exceeds the maximum ${formatLimitLabel(maxBytes)} P2P transfer limit.`,
    };
  }
  return { valid: true };
}

export function computeTotalChunks(
  fileSize: number,
  chunkSize: number = CHUNK_SIZE,
): number {
  if (fileSize <= 0 || chunkSize <= 0) return 0;
  return Math.ceil(fileSize / chunkSize);
}

/**
 * Sanitizes a remote filename against path traversal, control characters,
 * OS-reserved filename characters, and excessive length.
 */
export function sanitizeFileName(rawName: string): string {
  if (typeof rawName !== "string") {
    return DEFAULT_FILE_NAME;
  }

  // Strip ASCII control chars (0x00-0x1F, 0x7F)
  let withoutControl = "";
  for (let i = 0; i < rawName.length; i++) {
    const code = rawName.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) {
      withoutControl += rawName[i];
    }
  }

  // Keep only the final path segment across POSIX & Windows separators
  const baseSegment =
    withoutControl
      .split(/[/\\]/)
      .filter((seg) => seg.length > 0 && seg !== "." && seg !== "..")
      .pop() ?? "";

  // Strip Windows/cross-platform unsafe characters and collapse whitespace
  const cleaned = baseSegment
    .replace(/[<>:"|?*]/g, "_")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned || cleaned === "." || cleaned === "..") {
    return DEFAULT_FILE_NAME;
  }

  if (cleaned.length <= MAX_FILE_NAME_LENGTH) {
    return cleaned;
  }

  const extMatch = cleaned.match(/(\.tar\.[a-z0-9]{1,6}|\.[a-z0-9]{1,10})$/i);
  if (extMatch) {
    const ext = extMatch[1];
    const stemMax = MAX_FILE_NAME_LENGTH - ext.length;
    if (stemMax > 0) {
      return `${cleaned.slice(0, stemMax)}${ext}`;
    }
  }

  return cleaned.slice(0, MAX_FILE_NAME_LENGTH);
}

const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === "object" && val !== null && !Array.isArray(val);

/** Parses and validates a JSON control frame received over RTCDataChannel. */
export function parseDataChannelControlMessage(
  raw: string,
): DataChannelControlMessage | null {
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
    case "KEY_EXCHANGE": {
      if (
        (parsed.role !== "sender" && parsed.role !== "receiver") ||
        typeof parsed.publicKey !== "string" ||
        parsed.publicKey.length === 0
      ) {
        return null;
      }
      if (parsed.salt !== undefined && typeof parsed.salt !== "string") {
        return null;
      }
      if (
        parsed.useShareSecret !== undefined &&
        typeof parsed.useShareSecret !== "boolean"
      ) {
        return null;
      }
      return {
        type: "KEY_EXCHANGE",
        role: parsed.role,
        publicKey: parsed.publicKey,
        ...(parsed.salt ? { salt: parsed.salt } : {}),
        ...(typeof parsed.useShareSecret === "boolean"
          ? { useShareSecret: parsed.useShareSecret }
          : {}),
      };
    }

    case "SEALED": {
      if (
        typeof parsed.seq !== "number" ||
        !Number.isInteger(parsed.seq) ||
        parsed.seq < 0 ||
        typeof parsed.iv !== "string" ||
        typeof parsed.ciphertext !== "string"
      ) {
        return null;
      }
      return {
        type: "SEALED",
        seq: parsed.seq,
        iv: parsed.iv,
        ciphertext: parsed.ciphertext,
      };
    }

    case "FILE_META": {
      if (
        typeof parsed.fileName !== "string" ||
        typeof parsed.fileSize !== "number" ||
        typeof parsed.chunkSize !== "number" ||
        typeof parsed.totalChunks !== "number"
      ) {
        return null;
      }
      if (
        !Number.isFinite(parsed.fileSize) ||
        !Number.isFinite(parsed.chunkSize) ||
        !Number.isFinite(parsed.totalChunks) ||
        parsed.chunkSize <= 0 ||
        parsed.totalChunks <= 0
      ) {
        return null;
      }
      return {
        type: "FILE_META",
        fileName: sanitizeFileName(parsed.fileName),
        fileSize: parsed.fileSize,
        mimeType:
          typeof parsed.mimeType === "string" && parsed.mimeType.length > 0
            ? parsed.mimeType
            : "application/octet-stream",
        chunkSize: parsed.chunkSize,
        totalChunks: parsed.totalChunks,
      };
    }

    case "ACCEPT":
      return { type: "ACCEPT" };

    case "DECLINE":
      return { type: "DECLINE" };

    case "CANCEL":
      return {
        type: "CANCEL",
        ...(typeof parsed.reason === "string" ? { reason: parsed.reason } : {}),
      };

    case "COMPLETE":
      if (
        typeof parsed.totalChunks !== "number" ||
        typeof parsed.totalBytes !== "number" ||
        !Number.isFinite(parsed.totalChunks) ||
        !Number.isFinite(parsed.totalBytes)
      ) {
        return null;
      }
      return {
        type: "COMPLETE",
        totalChunks: parsed.totalChunks,
        totalBytes: parsed.totalBytes,
      };

    case "RECEIVED":
      return { type: "RECEIVED" };

    case "ERROR":
      if (typeof parsed.message !== "string") return null;
      return { type: "ERROR", message: parsed.message };

    default:
      return null;
  }
}
