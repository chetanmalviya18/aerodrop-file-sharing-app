# Design Specification — Tamper-Proof End-to-End Encrypted Chunk Transfer

## 1. Cryptographic Architecture (`frontend/src/features/transfer/infrastructure/ChunkCrypto.ts`)

All cryptographic operations use native Web Crypto API (`globalThis.crypto.subtle` + `getRandomValues`) with **zero external crypto dependencies** and **zero silent plaintext fallback**.

### 1.1 Key Exchange & Derivation
1. **URL Fragment Pre-Shared Secret (`#k=`):**
   - Sender calls `generateTransferSecret()` (`32` random bytes, base64url encoded).
   - Embedded strictly in URL hash fragment: `${origin}/receive/${roomId}#k=${secret}` (and encoded in QR code). HTTP/WebSocket signaling never receives `#k`.
   - Receiver parses `#k` via `parseSecretFromHash(window.location.hash)` (returns `Uint8Array(32)` or `null` when joining by 6-char code alone).
2. **Ephemeral ECDH (`P-256`) + HKDF-SHA256:**
   - Both sender and receiver generate fresh non-extractable ephemeral ECDH P-256 key pairs on session start and exchange raw 65-byte public keys over `KEY_EXCHANGE` (`sender` also sends a 4-byte `salt`).
   - Master input key material (`IKM`) = `ECDH_shared_bits (32 bytes) || PSK (32 bytes if #k present)`.
   - `HKDF-SHA256(ikm, salt=4B senderSalt)`:
     - **Session Data/Control Key (`aesKey`):** 256-bit `AES-GCM` (`info = "aerodrop-chunk-aes256gcm-v1"`).
     - **6-Digit Safety Code (`XXX-XXX`):** `HKDF-SHA256` (`info = "aerodrop-sas-v1|" || min(pubA, pubB) || "|" || max(pubA, pubB)`), formatted identically on both peers.

### 1.2 Authenticated Binary Chunk Wire Format
Every 64 KB file slice is encrypted & authenticated independently (`FRAME_HEADER_BYTES = 16`, `GCM_TAG_BYTES = 16`):

```text
+--------------------+--------------------+---------------------------------------+
| chunkIndex (4B BE) | 12-byte GCM IV     | AES-256-GCM Ciphertext + 16B GMAC Tag |
| uint32             | [4B salt | 8B idx] | AAD = "ADRP" || chunkIndex (4B BE)    |
+--------------------+--------------------+---------------------------------------+
```

- **IV uniqueness:** `[4-byte sessionSalt || 8-byte uint64 BE chunkIndex]` guarantees unique IVs across up to `16,384`+ slices (1 GB+ limit).
- **Tamper detection (`decryptChunk`):**
  - Verifies minimum length (`>= 32` bytes), header `chunkIndex === expectedChunkIndex`, and exact IV prefix/counter match.
  - Verifies AES-GCM 128-bit GMAC tag with matching AAD (`"ADRP" || uint32 BE expectedChunkIndex`).
  - Any 1-bit modification, truncation, duplicate index, or reordered frame throws immediately before any byte reaches `FileWriteSink`.

### 1.3 Authenticated Control Envelope (`SEALED`)
After `KEY_EXCHANGE` completes on both peers, control messages (`FILE_META`, `ACCEPT`, `DECLINE`, `CANCEL`, `COMPLETE`, `RECEIVED`, `ERROR`) are wrapped inside:
```ts
{
  type: "SEALED",
  seq: number,       // strictly increasing per sender direction
  iv: string,        // base64url 12-byte control IV [4B role prefix | 8B seq]
  ciphertext: string // base64url AES-256-GCM(aesKey, AAD="ADRP-CTRL|<role>|<seq>")
}
```
Receiver and sender enforce strictly increasing `seq` (`rxCtrlSeq`) so control frames (`FILE_META`, `COMPLETE`, etc.) cannot be replayed or tampered with.

---

## 2. Protocol & Engine Flow (`protocol.ts` & `PeerTransferEngine.ts`)

1. **`protocol.ts`:**
   - Extend `DataChannelControlMessage` with `KEY_EXCHANGE` (`role`, `publicKey`, optional `salt`) and `SEALED` (`seq`, `iv`, `ciphertext`).
   - Add strict schema validation in `parseDataChannelControlMessage`.
2. **`PeerTransferEngine.ts`:**
   - `startSender(file)` / `startReceiver(identifier, shareSecret?)` call `assertWebCryptoAvailable()` upfront (fail-closed if insecure non-HTTPS non-localhost origin).
   - On `dc.onopen`: both peers exchange `KEY_EXCHANGE`.
   - Sender awaits receiver `KEY_EXCHANGE` -> derives `aesKey` & `safetyCode` -> emits `onSecurityReady` -> sends `SEALED(FILE_META)`.
   - Receiver awaits sender `KEY_EXCHANGE` -> derives `aesKey` & `safetyCode` -> emits `onSecurityReady` -> accepts `SEALED(FILE_META)` -> prompts user (`awaiting-acceptance`).
   - `streamFileChunks`: encrypts each 64 KB slice via `encryptChunk(aesKey, sessionSalt, sentChunks, buffer)` before `dataChannel.send()`, then sends `SEALED(COMPLETE)` and waits for `SEALED(RECEIVED)`.
   - `handleReceiverBinaryChunk`: serializes decryption + `expectedChunkIndex` verification + `activeSink.write(plaintext)` inside `this.receiverWriteChain`, guaranteeing strictly monotonic decryption and zero disk writes for unverified/tampered frames.

---

## 3. UI & Hook Updates
- **`usePeerSender.ts` / `usePeerReceiver.ts`:** Expose `securityInfo: { safetyCode: string; hasShareSecret: boolean; algorithm: string } | null`; read `#k` hash secret on receiver.
- **`PairingCard.tsx`:** Include `#k=${shareSecret}` in `shareUrl` + QR payload and show fragment-key status note.
- **`TransferTelemetryCard.tsx` / `SenderPage.tsx` / `ReceiverPage.tsx`:** Display `AES-256-GCM · ECDH` encryption state and live **Safety Code (`XXX-XXX`)** badge once derived.

---

## 4. Test Coverage (`frontend/tests/unit/`)
- **`chunkCrypto.test.ts`:** Tests HKDF/ECDH symmetry, identical Safety Code on both peers, `#k` PSK isolation (mismatched `#k` fails decryption), 1-bit ciphertext tamper failure, 1-bit header/AAD tamper failure, and wrong-index reorder rejection.
- **`protocol.test.ts` & `peerTransferEngine.test.ts`:** Verify `KEY_EXCHANGE` / `SEALED` parsing, end-to-end encrypted transfer (verifying `sentFrames` never contain plaintext bytes), and explicit abort + zero partial disk write when a network attacker flips a byte in an in-flight DataChannel chunk frame.
