import { describe, it, expect } from "vitest";
import {
  CHUNK_SIZE,
  DEFAULT_FILE_NAME,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_NAME_LENGTH,
  computeTotalChunks,
  parseDataChannelControlMessage,
  sanitizeFileName,
  validateFileSize,
} from "../../src/features/transfer/domain/protocol";

describe("P2P Transfer Protocol", () => {
  describe("validateFileSize (2 GB limit)", () => {
    it("rejects 0-byte, negative, and non-integer sizes", () => {
      expect(validateFileSize(0).valid).toBe(false);
      expect(validateFileSize(-10).valid).toBe(false);
      expect(validateFileSize(1.5).valid).toBe(false);
      expect(validateFileSize(Number.NaN).valid).toBe(false);
    });

    it("accepts 1 byte and exact 2 GB boundary (2,147,483,648 bytes)", () => {
      expect(validateFileSize(1)).toEqual({ valid: true });
      expect(validateFileSize(MAX_FILE_SIZE_BYTES)).toEqual({ valid: true });
    });

    it("rejects files larger than 2 GB by 1 byte", () => {
      const res = validateFileSize(MAX_FILE_SIZE_BYTES + 1);
      expect(res.valid).toBe(false);
      if (!res.valid) {
        expect(res.reason).toContain("2 GB");
      }
    });

    it("formats custom server-configured limit labels accurately", () => {
      const customRes = validateFileSize(20 * 1024 * 1024, 10 * 1024 * 1024);
      expect(customRes.valid).toBe(false);
      if (!customRes.valid) {
        expect(customRes.reason).toContain("10 MB");
      }
    });
  });

  describe("computeTotalChunks", () => {
    it("computes exact chunk counts for 64 KB slices", () => {
      expect(computeTotalChunks(0)).toBe(0);
      expect(computeTotalChunks(1)).toBe(1);
      expect(computeTotalChunks(CHUNK_SIZE)).toBe(1);
      expect(computeTotalChunks(CHUNK_SIZE + 1)).toBe(2);
      expect(computeTotalChunks(MAX_FILE_SIZE_BYTES)).toBe(32768);
    });
  });

  describe("sanitizeFileName", () => {
    it("strips path traversal and directory prefixes", () => {
      expect(sanitizeFileName("../../etc/passwd")).toBe("passwd");
      expect(sanitizeFileName("C:\\Users\\test\\..\\secret.pdf")).toBe(
        "secret.pdf",
      );
    });

    it("strips control chars and OS-reserved symbols", () => {
      expect(sanitizeFileName("hello\u0000<script>:world?.txt")).toBe(
        "hello_script__world_.txt",
      );
    });

    it("falls back to default filename on empty/dot inputs and preserves extension on long names", () => {
      expect(sanitizeFileName("")).toBe(DEFAULT_FILE_NAME);
      expect(sanitizeFileName("..")).toBe(DEFAULT_FILE_NAME);
      expect(sanitizeFileName("///")).toBe(DEFAULT_FILE_NAME);

      const longName = `${"a".repeat(250)}.tar.gz`;
      const sanitized = sanitizeFileName(longName);
      expect(sanitized.length).toBeLessThanOrEqual(MAX_FILE_NAME_LENGTH);
      expect(sanitized.endsWith(".tar.gz")).toBe(true);
    });
  });

  describe("parseDataChannelControlMessage", () => {
    it("parses and sanitizes FILE_META control frames", () => {
      const msg = parseDataChannelControlMessage(
        JSON.stringify({
          type: "FILE_META",
          fileName: "../evil/report.pdf",
          fileSize: 2048,
          mimeType: "application/pdf",
          chunkSize: CHUNK_SIZE,
          totalChunks: 1,
        }),
      );

      expect(msg).toEqual({
        type: "FILE_META",
        fileName: "report.pdf",
        fileSize: 2048,
        mimeType: "application/pdf",
        chunkSize: CHUNK_SIZE,
        totalChunks: 1,
      });
    });

    it("parses RECEIVED delivery acknowledgement frames", () => {
      expect(parseDataChannelControlMessage('{"type":"RECEIVED"}')).toEqual({
        type: "RECEIVED",
      });
    });

    it("parses KEY_EXCHANGE and SEALED E2EE control frames", () => {
      expect(
        parseDataChannelControlMessage(
          JSON.stringify({
            type: "KEY_EXCHANGE",
            role: "sender",
            publicKey: "BASE64PUBKEY",
            salt: "SALT123",
          }),
        ),
      ).toEqual({
        type: "KEY_EXCHANGE",
        role: "sender",
        publicKey: "BASE64PUBKEY",
        salt: "SALT123",
      });

      expect(
        parseDataChannelControlMessage(
          JSON.stringify({
            type: "SEALED",
            seq: 0,
            iv: "IV_B64",
            ciphertext: "CT_B64",
          }),
        ),
      ).toEqual({
        type: "SEALED",
        seq: 0,
        iv: "IV_B64",
        ciphertext: "CT_B64",
      });
    });

    it("rejects malformed or unknown control frames", () => {
      expect(parseDataChannelControlMessage("not-json")).toBeNull();
      expect(parseDataChannelControlMessage('{"type":"UNKNOWN"}')).toBeNull();
      expect(
        parseDataChannelControlMessage(
          '{"type":"FILE_META","fileName":"a","fileSize":10,"chunkSize":0,"totalChunks":1}',
        ),
      ).toBeNull();
    });
  });
});
