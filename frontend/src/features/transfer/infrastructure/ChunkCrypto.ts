const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export const CHUNK_FRAME_HEADER_BYTES = 16; // 4B chunkIndex + 12B GCM IV
export const AES_GCM_TAG_BYTES = 16;
export const CHUNK_OVERHEAD_BYTES = CHUNK_FRAME_HEADER_BYTES + AES_GCM_TAG_BYTES;
export const SHARE_SECRET_BYTES = 32;
export const SESSION_SALT_BYTES = 4;

export interface DerivedSessionSecurity {
  aesKey: CryptoKey;
  safetyCode: string;
  hasShareSecret: boolean;
}

export interface EphemeralEcdhIdentity {
  keyPair: CryptoKeyPair;
  publicKeyB64: string;
}

function getWebCrypto(): Crypto {
  const cryptoApi = globalThis.crypto;
  if (
    !cryptoApi ||
    typeof cryptoApi.subtle === "undefined" ||
    typeof cryptoApi.getRandomValues !== "function"
  ) {
    throw new Error(
      "End-to-end encryption requires HTTPS or localhost (Web Crypto API unavailable).",
    );
  }
  return cryptoApi;
}

export function assertWebCryptoAvailable(): void {
  getWebCrypto();
}

function toStrictBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(new ArrayBuffer(bytes.byteLength));
  copy.set(bytes);
  return copy.buffer;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function fromBase64Url(encoded: string): Uint8Array {
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLength);
  const binary = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function generateTransferSecret(): string {
  const cryptoApi = getWebCrypto();
  const bytes = new Uint8Array(new ArrayBuffer(SHARE_SECRET_BYTES));
  cryptoApi.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export function generateSessionSalt(): Uint8Array {
  const cryptoApi = getWebCrypto();
  const salt = new Uint8Array(new ArrayBuffer(SESSION_SALT_BYTES));
  cryptoApi.getRandomValues(salt);
  return salt;
}

export function parseSecretFromHash(hashOrUrl: string): string | null {
  if (!hashOrUrl) return null;
  const hashIndex = hashOrUrl.indexOf("#");
  const rawHash =
    hashIndex >= 0 ? hashOrUrl.slice(hashIndex + 1) : hashOrUrl.replace(/^#/, "");
  if (!rawHash) return null;

  const params = new URLSearchParams(rawHash);
  const k = params.get("k")?.trim();
  if (!k) return null;

  try {
    const decoded = fromBase64Url(k);
    if (decoded.byteLength !== SHARE_SECRET_BYTES) {
      return null;
    }
    return k;
  } catch {
    return null;
  }
}

export async function createEcdhIdentity(): Promise<EphemeralEcdhIdentity> {
  const cryptoApi = getWebCrypto();
  const keyPair = await cryptoApi.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveBits"],
  );
  const rawPublic = await cryptoApi.subtle.exportKey("raw", keyPair.publicKey);
  return {
    keyPair,
    publicKeyB64: toBase64Url(new Uint8Array(rawPublic)),
  };
}

export async function deriveSessionSecurity(params: {
  ownPrivateKey: CryptoKey;
  ownPublicKeyB64: string;
  peerPublicKeyB64: string;
  sessionSalt: Uint8Array;
  shareSecretB64?: string | null;
}): Promise<DerivedSessionSecurity> {
  const cryptoApi = getWebCrypto();

  if (params.sessionSalt.byteLength !== SESSION_SALT_BYTES) {
    throw new Error("Invalid E2EE session salt length.");
  }

  let peerPublicBytes: Uint8Array;
  try {
    peerPublicBytes = fromBase64Url(params.peerPublicKeyB64);
  } catch {
    throw new Error("Malformed peer public key.");
  }

  const peerKey = await cryptoApi.subtle.importKey(
    "raw",
    toStrictBuffer(peerPublicBytes),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );

  const ecdhBits = await cryptoApi.subtle.deriveBits(
    { name: "ECDH", public: peerKey },
    params.ownPrivateKey,
    256,
  );
  const ecdhBytes = new Uint8Array(ecdhBits);

  let pskBytes: Uint8Array | null = null;
  if (params.shareSecretB64) {
    try {
      const candidate = fromBase64Url(params.shareSecretB64);
      if (candidate.byteLength === SHARE_SECRET_BYTES) {
        pskBytes = candidate;
      }
    } catch {
      throw new Error("Invalid E2EE transfer link secret.");
    }
  }

  const ikm = new Uint8Array(
    new ArrayBuffer(ecdhBytes.byteLength + (pskBytes ? pskBytes.byteLength : 0)),
  );
  ikm.set(ecdhBytes, 0);
  if (pskBytes) {
    ikm.set(pskBytes, ecdhBytes.byteLength);
  }

  const hkdfBaseKey = await cryptoApi.subtle.importKey(
    "raw",
    toStrictBuffer(ikm),
    "HKDF",
    false,
    ["deriveKey", "deriveBits"],
  );

  const saltBuf = toStrictBuffer(params.sessionSalt);
  const aesKey = await cryptoApi.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: saltBuf,
      info: toStrictBuffer(textEncoder.encode("aerodrop-chunk-aes256gcm-v1")),
    },
    hkdfBaseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );

  // Lexicographically sort public keys so both sender & receiver compute identical SAS
  const sortedPubs =
    params.ownPublicKeyB64 <= params.peerPublicKeyB64
      ? `${params.ownPublicKeyB64}|${params.peerPublicKeyB64}`
      : `${params.peerPublicKeyB64}|${params.ownPublicKeyB64}`;

  const sasBits = await cryptoApi.subtle.deriveBits(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: saltBuf,
      info: toStrictBuffer(textEncoder.encode(`aerodrop-sas-v1|${sortedPubs}`)),
    },
    hkdfBaseKey,
    32,
  );
  const sasView = new DataView(sasBits);
  const numericCode = sasView.getUint32(0, false) % 1_000_000;
  const paddedCode = String(numericCode).padStart(6, "0");
  const safetyCode = `${paddedCode.slice(0, 3)}-${paddedCode.slice(3)}`;

  return {
    aesKey,
    safetyCode,
    hasShareSecret: pskBytes !== null,
  };
}

