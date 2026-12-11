# Requirements Specification — Fix StrictMode Engine Race & Live Progress Updates

**Feature:** `fix-p2p-strictmode-progress`  
**Stage:** 1 of 3 (`requirements.md` — Pending User Approval)  
**Project:** AeroDrop P2P (`d:\My-Projects\PERN Stack\aerodrop`)

---

## 1. Root Cause Analysis

Two concrete runtime issues prevent status and live progress from displaying reliably during local development (`npm run dev`):

1. **React `StrictMode` Double-Mount Async Race (`PeerTransferEngine` & `SignalingClient`):**
   - `frontend/src/main.tsx` wraps `<App />` in `<StrictMode>`, which mounts, unmounts (`dispose()`), and re-mounts `usePeerReceiver` immediately on `/receive/:id`.
   - `PeerTransferEngine.startReceiver()` (and `startSender()`) awaits `iceServersProvider()` *before* connecting the WebSocket. When `dispose()` runs during that `await`, `this.aborted` becomes `true`, **but `startReceiver()` does not abort after `await`**—it still connects a second `WebSocket`, re-binds signaling listeners on the disposed client, and sends a duplicate `join-room`.
   - This leaves one disposed engine holding `FILE_META` / `status` while `engineRef.current` points to the second engine (or causes `ROOM_FULL`), breaking `acceptDownload()` and hiding `transferring` status/progress.

2. **Coarse `150ms` Progress Throttle & Disk-Flush Delay:**
   - `PeerTransferEngine.emitProgress` throttles at `150ms` without percentage-delta emission, so local transfers under `150ms` stay frozen at `0%` until `COMPLETE`.
   - In `finalizeReceiverTransfer`, `100%` progress is not emitted until *after* `await receiverWriteChain` and `await writeSink.close()`, leaving the progress bar stuck at a stale `%` (often `0%`) while flushing to disk.
   - In `usePeerReceiver.acceptDownload()`, errors thrown during `acceptIncomingFile()` set `errorMessage` without transitioning `status` to `"error"`.

---

## 2. Functional Requirements

- **FR-1 (Cancellation-Safe Async Startup):**
  - `SignalingClient.dispose()` shall permanently mark the client as disposed so subsequent `connect()` calls reject immediately and late `onopen` events close the socket cleanly.
  - `PeerTransferEngine.startSender()` and `startReceiver()` shall check `if (this.aborted)` after every `await` (`iceServersProvider`, `signaling.connect`, SDP/ICE operations) and exit cleanly without connecting, binding listeners, or emitting `error` callbacks.
- **FR-2 (Responsive Progress Updates):**
  - `PeerTransferEngine.emitProgress()` shall default `progressIntervalMs` to `50ms` AND emit whenever `percent` advances by `>= 2%`, ensuring smooth intermediate progress even on fast local transfers.
  - `finalizeReceiverTransfer()` shall immediately emit `100%` and status `"Saving file to disk..."` upon receiving `COMPLETE`, before awaiting `receiverWriteChain` and `writeSink.close()`.
- **FR-3 (Consistent Error Transition in `usePeerReceiver`):**
  - If `acceptIncomingFile` fails in `usePeerReceiver.acceptDownload()`, `status` shall transition cleanly to `"error"` alongside `errorMessage`.
- **FR-4 (Automated Regression Coverage):**
  - Add unit tests verifying that calling `dispose()` while `iceServersProvider()` is still pending prevents `SignalingClient.connect()` and `joinRoom()` from executing (StrictMode simulation), and verify intermediate percentage progress updates emit smoothly.

---

## 3. Acceptance Criteria

1. **AC-1:** Under React `<StrictMode>` on `/receive/:id`, only the active mounted `PeerTransferEngine` connects to `/ws` and joins the room; `acceptDownload()` always acts on the live `DataChannel`.
2. **AC-2:** During transfers (including fast local transfers), Receiver and Sender display intermediate percentages (`0%` → intermediate `%` → `100%` `"Saving file to disk..."` → `"Completed"`).
3. **AC-3:** All unit tests (`npm test`), `npm run lint`, and `npm run build` pass.
