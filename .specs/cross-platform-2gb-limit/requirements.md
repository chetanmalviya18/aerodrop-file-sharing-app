# Requirements — 2 GB Cross-Platform Limit & Mobile Reliability

## 1. Objective
Increase the P2P transfer limit from **1 GB** to **2 GB (`2,147,483,648` bytes)** and harden memory/download/power behavior so AeroDrop transfers remain reliable and efficient across **both desktop browsers and mobile phones (Android Chrome & iOS Safari)** after deployment.

## 2. Functional Requirements
1. **Default `2 GB` Payload Limit Across Stack:**
   - Update `MAX_FILE_SIZE_BYTES` in `backend/main-server/src/domain/constants.ts`, `backend/main-server/.env.example`, and `frontend/src/features/transfer/domain/protocol.ts` to `2 * 1024 * 1024 * 1024` (`2,147,483,648` bytes).
   - Format size validation messages dynamically (`formatBytes` / exact GB limit) instead of hardcoding `"1 GB"`.
2. **Dynamic Runtime Limit Synchronization (`/api/ice-config`):**
   - Expose `fetchIceConfig()` returning `{ iceServers, maxFileSizeBytes }` from `frontend/src/shared/config/api.ts` (preserving `fetchIceServers()` compatibility).
   - Frontend sender/receiver validation and UI telemetry badges (`AppShell`, `FileDropzone`, `SenderPage`, `TransferTelemetryCard`) SHALL use the backend-configured `maxFileSizeBytes` (defaulting safely to `2 GB` until fetched or offline).
3. **Mobile Browser Download & Screen-Sleep Protection:**
   - Extend `URL.revokeObjectURL` cleanup delay in `FileWriterAdapter.createBlobFallbackSink` from `1,000ms` to `60,000ms` so iOS Safari and Android browsers never lose access to `blob:` URLs before handing large downloads to the OS download manager.
   - Acquire progressive `Screen Wake Lock` (`navigator.wakeLock?.request("screen")`) when active transfers are running (`waiting-for-peer`, `connecting`, `awaiting-acceptance`, `transferring`) and release automatically when complete, cancelled, failed, or unmounted (silently no-op if unsupported/blocked by OS power saver).
   - Retain explicit memory warning banner on mobile/fallback browsers (`!supportsFileSystemAccess()`) when receiving large payloads (`> 512 MB`), noting that desktop Chromium streams direct-to-disk in `O(1)` memory.

## 3. Verification Requirements
- All `backend/main-server` tests (14), `frontend` unit tests (including updated `2 GB` boundary assertions in `protocol.test.ts` and `peerTransferEngine.test.ts`), ESLint, and Vite production builds (`frontend` + `admin`) MUST pass cleanly.
