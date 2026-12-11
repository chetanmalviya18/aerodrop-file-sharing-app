# Requirements Specification — AeroDrop P2P Direct File Transfer

**Feature:** `p2p-file-transfer`  
**Stage:** 1 of 3 (`requirements.md` — Pending User Approval)  
**Project:** AeroDrop (`d:\My-Projects\PERN Stack\aerodrop`)

---

## 1. Executive Summary & Goal

Redesign **AeroDrop** from a server-stored chunked file-sharing platform (*upload-to-server, then download-from-server*) into a **Direct Peer-to-Peer (P2P) File Transfer System**.

Instead of uploading files to an intermediate cloud drive or storage cluster, **User A (Sender)** transfers files directly to **User B (Receiver)** over a direct encrypted peer-to-peer connection (`WebRTC RTCDataChannel`), even when both users are geographically far apart and behind separate NAT/router networks.

For this initial redesign milestone, the maximum supported file size is **1 GB (`1,073,741,824` bytes)**.

---

## 2. Scope & Architectural Shift

### In Scope
- Direct browser-to-peer file streaming over **WebRTC `RTCDataChannel`** (zero server-side file storage).
- Lightweight **WebSocket Signaling Server** inside `backend/main-server` to broker transfer rooms, peer readiness, SDP offers/answers, and ICE candidates.
- **Remote NAT Traversal** via configurable **STUN** and **TURN** ICE servers so distant peers on different networks can connect reliably.
- **1 GB (`1,073,741,824` bytes) maximum file size** enforcement on both Sender and Receiver.
- Bounded-memory chunked streaming (`File.slice()` + DataChannel backpressure) and direct-to-disk / streaming save on Receiver.
- Shareable transfer link (and optional short room code) UX, live progress/speed/status indicators, transfer cancellation, and clean peer disconnect handling.
- Updating the Admin/Observability view (`/admin-1822`) to monitor active signaling rooms, peer counts, ICE/signaling health, and live signaling logs without storing user file payloads or filenames.

### Out of Scope (Initial Milestone)
- Files larger than **1 GB** (deferred for future expansion).
- Offline store-and-forward / cloud fallback when the Receiver is offline (pure direct P2P only; both peers must be online during transfer).
- Multi-receiver (1-to-many) simultaneous broadcasting from a single room.
- Folder / multi-file bundling (single-file transfer per session in v1).
- User accounts, login/OAuth, and persistent transfer history in PostgreSQL.

---

## 3. Functional Requirements

### FR-1: File Selection & 1 GB Size Limit Enforcement
- **FR-1.1:** The Sender UI (`/`) shall allow User A to select a single file via click or drag-and-drop.
- **FR-1.2:** The system shall enforce a strict file size range of `1 byte <= file.size <= 1,073,741,824 bytes` (`1 GB`).
- **FR-1.3:** Files exceeding `1 GB` or empty (`0 bytes`) shall be rejected immediately before creating a signaling session, displaying a clear, actionable validation message in the UI.
- **FR-1.4:** The Receiver client shall independently validate the `size` field received in the peer metadata handshake and automatically reject/abort any transfer declaring `size <= 0` or `size > 1,073,741,824` bytes.

### FR-2: Transfer Room Creation & Peer Pairing
- **FR-2.1:** When User A confirms a valid file to share, the Sender client shall request/create an ephemeral transfer room via the signaling server and receive:
  - A unique `roomId` (e.g., UUID or cryptographically random token) forming a shareable URL (`/receive/:roomId` or `/file/:roomId`).
  - A short human-friendly pairing code (e.g., 6-character alphanumeric code) mapped to the same session so User B can either open the link or enter the code.
- **FR-2.2:** Each room shall allow **at most 2 peers** (1 Sender + 1 Receiver). Any additional peer attempting to join an occupied room shall receive a `ROOM_FULL` error.
- **FR-2.3:** Rooms shall exist strictly in memory on the signaling server and automatically expire/clean up when the Sender disconnects, the transfer completes/cancels, or an idle TTL elapses.

### FR-3: Remote Signaling & NAT Traversal (Far-Away Connectivity)
- **FR-3.1:** The signaling server shall relay only connection-setup messages (`join`, `peer-joined`, `offer`, `answer`, `ice-candidate`, `peer-left`, `error`) over WebSockets. No file binary data shall ever be sent over WebSockets.
- **FR-3.2:** Both peers shall use configured **STUN** servers to discover public reflexive addresses and attempt a direct peer-to-peer connection across different ISPs/regions.
- **FR-3.3:** Both peers shall support configurable **TURN** relay servers (via environment configuration / ephemeral ICE config endpoint) as an automatic ICE fallback when direct P2P hole-punching is blocked by symmetric NATs or strict firewalls.
- **FR-3.4:** The UI shall clearly display the connection state (`Waiting for receiver`, `Negotiating peer connection`, `Connected (Direct P2P)` or `Connected (Relayed via TURN)`, `Disconnected`).

### FR-4: Metadata Handshake & Explicit Receiver Consent
- **FR-4.1:** Once the `RTCDataChannel` opens, the Sender shall transmit a JSON metadata control message containing sanitized `fileName`, `fileSize`, `mimeType`, `chunkSize`, and `totalChunks` (and optional `sha256` checksum if enabled).
- **FR-4.2:** The Receiver UI shall display the incoming file name, formatted size, and connection status, and wait for User B to click **Accept & Download** (or **Decline**) before file chunk streaming begins.
- **FR-4.3:** Filenames received from a remote peer shall be sanitized (stripping path separators, control characters, and unsafe HTML) before rendering or saving to disk.

