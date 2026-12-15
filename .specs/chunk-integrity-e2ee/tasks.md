# Implementation Tasks — Tamper-Proof End-to-End Encrypted Chunk Transfer

- [x] **[TASK-1.1] Implement Web Crypto E2EE Module (`ChunkCrypto.ts`) & Protocol Extensions**
  - Create `frontend/src/features/transfer/infrastructure/ChunkCrypto.ts` with `assertWebCryptoAvailable`, `#k` URL-fragment secret generation/parsing, ECDH P-256 key generation, HKDF-SHA256 AES-256-GCM key + 6-digit Safety Code derivation, `encryptChunk`/`decryptChunk` (`[4B index | 12B IV | ciphertext+tag]`), and `sealControlMessage`/`unsealControlMessage`.
  - Extend `frontend/src/features/transfer/domain/protocol.ts` with `KEY_EXCHANGE` and `SEALED` control message types and strict validation.
  - Verify `cd frontend && npm run lint && npm run build`.

- [ ] **[TASK-1.2] Wire E2EE Handshake & Per-Chunk Verification into `PeerTransferEngine.ts`**
  - Update `PeerTransferEngine` to enforce `assertWebCryptoAvailable()`, run ephemeral ECDH + optional `#k` PSK handshake over `KEY_EXCHANGE`, seal post-handshake control messages via `SEALED`, encrypt every 64 KB slice with `encryptChunk`, and serially decrypt/verify/sequence-check every received frame before `FileWriteSink.write()`.
  - Fail closed and abort `FileWriteSink` on any integrity tag failure, chunk index mismatch, or PSK mismatch.
  - Verify `cd frontend && npm run lint && npm run build`.

- [ ] **[TASK-1.3] Expose E2EE `#k` Fragment Links & Safety Code in Hooks and UI**
  - Update `usePeerSender.ts` and `usePeerReceiver.ts` to manage `shareSecret` and `securityInfo` (`safetyCode`, `hasShareSecret`, `algorithm`).
  - Update `PairingCard.tsx`, `TransferTelemetryCard.tsx`, `SenderPage.tsx`, and `ReceiverPage.tsx` to include `#k=...` in QR/share URLs, read `#k` from `window.location.hash` (or pasted share URLs), and show live encryption & Safety Code verification badges.
  - Verify `cd frontend && npm run lint && npm run build`.

- [ ] **[TASK-2.1] Cryptographic & Tamper-Detection Unit Tests + Full Verification**
  - Add `frontend/tests/unit/chunkCrypto.test.ts` testing ECDH+HKDF derivation, matching Safety Codes, `#k` mismatch failure, 1-bit ciphertext tamper failure, 1-bit index/AAD tamper failure, and control envelope replay/tamper rejection.
  - Update `frontend/tests/unit/protocol.test.ts` and `frontend/tests/unit/peerTransferEngine.test.ts` (including an active MITM bit-flip tamper test on an in-flight DataChannel chunk confirming `writeSink.write` never receives tampered bytes and `writeSink.abort` triggers).
  - Run `npm test`, `npm run lint`, and `npm run build` in `frontend/`, `admin/`, and `backend/main-server/`.
