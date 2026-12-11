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

- [x] [TASK-1.2] Implement P2P domain constants, room/signaling types, and validated environment configuration (`env.ts` & `.env.example`)
  - **Details:** Create `src/domain/constants.ts` (`MAX_FILE_SIZE_BYTES = 1_073_741_824`, `MAX_PEERS_PER_ROOM = 2`, `MAX_SIGNALING_PAYLOAD_BYTES = 65_536`), `src/domain/room.types.ts`, `src/domain/signaling.types.ts`, and update `src/config/env.ts` + `backend/main-server/.env.example` for `PORT`, `FRONTEND_URL`, `STUN_URLS`, `TURN_URLS`, `TURN_SECRET`, `TURN_TTL_SECONDS`, and `ROOM_IDLE_TTL_MS`.
  - **Verification:** `npx tsc --noEmit` passes in `backend/main-server`.

- [x] [TASK-1.3] Implement `RoomService` (`src/application/services/room.service.ts` + `IRoomRegistry` port) with unit tests in `tests/unit/room.service.test.ts`
  - **Details:** Create `src/services/room.service.ts` supporting `createRoom`, collision-free 6-char pairing code generation, `joinRoom` by `roomId` or `code` with `ROOM_FULL` / `ROOM_NOT_FOUND` guards, `leaveRoom` / disconnect cleanup, idle TTL sweep, and anonymized `getStats()` DTOs. Add unit tests in `src/services/__tests__/room.service.test.ts`.
  - **Verification:** `npm test` passes all `RoomService` tests.

- [x] [TASK-1.4] Implement `IceConfigService` (`src/application/services/iceConfig.service.ts`) with ephemeral `coturn` HMAC credentials and unit tests in `tests/unit/iceConfig.service.test.ts`
  - **Details:** Create `src/services/iceConfig.service.ts` to parse `STUN_URLS` / `TURN_URLS`, generate time-limited HMAC-SHA1 `coturn` credentials when `TURN_SECRET` is configured (or fallback to static env credentials), and return `{ iceServers, maxFileSizeBytes }`. Add unit tests in `src/services/__tests__/iceConfig.service.test.ts`.
  - **Verification:** `npm test` passes all `IceConfigService` tests.

- [x] [TASK-1.5] Implement `SignalingServer` (`/ws`), HTTP API controllers/routes, and WebSocket integration tests
  - **Details:** Create `src/infrastructure/ws/signaling.server.ts` (WebSocketServer attached to `http.Server` on `/ws`, 64 KB frame limit, heartbeat ping/pong, SDP/ICE routing), `src/presentation/controllers/system.controller.ts`, `src/presentation/routes/system.routes.ts` (`/api/health`, `/api/ice-config`, `/api/rooms/stats`), update `src/app.ts` (CORS configured with `FRONTEND_URL`), `src/presentation/routes/index.ts`, and `src/index.ts`. Add integration tests in `tests/integration/signaling.server.test.ts`.
  - **Verification:** `npm test` and `npm run build` pass in `backend/main-server`.

---

## Phase 2: Container & NAT Traversal Infrastructure (`infra/` & `coturn`)

- [x] [TASK-2.1] Move/update Docker Compose stacks under `infra/`, update `Dockerfile`, and update Postman collection for P2P signaling + self-hosted `coturn`
  - **Details:** Replace legacy `backend/docker-compose*.yml` with `infra/docker-compose.yml` and `infra/docker-compose.dev.yml` running `main-server` + `coturn` (`--use-auth-secret`, `--static-auth-secret=${TURN_SECRET}`, ports `3478` TCP/UDP + relay range); update `backend/main-server/Dockerfile`, add `infra/.env.example`, and update `backend/aerodrop_postman_collection.json` for `/api/health`, `/api/ice-config`, `/api/rooms/stats`, and `/api/logs`.
  - **Verification:** Validate compose syntax (`docker compose config` if Docker is available) and verify zero hardcoded secrets.

---

## Phase 3: Frontend P2P Core Engine (`frontend/src/features/transfer/`)

- [x] [TASK-3.1] Implement `src/features/transfer/domain/protocol.ts` (`1 GB` limit, `64 KB` framing, `sanitizeFileName`) and Vitest setup (`frontend/tests/unit/`)
  - **Details:** Add `vitest` (and `jsdom` if needed) to `frontend/package.json`; create `frontend/src/features/transfer/domain/protocol.ts` defining `MAX_FILE_SIZE_BYTES` (`1,073,741,824`), `CHUNK_SIZE` (`65,536`), DataChannel control message types (`FILE_META`, `ACCEPT`, `DECLINE`, `CANCEL`, `COMPLETE`, `ERROR`), `validateFileSize()`, and `sanitizeFileName()`. Add unit tests in `frontend/tests/unit/protocol.test.ts`.
  - **Verification:** `npm test` passes all boundary and sanitization tests.

