# Implementation Tasks — 2 GB Cross-Platform Limit & Mobile Reliability

- [x] **[TASK-1.1] Update Backend Limit (`2 GB`), Env Default & ICE Config Tests**
  - Update `MAX_FILE_SIZE_BYTES` to `2 * 1024 * 1024 * 1024` in `backend/main-server/src/domain/constants.ts` and `backend/main-server/.env.example`.
  - Update test description in `backend/main-server/tests/unit/iceConfig.service.test.ts` and run `cd backend/main-server && npm test && npm run build`.

- [x] **[TASK-1.2] Upgrade Frontend Protocol, Bundler, Engine & Mobile Download/WakeLock**
  - Update `frontend/src/features/transfer/domain/protocol.ts` (`MAX_FILE_SIZE_BYTES = 2 GB`, dynamic `formatLimitLabel` error text).
  - Add `fetchIceConfig()` in `frontend/src/shared/config/api.ts`.
  - Pass dynamic `maxFileSizeBytes` cleanly in `bundle.ts`, `ZipBundler.ts`, and `PeerTransferEngine.ts` (`maxFileSizeBytes` option).
  - Update `URL.revokeObjectURL` delay from `1000ms` -> `60000ms` in `FileWriterAdapter.ts`.
  - Create `frontend/src/shared/hooks/useWakeLock.ts`.
  - Verify `cd frontend && npm run lint && npm run build`.

- [x] **[TASK-1.3] Wire Dynamic Limit & Mobile Wake Lock into Hooks and Workstation UI**
  - Update `usePeerSender.ts` and `usePeerReceiver.ts` to sync `maxFileSizeBytes` from `/api/ice-config` (fallback `2 GB`) and pass it to validation/engine.
  - Update `AppShell.tsx`, `FileDropzone.tsx`, `TransferTelemetryCard.tsx`, `SenderPage.tsx`, and `ReceiverPage.tsx` to display the dynamic formatted limit (`2 GB` default) and enable `useWakeLock` during active transfers.
  - Verify `cd frontend && npm run lint && npm run build`.

- [x] **[TASK-2.1] Update Tests & Run Full Cross-Stack Verification**
  - Update `2 GB` (`32768` chunks) + dynamic-limit tests in `frontend/tests/unit/protocol.test.ts`, `bundle.test.ts`, and `peerTransferEngine.test.ts`.
  - Run `npm test`, `npm run lint`, and `npm run build` across `backend/main-server`, `frontend`, and `admin`.
