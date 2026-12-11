# Implementation Tasks — AeroDrop P2P Direct File Transfer

**Feature:** `p2p-file-transfer`  
**Stage:** 3 of 3 (`tasks.md` — Pending User Approval)  
**Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/p2p-file-transfer/requirements.md)  
**Design:** [`design.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/p2p-file-transfer/design.md)

> **Execution Rule:** Execute exactly one `[TASK-X.Y]` per turn upon user command (`task 1.1`, `next`, `[Proceed]`), verify with tests/build, mark `[x]`, and stop.

---

## Phase 1: Backend Legacy Cleanup & Signaling Foundation (`backend/main-server`)

- [x] [TASK-1.1] Decommission legacy storage runtime (`backend/storage-node/`, `backend/data/`, Prisma/Busboy/Multer/cleanup-worker code) and update `backend/main-server/package.json` with `ws`, `@types/ws`, and `vitest`
  - **Details:** Remove `backend/storage-node/` and `backend/data/` legacy artifacts; clean out Prisma, Busboy, Multer, Axios, `form-data`, and `node-cron` code/dependencies from `backend/main-server`; add `ws`, `@types/ws`, and `vitest` (+ `"test": "vitest run"` script).
  - **Verification:** `npm install` succeeds cleanly in `backend/main-server`.

- [ ] [TASK-1.2] Implement P2P domain constants, room/signaling types, and validated environment configuration (`env.ts` & `.env.example`)
  - **Details:** Create `src/domain/constants.ts` (`MAX_FILE_SIZE_BYTES = 1_073_741_824`, `MAX_PEERS_PER_ROOM = 2`, `MAX_SIGNALING_PAYLOAD_BYTES = 65_536`), `src/domain/room.types.ts`, `src/domain/signaling.types.ts`, and update `src/config/env.ts` + `backend/main-server/.env.example` for `PORT`, `FRONTEND_URL`, `STUN_URLS`, `TURN_URLS`, `TURN_SECRET`, `TURN_TTL_SECONDS`, and `ROOM_IDLE_TTL_MS`.
  - **Verification:** `npx tsc --noEmit` passes in `backend/main-server`.

- [ ] [TASK-1.3] Implement `RoomService` with unit tests
  - **Details:** Create `src/services/room.service.ts` supporting `createRoom`, collision-free 6-char pairing code generation, `joinRoom` by `roomId` or `code` with `ROOM_FULL` / `ROOM_NOT_FOUND` guards, `leaveRoom` / disconnect cleanup, idle TTL sweep, and anonymized `getStats()` DTOs. Add unit tests in `src/services/__tests__/room.service.test.ts`.
  - **Verification:** `npm test` passes all `RoomService` tests.

- [ ] [TASK-1.4] Implement `IceConfigService` with ephemeral `coturn` HMAC credentials and unit tests
  - **Details:** Create `src/services/iceConfig.service.ts` to parse `STUN_URLS` / `TURN_URLS`, generate time-limited HMAC-SHA1 `coturn` credentials when `TURN_SECRET` is configured (or fallback to static env credentials), and return `{ iceServers, maxFileSizeBytes }`. Add unit tests in `src/services/__tests__/iceConfig.service.test.ts`.
  - **Verification:** `npm test` passes all `IceConfigService` tests.

- [ ] [TASK-1.5] Implement `SignalingServer` (`/ws`), HTTP API controllers/routes, and WebSocket integration tests
  - **Details:** Create `src/ws/signaling.server.ts` (WebSocketServer attached to `http.Server` on `/ws`, 64 KB frame limit, heartbeat ping/pong, SDP/ICE routing), `src/controllers/system.controller.ts`, `src/routes/system.routes.ts` (`/api/health`, `/api/ice-config`, `/api/rooms/stats`), update `src/app.ts` (CORS configured with `FRONTEND_URL`), `src/routes/index.ts`, and `src/index.ts`. Add integration tests in `src/ws/__tests__/signaling.server.test.ts`.
  - **Verification:** `npm test` and `npm run build` pass in `backend/main-server`.

---

## Phase 2: Container & NAT Traversal Infrastructure (`coturn` & Docker)

- [ ] [TASK-2.1] Update Docker Compose stacks, `Dockerfile`, and Postman collection for P2P signaling + self-hosted `coturn`
  - **Details:** Update `backend/docker-compose.yml`, `backend/docker-compose.dev.yml`, and `backend/main-server/Dockerfile` to remove `postgres` and `storage1..3`, run `main-server` + `coturn` (`--use-auth-secret`, `--static-auth-secret=${TURN_SECRET}`, ports `3478` TCP/UDP + relay range), add `backend/.env.example`, and update `backend/aerodrop_postman_collection.json` for `/api/health`, `/api/ice-config`, `/api/rooms/stats`, and `/api/logs`.
  - **Verification:** Validate compose syntax (`docker compose config` if Docker is available) and verify zero hardcoded secrets.

---

## Phase 3: Frontend P2P Core Engine (`frontend/src/p2p/`)

- [ ] [TASK-3.1] Implement `src/p2p/protocol.ts` (`1 GB` limit, `64 KB` framing, `sanitizeFileName`) and Vitest setup
  - **Details:** Add `vitest` (and `jsdom` if needed) to `frontend/package.json`; create `frontend/src/p2p/protocol.ts` defining `MAX_FILE_SIZE_BYTES` (`1,073,741,824`), `CHUNK_SIZE` (`65,536`), DataChannel control message types (`FILE_META`, `ACCEPT`, `DECLINE`, `CANCEL`, `COMPLETE`, `ERROR`), `validateFileSize()`, and `sanitizeFileName()`. Add unit tests in `frontend/src/p2p/__tests__/protocol.test.ts`.
  - **Verification:** `npm test` passes all boundary and sanitization tests.

- [ ] [TASK-3.2] Implement `src/p2p/SignalingClient.ts` with unit tests
  - **Details:** Create typed WebSocket signaling client deriving `ws://` / `wss://` URL from `VITE_WS_URL` / `VITE_API_BASE_URL`, supporting `createRoom`, `joinRoom`, `sendOffer`, `sendAnswer`, `sendIceCandidate`, `leaveRoom`, and typed listener cleanup. Add unit tests in `frontend/src/p2p/__tests__/SignalingClient.test.ts`.
  - **Verification:** `npm test` passes all `SignalingClient` tests.

- [ ] [TASK-3.3] Implement `src/p2p/PeerTransferEngine.ts` (WebRTC DataChannel streaming, backpressure, disk writer, stats) with unit tests
  - **Details:** Create `frontend/src/p2p/PeerTransferEngine.ts` encapsulating `RTCPeerConnection`, Sender `File.slice()` streaming with `bufferedAmountLowThreshold` (`1 MB` high / `256 KB` low), Receiver `showSaveFilePicker` serial write queue + `Blob` fallback, `pc.getStats()` Direct vs. TURN Relay detection, throttled progress/speed/ETA callbacks, and `cancel()`/`decline()` cleanup. Add mocked `RTCDataChannel` tests in `frontend/src/p2p/__tests__/PeerTransferEngine.test.ts`.
  - **Verification:** `npm test` passes all `PeerTransferEngine` tests.

---

## Phase 4: Frontend UI & Observability Pages (`frontend/src/`)

- [ ] [TASK-4.1] Refactor `Upload.tsx` into P2P Sender & Code-Entry home page (`/`)
  - **Details:** Update `frontend/src/components/Upload.tsx` to enforce `1 GB` max file validation, support "Send File" vs. "Receive with Code" tab on `/`, display shareable `/receive/:roomId` link + 6-character pairing code, live peer status (`Waiting` / `Connecting` / `Connected (Direct P2P / Relayed)` / `Transferring` / `Completed`), speed/ETA, and Cancel action while preserving AeroDrop's Framer Motion aesthetic.
  - **Verification:** `npx tsc -b` and `npm run lint` pass in `frontend`.

- [ ] [TASK-4.2] Refactor `FileDownload.tsx` and `App.tsx` (`/receive/:id` and `/file/:id` alias) into P2P Receiver consent & streaming page
  - **Details:** Update `frontend/src/components/FileDownload.tsx` and `frontend/src/App.tsx` to join room via `:id`, validate incoming `FILE_META` (`<= 1 GB`), display sanitized filename/size and connection mode badge, provide **Accept & Download** (triggering `showSaveFilePicker` inside the click gesture), **Decline**, and **Cancel** actions, and handle `ROOM_NOT_FOUND`, `ROOM_FULL`, and `Sender Disconnected` states cleanly.
  - **Verification:** `npx tsc -b` and `npm run lint` pass in `frontend`.

- [ ] [TASK-4.3] Update `/admin-1822` observability components (`DashboardStats.tsx`, `NodeStatus.tsx`, `FileList.tsx`, `LiveLogs.tsx`) and `.env.example`
  - **Details:** Refactor `DashboardStats.tsx` to fetch `/api/rooms/stats` (Active Rooms, Waiting Rooms, Paired Transfers, Connected Peers), refactor `NodeStatus.tsx` to display Signaling Server & ICE/TURN status (`/api/health`, `/api/ice-config`), refactor `FileList.tsx` to show anonymized active signaling rooms, re-enable `LiveLogs.tsx` in `App.tsx`, and update `frontend/src/config/api.ts` + `frontend/.env.example`.
  - **Verification:** `npm run build` and `npm run lint` pass cleanly in `frontend`.

---

## Phase 5: Documentation & Full Verification

- [ ] [TASK-5.1] Update `backend/README.md` and `frontend/README.md` for P2P architecture and run full verification suite
  - **Details:** Update both READMEs to document Pure P2P WebRTC architecture, 1 GB limit, `coturn` NAT traversal setup, and new signaling/HTTP endpoints; run full `npm test` and `npm run build` in `backend/main-server` and `npm test`, `npm run lint`, and `npm run build` in `frontend`.
  - **Verification:** All backend and frontend tests, lint, and production builds pass with zero errors.
