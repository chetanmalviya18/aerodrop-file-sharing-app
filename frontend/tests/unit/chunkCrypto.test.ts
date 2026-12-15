import { describe, it, expect } from "vitest";
import {
  CHUNK_FRAME_HEADER_BYTES,
  CHUNK_OVERHEAD_BYTES,
  createEcdhIdentity,
  decryptChunk,
  deriveSessionSecurity,
  encryptChunk,
  generateSessionSalt,
  generateTransferSecret,
  parseSecretFromHash,
  sealControlPayload,
  unsealControlPayload,
} from "../../src/features/transfer/infrastructure/ChunkCrypto";

describe("ChunkCrypto (E2EE & Tamper Detection)", () => {
  it("generates and parses valid 256-bit #k secrets from URL hashes", () => {
    const secret = generateTransferSecret();
    expect(parseSecretFromHash(`#k=${secret}`)).toBe(secret);
    expect(
      parseSecretFromHash(`https://example.com/receive/abc123#k=${secret}`),
    ).toBe(secret);
    expect(parseSecretFromHash("#k=short")).toBeNull();
    expect(parseSecretFromHash("")).toBeNull();
  });

  it("derives identical AES-256-GCM keys and Safety Codes on sender & receiver", async () => {
    const senderId = await createEcdhIdentity();
    const receiverId = await createEcdhIdentity();
    const salt = generateSessionSalt();
    const secret = generateTransferSecret();

    const senderSec = await deriveSessionSecurity({
      ownPrivateKey: senderId.keyPair.privateKey,
      ownPublicKeyB64: senderId.publicKeyB64,
      peerPublicKeyB64: receiverId.publicKeyB64,
      sessionSalt: salt,
      shareSecretB64: secret,
    });

    const receiverSec = await deriveSessionSecurity({
      ownPrivateKey: receiverId.keyPair.privateKey,
      ownPublicKeyB64: receiverId.publicKeyB64,
      peerPublicKeyB64: senderId.publicKeyB64,
      sessionSalt: salt,
      shareSecretB64: secret,
    });

    expect(senderSec.safetyCode).toMatch(/^\d{3}-\d{3}$/);
    expect(receiverSec.safetyCode).toBe(senderSec.safetyCode);
    expect(senderSec.hasShareSecret).toBe(true);
    expect(receiverSec.hasShareSecret).toBe(true);

    const sample = new Uint8Array([10, 20, 30, 40, 50]).buffer;
    const frame = await encryptChunk(senderSec.aesKey, salt, 0, sample);
    expect(frame.byteLength).toBe(sample.byteLength + CHUNK_OVERHEAD_BYTES);

    const plain = await decryptChunk(receiverSec.aesKey, salt, 0, frame);
    expect(new Uint8Array(plain)).toEqual(new Uint8Array(sample));
  });

  it("rejects decryption when #k share secret mismatches (MITM defense)", async () => {
    const senderId = await createEcdhIdentity();
    const receiverId = await createEcdhIdentity();
    const salt = generateSessionSalt();

    const senderSec = await deriveSessionSecurity({
      ownPrivateKey: senderId.keyPair.privateKey,
      ownPublicKeyB64: senderId.publicKeyB64,
      peerPublicKeyB64: receiverId.publicKeyB64,
      sessionSalt: salt,
      shareSecretB64: generateTransferSecret(),
    });

    const wrongReceiverSec = await deriveSessionSecurity({
      ownPrivateKey: receiverId.keyPair.privateKey,
      ownPublicKeyB64: receiverId.publicKeyB64,
      peerPublicKeyB64: senderId.publicKeyB64,
      sessionSalt: salt,
      shareSecretB64: generateTransferSecret(),
    });

    const frame = await encryptChunk(
      senderSec.aesKey,
      salt,
      0,
      new Uint8Array([1, 2, 3, 4]).buffer,
    );

    await expect(
      decryptChunk(wrongReceiverSec.aesKey, salt, 0, frame),
    ).rejects.toThrow(/tampered|integrity verification failed/i);
  });

  it("detects single-bit ciphertext/tag tampering, truncation, and chunk reordering", async () => {
    const senderId = await createEcdhIdentity();
    const receiverId = await createEcdhIdentity();
    const salt = generateSessionSalt();

    const senderSec = await deriveSessionSecurity({
      ownPrivateKey: senderId.keyPair.privateKey,
      ownPublicKeyB64: senderId.publicKeyB64,
      peerPublicKeyB64: receiverId.publicKeyB64,
      sessionSalt: salt,
    });
    const receiverSec = await deriveSessionSecurity({
      ownPrivateKey: receiverId.keyPair.privateKey,
      ownPublicKeyB64: receiverId.publicKeyB64,
      peerPublicKeyB64: senderId.publicKeyB64,
      sessionSalt: salt,
    });

    const plaintext = new Uint8Array([77, 88, 99, 111]).buffer;
    const validFrame = await encryptChunk(senderSec.aesKey, salt, 3, plaintext);

    // 1. Flip 1 bit inside ciphertext/auth tag
    const tampered = validFrame.slice(0);
    const tamperedBytes = new Uint8Array(tampered);
    tamperedBytes[CHUNK_FRAME_HEADER_BYTES + 1] ^= 0x01;
    await expect(
      decryptChunk(receiverSec.aesKey, salt, 3, tampered),
    ).rejects.toThrow(/tampered|integrity verification failed/i);

    // 2. Flip 1 bit in nonce/IV
    const badNonce = validFrame.slice(0);
    new Uint8Array(badNonce)[5] ^= 0x01;
    await expect(
      decryptChunk(receiverSec.aesKey, salt, 3, badNonce),
    ).rejects.toThrow(/invalid nonce/i);

    // 3. Wrong expected chunkIndex (reordering / duplicate replay)
    await expect(
      decryptChunk(receiverSec.aesKey, salt, 4, validFrame),
    ).rejects.toThrow(/Chunk sequence mismatch/i);

    // 4. Truncated frame
    await expect(
      decryptChunk(receiverSec.aesKey, salt, 3, validFrame.slice(0, 10)),
    ).rejects.toThrow(/truncated/i);
  });

  it("seals control payloads and blocks replay / tampering", async () => {
    const senderId = await createEcdhIdentity();
    const receiverId = await createEcdhIdentity();
    const salt = generateSessionSalt();

    const sec = await deriveSessionSecurity({
      ownPrivateKey: senderId.keyPair.privateKey,
      ownPublicKeyB64: senderId.publicKeyB64,
      peerPublicKeyB64: receiverId.publicKeyB64,
      sessionSalt: salt,
    });

    const sealed = await sealControlPayload(
      sec.aesKey,
      "sender",
      1,
      JSON.stringify({ type: "ACCEPT" }),
    );
    const unsealed = await unsealControlPayload(sec.aesKey, "sender", 1, sealed);
    expect(unsealed).toBe('{"type":"ACCEPT"}');

    // Replay with higher minimum expected sequence must fail
    await expect(
      unsealControlPayload(sec.aesKey, "sender", 2, sealed),
    ).rejects.toThrow(/sequence violation/i);
  });
});
