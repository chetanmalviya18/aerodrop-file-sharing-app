# Implementation Tasks — Fix StrictMode Engine Race & Live Progress Updates

**Feature:** `fix-p2p-strictmode-progress`  
**Stage:** 3 of 3 (`tasks.md` — Pending User Approval)  
**Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/fix-p2p-strictmode-progress/requirements.md)  
**Design:** [`design.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/fix-p2p-strictmode-progress/design.md)

---

- [x] [TASK-1.1] Add StrictMode cancellation guards, `50ms` / `2%` progress updates, and pre-flush `100%` status in `SignalingClient.ts`, `PeerTransferEngine.ts`, and `usePeerReceiver.ts`
  - **Details:** Add `disposed` guard to `SignalingClient.ts`; add `if (this.aborted) return;` after async `await` boundaries in `PeerTransferEngine.ts`, lower default throttle to `50ms` with `>= 2%` step emission, emit `100%` + `"Saving file to disk..."` before `writeSink.close()`, and update `usePeerReceiver.ts` to transition `status` to `"error"` if `acceptDownload` throws.
  - **Verification:** `npx tsc -b` and `npm run lint` pass in `frontend/`.

- [ ] [TASK-1.2] Add regression unit tests (`signalingClient.test.ts`, `peerTransferEngine.test.ts`) and run full verification suite
  - **Details:** Test disposed `SignalingClient.connect()` rejection, React `StrictMode` double-mount `dispose()` during pending `iceServersProvider()`, and `>= 2%` intermediate progress emission; run `npm test`, `npm run lint`, and `npm run build` in `frontend/`.
  - **Verification:** All tests, lint, and production Vite build pass cleanly.