- [x] [TASK-3.2] Implement `src/features/transfer/infrastructure/SignalingClient.ts` with unit tests
  - **Details:** Create typed WebSocket signaling client deriving `ws://` / `wss://` URL from `VITE_WS_URL` / `VITE_API_BASE_URL`, supporting `createRoom`, `joinRoom`, `sendOffer`, `sendAnswer`, `sendIceCandidate`, `leaveRoom`, and typed listener cleanup. Add unit tests in `frontend/tests/unit/signalingClient.test.ts`.
  - **Verification:** `npm test` passes all `SignalingClient` tests.

- [x] [TASK-3.3] Implement `src/features/transfer/infrastructure/PeerTransferEngine.ts` & `FileWriterAdapter.ts` with unit tests
  - **Details:** Create `PeerTransferEngine.ts` and `FileWriterAdapter.ts` encapsulating `RTCPeerConnection`, Sender `File.slice()` streaming with `bufferedAmountLowThreshold` (`1 MB` high / `256 KB` low), Receiver `showSaveFilePicker` serial write queue + `Blob` fallback, `pc.getStats()` Direct vs. TURN Relay detection, throttled progress/speed/ETA callbacks, and `cancel()`/`decline()` cleanup. Add mocked `RTCDataChannel` tests in `frontend/tests/unit/peerTransferEngine.test.ts`.
  - **Verification:** `npm test` passes all `PeerTransferEngine` tests.

---

## Phase 4: Frontend Feature-Sliced UI (`frontend/src/pages/`, `features/`, `shared/`)

- [x] [TASK-4.1] Implement `SenderPage.tsx` (`/`), `usePeerSender`, and transfer UI components (`Dropzone`, `PairingCard`, `TransferProgress`, `ConnectionBadge`)
  - **Details:** Build `src/shared/` (`config/api.ts`, `utils/formatBytes.ts`, `components/BrandHeader.tsx`), `src/features/transfer/hooks/usePeerSender.ts`, transfer UI subcomponents, and `src/pages/SenderPage.tsx` enforcing `1 GB` max file validation, "Send File" vs. "Receive with Code" tabs on `/`, shareable `/receive/:roomId` link + 6-character pairing code, live peer/transfer progress, speed/ETA, and cancel support (removing legacy `Upload.tsx`).
  - **Verification:** `npx tsc -b` and `npm run lint` pass in `frontend`.

- [x] [TASK-4.2] Implement `ReceiverPage.tsx` (`/receive/:id` & `/file/:id`), `usePeerReceiver`, and update `src/app/App.tsx` routing
  - **Details:** Build `src/features/transfer/hooks/usePeerReceiver.ts`, `src/pages/ReceiverPage.tsx`, and `src/app/App.tsx` (updating `main.tsx`) to join room via `:id`, validate incoming `FILE_META` (`<= 1 GB`), display sanitized filename/size and connection mode badge, provide **Accept & Download** (triggering `showSaveFilePicker` inside the click gesture), **Decline**, and **Cancel** actions, and handle `ROOM_NOT_FOUND`, `ROOM_FULL`, and `Sender Disconnected` states cleanly (removing legacy `FileDownload.tsx`).
  - **Verification:** `npx tsc -b` and `npm run lint` pass in `frontend`.

- [x] [TASK-4.3] Implement `AdminPage.tsx` (`/admin-1822`) and `src/features/admin/` observability components + `.env.example`
  - **Details:** Build `src/features/admin/` (`useRoomStats.ts`, `useLiveLogs.ts`, `DashboardStats.tsx`, `SignalingStatus.tsx`, `ActiveRoomsList.tsx`, `LiveLogs.tsx`) and `src/pages/AdminPage.tsx` displaying `/api/rooms/stats`, Signaling Server & ICE/TURN status, anonymized active rooms, and live signaling logs; clean up legacy `src/components/*` and add `frontend/.env.example`.
  - **Verification:** `npm run build` and `npm run lint` pass cleanly in `frontend`.

---

## Phase 5: Documentation & Full Verification

- [ ] [TASK-5.1] Update `backend/README.md` and `frontend/README.md` for P2P architecture and run full verification suite
  - **Details:** Update both READMEs to document Pure P2P WebRTC architecture, 1 GB limit, `coturn` NAT traversal setup, and new signaling/HTTP endpoints; run full `npm test` and `npm run build` in `backend/main-server` and `npm test`, `npm run lint`, and `npm run build` in `frontend`.
  - **Verification:** All backend and frontend tests, lint, and production builds pass with zero errors.