### FR-5: Streaming Chunk Transfer & Backpressure Control
- **FR-5.1:** After Receiver acceptance, the Sender shall read the file sequentially using `File.slice()` in fixed small chunks (e.g., `16 KB`–`64 KB`) rather than loading the entire file into memory.
- **FR-5.2:** The Sender shall respect `RTCDataChannel.bufferedAmount` and `bufferedAmountLowThreshold` (`bufferAmountLow` event) to pause/resume reading, keeping browser memory usage bounded throughout transfers up to `1 GB`.
- **FR-5.3:** The Receiver shall stream incoming chunks incrementally:
  - Prefer writing directly to disk via the browser **File System Access API** (`showSaveFilePicker`) when available.
  - Provide a graceful streaming/in-memory fallback for browsers without `showSaveFilePicker` (while clearly warning if browser memory constraints apply near `1 GB`).
- **FR-5.4:** Upon receiving all `totalChunks` and verifying `receivedBytes === fileSize` (and matching completion control frame), the Receiver shall finalize and close the saved file.

### FR-6: Live Progress, Cancellation & Failure Handling
- **FR-6.1:** Both Sender and Receiver UIs shall display real-time transfer progress (`%`), transferred bytes (`MB / total`), transfer speed (`MB/s`), and estimated time remaining (ETA).
- **FR-6.2:** Either peer shall be able to cancel an active transfer at any moment; cancelling shall send a `CANCEL` control message (or close the DataChannel), stop reading/writing, discard incomplete temporary output where possible, and notify the peer cleanly.
- **FR-6.3:** If either peer closes the tab or loses network connectivity mid-transfer, the DataChannel/ICE state change or signaling `peer-left` event shall immediately abort the transfer and show an explicit error/retry state to the remaining peer.

### FR-7: Observability & Legacy Storage Cleanup
- **FR-7.1:** The legacy server-side file upload/chunk/download storage pipeline (`storage-node` cluster and PostgreSQL `File`/`Chunk` tables) shall be deprecated/removed from the active transfer flow so no files are uploaded to or stored on servers.
- **FR-7.2:** The `/admin-1822` dashboard shall be updated to show P2P system health: active signaling rooms, active peer connections, signaling server status, and live signaling logs (excluding any private file contents or sensitive payloads).

---

## 4. Non-Functional Requirements

- **NFR-1 (Zero Payload Storage):** File bytes MUST travel exclusively over WebRTC (`RTCDataChannel`)—never persisted to disk on `main-server`, `storage-node`, or PostgreSQL.
- **NFR-2 (Encryption in Transit):** All WebRTC DataChannel traffic uses mandatory **DTLS** encryption; signaling in production must operate over `WSS` / `HTTPS`.
- **NFR-3 (Memory Safety):** Transferring a `1 GB` file MUST NOT allocate a single `1 GB` `ArrayBuffer` on the Sender side; memory footprint during transfer must remain bounded (target `< 100 MB` active chunk/buffer overhead on Sender and on Receiver when using File System Access API).
- **NFR-4 (Credential Hygiene):** No STUN/TURN credentials or secrets shall be hardcoded in source files; ICE configuration must be supplied via environment variables.
- **NFR-5 (Latency & Responsiveness):** UI progress updates should throttle smoothly (e.g., every ~100–250 ms) so React rendering does not bottleneck high-speed transfers.

---

## 5. Acceptance Criteria

1. **AC-1 (1 GB File Limit):** Selecting a file of `1.1 GB` on `/` is immediately blocked with a clear "Maximum file size is 1 GB" message; selecting a valid `500 MB` or `1 GB` file succeeds into room creation.
2. **AC-2 (Remote Transfer Without Server Upload):** User A on Network 1 creates a room and shares the link/code with User B on Network 2. After User B accepts, the file streams directly via WebRTC and arrives byte-for-byte identical without any file chunks written to the backend server or database.
3. **AC-3 (Consent & Rejection):** User B sees file name and size before bytes are saved; clicking **Decline** aborts the session and notifies User A without saving any file.
4. **AC-4 (Room Capacity Guard):** A 3rd user opening an already paired room link receives a `ROOM_FULL` notice and cannot intercept the active transfer.
5. **AC-5 (Mid-Transfer Disconnect / Cancel):** Closing User A's browser tab or clicking **Cancel** during transfer stops the Receiver stream within 5 seconds and displays a clear interrupted-transfer message.
6. **AC-6 (Firewall / NAT Relay Support):** When direct peer connection fails (simulated symmetric NAT / blocked UDP), ICE falls back to configured TURN relay and completes the transfer.

---

## 6. Open Decisions for User Confirmation (Before `design.md`)

Please review and confirm the following before I proceed to **Stage 2 (`design.md`)**:

1. **Legacy `storage-node` & PostgreSQL Removal:** Should we completely retire `backend/storage-node` and the `File`/`Chunk` Prisma storage pipeline from the active Docker/app architecture (pure P2P only), or keep `storage-node` archived in the repo unused?
2. **TURN Relay Infrastructure:** Should `docker-compose.yml` include a self-hosted **`coturn`** container for local/production NAT relay testing alongside public STUN servers, or only accept external TURN credentials via `.env`?
3. **Pairing Mechanism:** Should both **shareable link** (`/receive/:roomId`) and **6-character room code** entry on the home page be supported in v1?
