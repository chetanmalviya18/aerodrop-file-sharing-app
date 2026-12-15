# Design Specification — 2 GB Cross-Platform Limit & Mobile Reliability

## 1. Default Limit & Dynamic Synchronization

### 1.1 Backend Constants & Config
- **`backend/main-server/src/domain/constants.ts`:** Update `MAX_FILE_SIZE_BYTES` to `2 * 1024 * 1024 * 1024` (`2,147,483,648` bytes).
- **`backend/main-server/.env.example`:** Update default `MAX_FILE_SIZE_BYTES=2147483648` (`2 GB`).
- `IceConfigService.getIceConfig()` already returns `{ iceServers, maxFileSizeBytes }` from `env.MAX_FILE_SIZE_BYTES`.

### 1.2 Protocol & Dynamic Validation Messages (`frontend/src/features/transfer/domain/protocol.ts`)
- Update `MAX_FILE_SIZE_BYTES` to `2 * 1024 * 1024 * 1024`.
- Update `validateFileSize(sizeBytes, maxBytes = MAX_FILE_SIZE_BYTES)` so its exceeded message formats `maxBytes` cleanly (e.g., `2 GB`, `1.5 GB`, `512 MB`) rather than hardcoding `"1 GB"`:
  ```ts
  export function formatLimitLabel(bytes: number): string
  ```
- Pass optional `maxFileSizeBytes` through:
  - `buildSelectionFromFiles(files, fromFolderInput, maxFileSizeBytes)` and `buildSelectionFromEntries(entries, { ..., maxFileSizeBytes })` in `bundle.ts`
  - `packageBundleToZipFile(..., { ..., maxFileSizeBytes })` in `ZipBundler.ts`
  - `PeerTransferEngine` constructor option `maxFileSizeBytes?: number` (defaults to `MAX_FILE_SIZE_BYTES` and updates dynamically if `iceConfigProvider` supplies `maxFileSizeBytes`, or stays backward-compatible with existing `iceServersProvider`)!

### 1.3 Frontend API Client (`frontend/src/shared/config/api.ts`)
- Add `fetchIceConfig(): Promise<IceConfigResponse>` returning `{ iceServers, maxFileSizeBytes }`.
- Keep `fetchIceServers()` calling `fetchIceConfig()` and returning `iceServers` for full backward compatibility.

---

## 2. Mobile Browser Hardening

### 2.1 Safe Mobile Blob Download Handoff (`FileWriterAdapter.ts`)
- In `createBlobFallbackSink`'s `defaultSave`, increase `URL.revokeObjectURL(objectUrl)` timeout from `1000` ms to `60_000` ms so mobile Safari (iOS) and Android browsers have ample time to open the OS download sheet for large blobs before the URL is revoked.

### 2.2 Screen Wake Lock During Active Transfers (`frontend/src/shared/hooks/useWakeLock.ts`)
- Create a small, clean React hook `useWakeLock(active: boolean)`:
  - Requests `navigator.wakeLock.request("screen")` when `active === true` and `"wakeLock" in navigator`.
  - Releases cleanly when `active` becomes `false` or on unmount.
  - Listens for `document` `visibilitychange` while `active === true` to re-acquire wake lock when switching back to the browser tab.
  - All calls wrapped in safe `try/catch` so desktop/unsupported browsers or OS low-power restrictions never throw errors.
- Activated cleanly inside `SenderPage.tsx` (`status !== "idle" && status !== "completed" && status !== "error" && status !== "cancelled" && status !== "declined" || isPackaging`) and `ReceiverPage.tsx` (`status === "connecting" || status === "awaiting-acceptance" || status === "transferring"`).

---

## 3. UI Runtime Limit Integration
- `usePeerSender` & `usePeerReceiver` fetch `/api/ice-config` on initialization (with graceful fallback to `MAX_FILE_SIZE_BYTES = 2 GB` when offline/mocked) and expose `maxFileSizeBytes`.
- `AppShell.tsx` (accepts optional `maxFileSizeBytes`), `FileDropzone.tsx`, `TransferTelemetryCard.tsx`, and `SenderPage.tsx` render formatted limits dynamically (`2 GB` by default).

---

## 4. Verification Scope
- Update unit tests for `2 GB` (`32,768` slices of 64 KB) + test dynamic `maxFileSizeBytes` rejection (`custom 10 MB cap`) + verify `FileWriterAdapter` cleanup and `PeerTransferEngine` with `backend` + `frontend` + `admin` builds/lint.