function buildChunkIv(sessionSalt: Uint8Array, chunkIndex: number): ArrayBuffer {
  const iv = new ArrayBuffer(12);
  const ivBytes = new Uint8Array(iv);
  ivBytes.set(sessionSalt.subarray(0, 4), 0);
  const view = new DataView(iv);
  view.setUint32(4, 0, false);
  view.setUint32(8, chunkIndex >>> 0, false);
  return iv;
}

function buildChunkAad(chunkIndex: number): ArrayBuffer {
  const aad = new ArrayBuffer(8);
  const bytes = new Uint8Array(aad);
  // "ADRP" domain tag + uint32 BE chunkIndex
  bytes[0] = 0x41;
  bytes[1] = 0x44;
  bytes[2] = 0x52;
  bytes[3] = 0x50;
  new DataView(aad).setUint32(4, chunkIndex >>> 0, false);
  return aad;
}

/**
 * Encrypts & authenticates a single binary chunk into:
 * [4B chunkIndex BE][12B GCM IV][AES-256-GCM ciphertext + 16B GMAC tag].
 */
export async function encryptChunk(
  aesKey: CryptoKey,
  sessionSalt: Uint8Array,
  chunkIndex: number,
  plaintext: ArrayBuffer,
): Promise<ArrayBuffer> {
  if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
    throw new Error("Chunk index must be a non-negative integer.");
  }

  const cryptoApi = getWebCrypto();
  const iv = buildChunkIv(sessionSalt, chunkIndex);
  const aad = buildChunkAad(chunkIndex);

  const ciphertext = await cryptoApi.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: aad,
      tagLength: 128,
    },
    aesKey,
    plaintext,
  );

  const frame = new ArrayBuffer(CHUNK_FRAME_HEADER_BYTES + ciphertext.byteLength);
  const frameView = new DataView(frame);
  frameView.setUint32(0, chunkIndex >>> 0, false);

  const frameBytes = new Uint8Array(frame);
  frameBytes.set(new Uint8Array(iv), 4);
  frameBytes.set(new Uint8Array(ciphertext), CHUNK_FRAME_HEADER_BYTES);
  return frame;
}

/**
 * Verifies sequence index, IV binding, and AES-256-GCM authentication tag
 * BEFORE returning decrypted plaintext bytes. Throws on any 1-bit tamper.
 */
