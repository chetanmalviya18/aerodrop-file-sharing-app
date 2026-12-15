# Requirements — Tamper-Proof End-to-End Encrypted Chunk Transfer

## 1. Security Objective
Protect every P2P file transfer chunk and control metadata against tampering, injection, bit-flipping, reordering, replay, truncation, and active signaling-server Man-in-the-Middle (MITM) attacks — while maintaining O(1) streaming memory usage for payloads up to 1 GB.

## 2. Threat Model & Security Guarantees
1. **Per-Chunk Confidentiality & Integrity (AES-256-GCM AEAD):**
   - Every 64 KB binary slice sent over `RTCDataChannel` MUST be encrypted and authenticated with **AES-256-GCM** using standard **Web Crypto API (`crypto.subtle`)** before calling `dataChannel.send()`.
   - Every incoming binary frame MUST pass `AES-256-GCM` authentication tag verification and decryption **before** any byte is written to `FileWriteSink` (disk or fallback blob).
   - If even a single bit is altered in the ciphertext, IV, chunk index, or 16-byte authentication tag, decryption MUST reject the frame, immediately abort the transfer and `FileWriteSink` (discarding partial data), notify the peer, and surface an explicit security error (`"Chunk integrity verification failed: data may have been tampered with."`).

2. **Strict Anti-Replay, Anti-Reorder, and Truncation Protection:**
   - Binary frames MUST explicitly carry a monotonically increasing `chunkIndex` (`uint32`), bound cryptographically via AES-GCM **Additional Authenticated Data (AAD)** together with the transfer session salt/context so an attacker cannot swap, duplicate, skip, or splice chunks across positions or sessions.
   - The receiver MUST enforce `frame.chunkIndex === expectedChunkIndex` (`0 .. totalChunks - 1`) and exact final `totalBytes` / `totalChunks` verification before closing the output stream.
   - All AES-GCM 12-byte IVs MUST be unique per chunk within the session key (`4-byte session salt || 8-byte monotonic chunk counter`), guaranteeing zero IV reuse up to the full 1 GB limit (`16,384` chunks).

3. **Zero-Server-Trust Key Exchange (ECDH P-256 + URL Fragment `#k` Secret):**
   - **Ephemeral ECDH (`P-256`) Key Exchange:** Upon `RTCDataChannel` open (or handshake control phase), sender and receiver exchange fresh ephemeral ECDH P-256 public keys (`KEY_EXCHANGE`).
   - **Out-of-Band Link/QR Secret (`#k=<base64url>`):** When creating a room, the sender generates a random 256-bit pre-shared secret placed **exclusively in the URL hash fragment** (`/receive/<roomId>#k=...`) and embedded in the QR code. Because URL fragments are never transmitted in HTTP requests or WebSocket signaling, combining `#k` with the ECDH shared secret via **HKDF-SHA256** ensures even a compromised signaling server or TURN relay cannot forge, tamper with, or decrypt chunks.
   - **Short-Code Pairing Safety Verification (SAS):** When joining via the 6-character pairing code (without `#k`), ECDH P-256 + HKDF derives the session key and both UIs compute and display an identical **6-digit Safety Number (`XXX-XXX`)** derived from the key + exchanged public keys so users can visually confirm no MITM occurred.
   - **Signed / Authenticated Metadata (`FILE_META`):** `FILE_META` MUST be bound to or sent encrypted/authenticated under the derived session key (i.e. `KEY_EXCHANGE` completes first before encrypted `FILE_META` / `ACCEPT` / chunks), preventing tampering with filename, file size, or chunk count.

4. **Strict Fail-Closed Policy (Zero Silent Downgrade):**
   - Transfer initialization MUST require a Secure Context with `crypto.subtle` available (`https://` or `http://localhost`).
   - If Web Crypto is unavailable, both sender and receiver MUST fail closed with an explicit error and NEVER fall back to unauthenticated plaintext chunks.

## 3. UI & UX Visibility Requirements
- Display encryption & integrity status (`AES-256-GCM · Verified`) and the **6-digit Safety Code** in `PairingCard` / active `SenderPage` and `ReceiverPage` views (plus `TransferTelemetryCard`) once the E2EE session key is established.
- Update `PairingCard` share URL and QR code payload to include `#k=<secret>` when active, with clear helper text noting that the encryption key stays in the URL fragment and never touches the server.

## 4. Compatibility & Non-Functional Requirements
- Stream performance for 1 GB files MUST preserve 64 KB slice backpressure and O(1) heap footprint (no whole-file hashing/buffering in RAM).
- Existing tests in `backend/main-server` (14) and `frontend` (32) MUST remain green, plus new unit tests covering:
  - HKDF + AES-256-GCM encryption/decryption roundtrip
  - Bit-flip tamper detection aborting `FileWriteSink` before disk write
  - Chunk reorder / duplicate index rejection
  - Out-of-band `#k` PSK mismatch rejection (simulating signaling MITM)
