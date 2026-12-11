# Technical Design — AeroDrop P2P Direct File Transfer

**Feature:** `p2p-file-transfer`  
**Stage:** 2 of 3 (`design.md` — Pending User Approval)  
**Approved Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/p2p-file-transfer/requirements.md)  
**Confirmed Architecture Decisions:**
1. **Pure P2P Runtime:** Decommission `backend/storage-node` and the PostgreSQL `File`/`Chunk` storage pipeline (`prisma`, `busboy`, `multer`, `node-cron` cleanup worker) from active runtime.
2. **TURN Relay Infrastructure:** Include a self-hosted `coturn` service in Docker Compose alongside configurable STUN/TURN environment variables.
3. **Pairing UX:** Support both shareable URLs (`/receive/:roomId`, with `/file/:roomId` alias) and 6-character pairing codes.
4. **Repository Structure:** Unified monorepo `.git` at [`aerodrop/`](file:///d:/My-Projects/PERN%20Stack/aerodrop) root (completed).

---

## 1. High-Level Architecture

AeroDrop transitions from a 3-tier chunk-storage cluster into a **zero-storage WebRTC P2P transfer platform** with a lightweight signaling & ICE-config coordinator.

```mermaid
flowchart LR
    subgraph PeerA["Sender Browser (User A)"]
        SUI["Sender UI (/)"]
        SEng["PeerTransferEngine (Sender)"]
        SSig["SignalingClient (WS)"]
    end

    subgraph PeerB["Receiver Browser (User B)"]
        RUI["Receiver UI (/receive/:id)"]
        REng["PeerTransferEngine (Receiver)"]
        RSig["SignalingClient (WS)"]
    end

    subgraph Infra["Backend & NAT Traversal"]
        Coord["Main Server (:2000) — Express + WebSocket Signaling"]
        Turn["coturn TURN/STUN Server (:3478)"]
        Stun["Public / Configured STUN Servers"]
    end

    SSig <-- "WSS/WS (/ws): room, offer, answer, ICE" --> Coord
    RSig <-- "WSS/WS (/ws): room, offer, answer, ICE" --> Coord
    SUI -. "GET /api/ice-config" .-> Coord
    RUI -. "GET /api/ice-config" .-> Coord

    SEng <-- "Direct WebRTC RTCDataChannel (DTLS + SCTP)" --> REng
    SEng <-. "ICE Binding / Fallback Relay" .-> Stun
    SEng <-. "TURN Relay (Strict NAT/Firewall)" .-> Turn
    REng <-. "TURN Relay (Strict NAT/Firewall)" .-> Turn
```

### Architectural Principles
- **Zero Payload Persistence:** `backend/main-server` never receives, buffers, or persists file bytes or filenames.
- **Strict Separation of Concerns:**
  - **Domain Layer:** Room entities, `1 GB` (`1,073,741,824` bytes) size invariant, signaling & DataChannel wire protocol types.
  - **Application Layer:** `RoomService` (lifecycle/pairing), `IceConfigService` (STUN/TURN + ephemeral HMAC credentials), `PeerTransferEngine` (chunk streaming & backpressure).
  - **Infrastructure Layer:** `ws` WebSocket server, `RTCPeerConnection` / `File System Access API` browser adapters, Pino logger.
  - **Presentation Layer:** Express REST routes (`/api/health`, `/api/ice-config`, `/api/rooms/stats`, `/api/logs`) and React/Tailwind/Framer Motion pages (`/`, `/receive/:id`, `/admin-1822`).

---

## 2. Backend Design (`backend/main-server`)

### 2.1 Legacy Cleanup & Dependencies
- **Remove from active runtime:**
  - `backend/storage-node/` directory and `backend/data/` mount references from Docker Compose.
  - PostgreSQL service and Prisma schema/client (`@prisma/client`, `@prisma/adapter-pg`, `prisma`, `prisma.config.ts`).
  - Legacy upload/storage packages from `backend/main-server/package.json`: `busboy`, `@types/busboy`, `multer`, `@types/multer`, `form-data`, `axios`, `node-cron`.
- **Add to `backend/main-server/package.json`:**
  - `ws` (WebSocket server) and `@types/ws`.
  - `vitest` (devDependency for unit/integration testing).

### 2.2 Backend Module Structure

```text
backend/main-server/
├── package.json
├── tsconfig.json               # Typechecking (includes src/ and tests/)
├── tsconfig.build.json         # Production build (includes src/ ONLY -> clean dist/)
├── .env.example
├── src/
│   ├── domain/
│   │   ├── constants.ts        # MAX_FILE_SIZE_BYTES = 1_073_741_824, MAX_PEERS_PER_ROOM = 2
│   │   ├── room.types.ts       # Room, PeerConnectionInfo, RoomState, RoomStatsDTO
│   │   └── signaling.types.ts  # Discriminated union for WS signaling messages
│   ├── application/
│   │   ├── ports/
│   │   │   └── room-registry.port.ts # IRoomRegistry interface for future Redis/distributed swap
│   │   └── services/
│   │       ├── room.service.ts      # In-memory RoomService implementing IRoomRegistry
│   │       └── iceConfig.service.ts # Parses STUN/TURN envs & generates ephemeral coturn HMAC creds
│   ├── infrastructure/
│   │   ├── config/env.ts       # Validated environment configuration
│   │   ├── logging/logger.ts   # Pino logger + 100-entry stdout ring buffer
│   │   └── ws/signaling.server.ts # WebSocketServer (/ws), heartbeat ping/pong, message routing
│   ├── presentation/
│   │   ├── controllers/
│   │   │   └── system.controller.ts # health, getIceConfig, getRoomStats
│   │   ├── routes/
│   │   │   ├── index.ts        # Aggregates /api/health, /api/ice-config, /api/rooms, /api/logs
│   │   │   ├── system.routes.ts
│   │   │   └── log.routes.ts
│   │   ├── middleware/
│   │   │   ├── error.middleware.ts
│   │   │   └── logger.middleware.ts
│   │   └── errors/
│   │       └── errors.ts       # AppError hierarchy (400, 404, 409, 410, 500)
│   ├── app.ts                  # Express app composition root
│   └── index.ts                # Creates http.Server, attaches Express + SignalingServer, starts TTL sweep
└── tests/
    ├── unit/                   # room.service.test.ts, iceConfig.service.test.ts
    └── integration/            # signaling.server.test.ts
```

### 2.3 Room Lifecycle & Pairing (`RoomService`)
- **Identifiers:**
  - `roomId`: `crypto.randomUUID()` (used in shareable URL `/receive/:roomId`).
  - `code`: 6-character uppercase alphanumeric string excluding ambiguous chars (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), collision-checked against active rooms.
- **State Machine:**
  - `waiting` (1 peer: Sender joined, waiting for Receiver) → `paired` (2 peers: Sender + Receiver) → `closed` (peer left or TTL expired).
- **Capacity Guard:**
  - Joining a room with `2` peers returns `{ type: "error", code: "ROOM_FULL", message: "This transfer room already has two connected peers." }`.
  - Joining a non-existent or expired room/code returns `{ type: "error", code: "ROOM_NOT_FOUND", message: "Transfer room not found or expired." }`.
- **Automatic Expiry & Cleanup:**
  - Waiting rooms expire after `ROOM_IDLE_TTL_MS` (default `15 * 60 * 1000` = 15 minutes) via a lightweight interval sweep (`60s`).
  - When Sender disconnects from `/ws`, the room closes immediately and notifies the Receiver (`peer-left`), deleting the room from memory.
  - When Receiver disconnects, Sender is notified (`peer-left`) and the room either resets to `waiting` (or closes if transfer was in progress—Sender UI decides whether to keep waiting or generate a new room).

### 2.4 Signaling Protocol (`/ws`)

All WebSocket frames are UTF-8 JSON capped at `64 KB` max payload size (`maxPayload: 65536`) to enforce that no file data is ever transmitted via WebSockets.

| Direction | Message `type` | Payload Fields | Behavior |
| :--- | :--- | :--- | :--- |
| **Client → Server** | `create-room` | `{}` | Creates room, assigns client as `sender`, replies `room-created`. |
| **Client → Server** | `join-room` | `{ identifier: string }` | Looks up by `roomId` or 6-char `code`; assigns client as `receiver`, replies `room-joined`, notifies sender `peer-joined`. |
| **Client → Server** | `offer` | `{ roomId: string, sdp: RTCSessionDescriptionInit }` | Relayed from Sender to Receiver only. |
| **Client → Server** | `answer` | `{ roomId: string, sdp: RTCSessionDescriptionInit }` | Relayed from Receiver to Sender only. |
| **Client → Server** | `ice-candidate` | `{ roomId: string, candidate: RTCIceCandidateInit }` | Relayed to the opposite peer in the same room. |
| **Client → Server** | `leave-room` | `{ roomId: string }` | Gracefully leaves room and notifies opposite peer (`peer-left`). |
| **Server → Client** | `room-created` | `{ roomId: string, code: string, expiresAt: number }` | Sent to Sender. |
| **Server → Client** | `room-joined` | `{ roomId: string, role: "receiver" }` | Sent to Receiver. |
| **Server → Client** | `peer-joined` | `{ roomId: string }` | Sent to Sender when Receiver joins. |
| **Server → Client** | `peer-left` | `{ roomId: string, role: "sender" \| "receiver" }` | Sent to remaining peer on disconnect/leave. |
| **Server → Client** | `error` | `{ code: string, message: string }` | Validation/capacity/state error. |

### 2.5 ICE Configuration & Ephemeral TURN Credentials (`IceConfigService`)
- **`GET /api/ice-config`** returns:
  ```json
  {
    "iceServers": [
      { "urls": ["stun:stun.l.google.com:19302"] },
      {
        "urls": ["turn:localhost:3478"],
        "username": "1797000000:aerodrop-abc123",
        "credential": "<hmac-sha1-base64>"
      }
    ],
    "maxFileSizeBytes": 1073741824
  }
  ```
- **Credential Generation:** When `TURN_SECRET` is configured (matching `coturn`'s `--use-auth-secret`), `IceConfigService` computes time-limited credentials (`ttl = env.TURN_TTL_SECONDS`, default `3600`s) using Node's `crypto.createHmac("sha1", TURN_SECRET)` so long-lived TURN secrets are never exposed to the browser. If static `TURN_USERNAME` + `TURN_PASSWORD` are supplied instead (e.g., third-party TURN provider), those are returned.

### 2.6 HTTP Endpoints (`main-server`)
- `GET /api/health`: `{ status: "OK", service: "aerodrop-signaling" }`
- `GET /api/ice-config`: Returns `iceServers` and `maxFileSizeBytes`.
- `GET /api/rooms/stats`: Returns `{ activeRooms, waitingRooms, pairedRooms, connectedPeers, rooms: [{ roomIdPreview, state, peerCount, createdAt, expiresAt }] }` (anonymized `roomIdPreview` = first 8 chars; zero filenames or user IPs).
- `GET /api/logs`: Returns up to latest 100 operational logs.

---

## 3. Frontend Design (`frontend/`)

### 3.0 Feature-Sliced Folder Architecture
```text
frontend/
├── src/
│   ├── app/                    # App.tsx router & root layout
│   ├── pages/                  # Route entrypoints: SenderPage, ReceiverPage, AdminPage
│   ├── features/
│   │   ├── transfer/
│   │   │   ├── domain/         # protocol.ts (1 GB invariants, framing, sanitizeFileName)
│   │   │   ├── infrastructure/ # SignalingClient.ts, PeerTransferEngine.ts, FileWriterAdapter.ts
│   │   │   ├── hooks/          # usePeerSender.ts, usePeerReceiver.ts
│   │   │   └── components/     # Dropzone, PairingCard, TransferProgress, ConnectionBadge
│   │   └── admin/
│   │       ├── hooks/          # useRoomStats.ts, useLiveLogs.ts
│   │       └── components/     # DashboardStats, SignalingStatus, ActiveRoomsList, LiveLogs
│   └── shared/
│       ├── config/api.ts
│       ├── components/BrandHeader.tsx
│       └── utils/formatBytes.ts
└── tests/
    └── unit/                   # protocol.test.ts, signalingClient.test.ts, peerTransferEngine.test.ts
```

### 3.1 File Size & Framing Protocol (`src/features/transfer/domain/protocol.ts`)
- **Constants:**
  - `MAX_FILE_SIZE_BYTES = 1024 * 1024 * 1024` (`1,073,741,824` bytes = `1 GB`)
  - `CHUNK_SIZE = 64 * 1024` (`65,536` bytes = `64 KB`)
  - `BUFFERED_AMOUNT_HIGH_WATER = 1024 * 1024` (`1 MB`)
  - `BUFFERED_AMOUNT_LOW_WATER = 256 * 1024` (`256 KB`)
- **DataChannel Wire Format:**
  - **Control Messages (UTF-8 JSON string):**
    - `FILE_META`: `{ type: "FILE_META", fileName: string, fileSize: number, mimeType: string, chunkSize: number, totalChunks: number }`
    - `ACCEPT`: `{ type: "ACCEPT" }`
    - `DECLINE`: `{ type: "DECLINE" }`
    - `CANCEL`: `{ type: "CANCEL", reason?: string }`
    - `COMPLETE`: `{ type: "COMPLETE", totalChunks: number, totalBytes: number }`
  - **Binary Payload Frames:** Raw `ArrayBuffer` slices (exactly `CHUNK_SIZE` bytes, except final slice) sent sequentially over a single ordered, reliable `RTCDataChannel` (`ordered: true`).
- **Filename Sanitization (`sanitizeFileName`):**
  - Strips directory components (`/`, `\`), removes `..`, removes ASCII control characters (`0x00–0x1F`), falls back to `"aerodrop-file"` if empty, and caps length at 200 characters.

### 3.2 WebRTC Transfer Engine (`src/features/transfer/infrastructure/PeerTransferEngine.ts`)

```mermaid
sequenceDiagram
    participant A as Sender Engine
    participant WS as Signaling (/ws)
    participant B as Receiver Engine

    A->>WS: create-room
    WS-->>A: room-created (roomId, code)
    B->>WS: join-room (roomId or code)
    WS-->>B: room-joined
    WS-->>A: peer-joined

    A->>A: Create RTCPeerConnection + DataChannel("aerodrop-file")
    A->>WS: offer (SDP)
    WS-->>B: offer (SDP)
    B->>WS: answer (SDP)
    WS-->>A: answer (SDP)
    A<<->>B: Trickle ICE candidates via WS (STUN / coturn TURN)

    Note over A,B: RTCDataChannel Open (DTLS Encrypted)
    A->>B: JSON FILE_META (sanitized name, size <= 1GB, totalChunks)
    B->>B: Validate 0 < size <= 1 GB; prompt User B consent
    B->>A: JSON ACCEPT
    loop File.slice(offset, offset + 64KB) with bufferedAmount flow control
        A->>B: Binary ArrayBuffer chunk
        B->>B: Write to FileSystemWritableFileStream (or Blob fallback)
    end
    A->>B: JSON COMPLETE
    B->>B: Verify receivedBytes === fileSize & close file handle
```

#### Bounded-Memory Streaming Details
- **Sender (`streamFileChunks`):**
  - Reads `const slice = file.slice(offset, offset + CHUNK_SIZE); const buf = await slice.arrayBuffer();` one slice at a time.
  - Before calling `dataChannel.send(buf)`, if `dataChannel.bufferedAmount >= BUFFERED_AMOUNT_HIGH_WATER`, awaits `bufferedamountlow` event (with `bufferedAmountLowThreshold = BUFFERED_AMOUNT_LOW_WATER`)—plus a safety timeout/abort check if the channel closes—so memory remains flat even on a 1 GB file.
- **Receiver (`FileWriterAdapter`):**
  - **Strategy 1 (Primary — `File System Access API`):** Uses `window.showSaveFilePicker({ suggestedName: sanitizedName })` when clicked by User B on **Accept & Download** (preserving the required user-gesture context!). Each incoming `ArrayBuffer` is written directly to `FileSystemWritableFileStream` via an async serial write queue (`writeQueue = writeQueue.then(() => writable.write(chunk))`) so chunks are flushed to disk in strict order without accumulating in JS heap.
  - **Strategy 2 (Fallback — Browsers without `showSaveFilePicker`, e.g. Firefox/Safari):** Accumulates `Uint8Array` parts in an array and triggers an `<a download>` `Blob` download on `COMPLETE`. For files `> 512 MB` in fallback browsers, displays a clear advisory banner that Chromium/Edge/Chrome supports direct-to-disk streaming for 1 GB transfers.
- **Connection Mode Detection:**
  - Periodically queries `pc.getStats()` while connected to inspect the active nominated `candidate-pair` and reports `"direct"` (`host` / `srflx` / `prflx`) vs `"relay"` (`relay` via TURN) to the UI.

### 3.3 Frontend Component & Route Updates
- **`/` (`src/pages/SenderPage.tsx`):**
  - Keeps AeroDrop's glassmorphic card & Framer Motion visual identity using `features/transfer/components/*` and `usePeerSender`.
  - Shows `"Up to 1 GB • Direct P2P (Zero Server Storage)"`.
  - Validates `file.size > 0 && file.size <= MAX_FILE_SIZE_BYTES` immediately on selection.
  - Displays **"Send File"** vs **"Receive with Code"** mode switch so User B can enter a 6-character code right from `/`.
  - Once room is created, shows shareable link (`/receive/:roomId`) + 6-character code, peer connection status badge, live progress bar, speed (`MB/s`), ETA, and **Cancel Transfer** button.
- **`/receive/:id` & `/file/:id` (`src/pages/ReceiverPage.tsx`):**
  - Uses `usePeerReceiver` to connect to `/ws`, join room by URL `:id`, complete WebRTC handshake, validate incoming `FILE_META` (`<= 1 GB`), and display sanitized filename, size, and connection mode badge (`Direct P2P` / `TURN Relay`).
  - **Accept & Download** button invokes `showSaveFilePicker` (where supported) inside the click handler and sends `ACCEPT` to Sender.
  - **Decline** sends `DECLINE` and closes session cleanly.
- **`/admin-1822` (`src/pages/AdminPage.tsx`):**
  - `DashboardStats.tsx`: Active Rooms, Waiting Rooms, Paired Transfers, Connected Peers (`/api/rooms/stats`).
  - `SignalingStatus.tsx`: Signaling Server health (`/api/health`) and Configured ICE Servers summary (`/api/ice-config`).
  - `ActiveRoomsList.tsx`: Active anonymized signaling rooms table/cards (no filenames).
  - `LiveLogs.tsx`: Re-enabled on `/admin-1822` to display live signaling logs (`/api/logs`).

---

## 4. Docker & `coturn` Configuration (`infra/`)

[`infra/docker-compose.yml`](file:///d:/My-Projects/PERN%20Stack/aerodrop/infra/docker-compose.yml) and [`infra/docker-compose.dev.yml`](file:///d:/My-Projects/PERN%20Stack/aerodrop/infra/docker-compose.dev.yml) (replacing the legacy `backend/docker-compose*.yml` files) will run:
1. **`main-server`**: Exposes `2000:2000`, receives `STUN_URLS`, `TURN_URLS`, `TURN_SECRET`, `FRONTEND_URL`, `ROOM_IDLE_TTL_MS`.
2. **`coturn`**: Official `coturn/coturn:4.6-alpine` (or `coturn/coturn:latest`), exposes `3478:3478/tcp`, `3478:3478/udp`, and configurable relay port range (e.g., `49152-49200:49152-49200/udp` for local/Docker testing), configured with `--use-auth-secret` and `--static-auth-secret=${TURN_SECRET}` (no hardcoded secrets in compose files; sourced from `.env` / `.env.example`).

---

## 5. Error Handling & Edge Cases

| Scenario | Handling |
| :--- | :--- |
| File `0 bytes` or `> 1 GB` selected | Blocked immediately on Sender (`Upload.tsx`) and double-checked on Receiver (`PeerTransferEngine`) upon `FILE_META`. |
| Receiver opens expired/invalid link or wrong 6-char code | Signaling server returns `ROOM_NOT_FOUND`; Receiver UI shows clear "Session Expired or Not Found" state with link back to `/`. |
| 3rd user opens active room link | Signaling server returns `ROOM_FULL`; active Sender–Receiver transfer is unaffected. |
| Sender closes tab while Receiver is waiting or transferring | WebSocket disconnect fires `peer-left` and `DataChannel.onclose`; Receiver immediately aborts partial write and shows "Sender Disconnected". |
| Receiver declines or cancels mid-transfer | Sends `DECLINE` / `CANCEL` over DataChannel, closes `RTCPeerConnection`, aborts `FileSystemWritableFileStream` (`.abort()`), notifies Sender. |
| Strict NAT / Corporate Firewall blocks direct UDP | ICE automatically evaluates `coturn` TURN relay candidates and completes transfer over TURN (`relay` mode badge shown). |
| Browser lacks `showSaveFilePicker` | Falls back to `Blob` stream assembly with a clear UI advisory for files approaching `1 GB`. |

---

## 6. Verification Plan

1. **Automated Unit Tests (`vitest`):**
   - **Backend:** `RoomService` (creation, 6-char code uniqueness, 2-peer guard, `ROOM_FULL`, idle expiry, disconnect cleanup), `IceConfigService` (STUN/TURN parsing, HMAC credential generation), `SignalingServer` (WebSocket integration test between two `ws` clients).
   - **Frontend:** `protocol.ts` (`1 GB` boundary validation `0`, `1`, `1073741824`, `1073741825`; `sanitizeFileName` XSS/path-traversal cases), `PeerTransferEngine` chunking + backpressure + cancel + size rejection tests using mocked `RTCDataChannel`.
2. **Build & Static Checks:**
   - `npm run build` in `backend/main-server`.
   - `npm run build` and `npm run lint` in `frontend`.
3. **End-to-End Manual / Local Verification:**
   - Verify Sender (`/`) → Receiver (`/receive/:roomId` and 6-char code) file transfer across two browser tabs/windows, verify byte-for-byte SHA-256 match, verify `> 1 GB` file rejection, and verify zero files created on backend disk.