export async function decryptChunk(
  aesKey: CryptoKey,
  sessionSalt: Uint8Array,
  expectedChunkIndex: number,
  frameBuffer: ArrayBuffer,
): Promise<ArrayBuffer> {
  if (frameBuffer.byteLength < CHUNK_OVERHEAD_BYTES) {
    throw new Error(
      `Corrupted frame at slice #${expectedChunkIndex}: frame truncated.`,
    );
  }

  const frameView = new DataView(frameBuffer);
  const frameIndex = frameView.getUint32(0, false);
  if (frameIndex !== expectedChunkIndex >>> 0) {
    throw new Error(
      `Chunk sequence mismatch (expected #${expectedChunkIndex}, got #${frameIndex}).`,
    );
  }

  const expectedIv = new Uint8Array(buildChunkIv(sessionSalt, expectedChunkIndex));
  const receivedIv = new Uint8Array(frameBuffer, 4, 12);
  for (let i = 0; i < 12; i++) {
    if (receivedIv[i] !== expectedIv[i]) {
      throw new Error(
        `Chunk integrity verification failed at slice #${expectedChunkIndex}: invalid nonce.`,
      );
    }
  }

  const ciphertextSlice = toStrictBuffer(
    new Uint8Array(frameBuffer, CHUNK_FRAME_HEADER_BYTES),
  );
  const cryptoApi = getWebCrypto();

  try {
    return await cryptoApi.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: toStrictBuffer(expectedIv),
        additionalData: buildChunkAad(expectedChunkIndex),
        tagLength: 128,
      },
      aesKey,
      ciphertextSlice,
    );
  } catch {
    throw new Error(
      `Chunk integrity verification failed at slice #${expectedChunkIndex}: data may have been tampered with.`,
    );
  }
}

function buildControlIv(role: "sender" | "receiver", seq: number): ArrayBuffer {
  const iv = new ArrayBuffer(12);
  const bytes = new Uint8Array(iv);
  bytes[0] = role === "sender" ? 0x53 : 0x52; // 'S' or 'R' separates control nonces
  bytes[1] = 0x43;
  bytes[2] = 0x54;
  bytes[3] = 0x4c;
  new DataView(iv).setUint32(8, seq >>> 0, false);
  return iv;
}

export async function sealControlPayload(
  aesKey: CryptoKey,
  role: "sender" | "receiver",
  seq: number,
  payloadJson: string,
): Promise<{ seq: number; iv: string; ciphertext: string }> {
  const cryptoApi = getWebCrypto();
  const iv = buildControlIv(role, seq);
  const aad = toStrictBuffer(textEncoder.encode(`ADRP-CTRL|${role}|${seq}`));
  const encrypted = await cryptoApi.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: aad,
      tagLength: 128,
    },
    aesKey,
    toStrictBuffer(textEncoder.encode(payloadJson)),
  );

  return {
    seq,
    iv: toBase64Url(new Uint8Array(iv)),
    ciphertext: toBase64Url(new Uint8Array(encrypted)),
  };
}

export async function unsealControlPayload(
  aesKey: CryptoKey,
  expectedPeerRole: "sender" | "receiver",
  expectedMinSeq: number,
  envelope: { seq: number; iv: string; ciphertext: string },
): Promise<string> {
  if (!Number.isInteger(envelope.seq) || envelope.seq < expectedMinSeq) {
    throw new Error("Control frame sequence violation detected.");
  }

  const expectedIv = new Uint8Array(
    buildControlIv(expectedPeerRole, envelope.seq),
  );
  const receivedIv = fromBase64Url(envelope.iv);
  if (receivedIv.byteLength !== 12) {
    throw new Error("Invalid control frame nonce.");
  }
  for (let i = 0; i < 12; i++) {
    if (receivedIv[i] !== expectedIv[i]) {
      throw new Error("Control frame nonce mismatch.");
    }
  }

  const cryptoApi = getWebCrypto();
  const aad = toStrictBuffer(
    textEncoder.encode(`ADRP-CTRL|${expectedPeerRole}|${envelope.seq}`),
  );

  try {
    const plaintext = await cryptoApi.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: toStrictBuffer(expectedIv),
        additionalData: aad,
        tagLength: 128,
      },
      aesKey,
      toStrictBuffer(fromBase64Url(envelope.ciphertext)),
    );
    return textDecoder.decode(plaintext);
  } catch {
    throw new Error(
      "Control message integrity check failed: session may have been tampered with.",
    );
  }
}
