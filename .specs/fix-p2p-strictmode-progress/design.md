# Technical Design — Fix StrictMode Engine Race & Live Progress Updates

**Feature:** `fix-p2p-strictmode-progress`  
**Stage:** 2 of 3 (`design.md` — Pending User Approval)  
**Approved Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/fix-p2p-strictmode-progress/requirements.md)

---

## 1. Disposal & Async Cancellation Guards

### 1.1 `SignalingClient.ts`
- Add `private disposed = false;`.
- `dispose()` sets `this.disposed = true;`, disconnects the socket, and clears listeners.
- `connect()` rejects immediately if `this.disposed === true`, and if `dispose()` occurs while the socket is still connecting (`onopen`), closes the newly opened socket immediately and rejects without emitting `"open"`.

### 1.2 `PeerTransferEngine.ts`
- In `startSender()` and `startReceiver()`:
  - Check `if (this.aborted) return;` immediately after `await this.iceServersProvider()` and `await this.signaling.connect()`.
  - Guard `catch (err)` with `if (this.aborted) return;` so disposed engines (e.g., from React `<StrictMode>` double-mount) never open sockets, join rooms, or fire stale `error` callbacks.
- Guard async WebRTC steps (`initiateSenderOffer`, `handleIncomingOffer`, `handleRemoteAnswer`) with `if (this.aborted) return;` after `await` boundaries.

---

## 2. Smooth Progress & Disk-Flush Visibility

### 2.1 `PeerTransferEngine.ts`
- Change default `progressIntervalMs` from `150` to `50` ms.
- Add `private lastEmittedPercent = -1;` (reset in `resetSessionState()`, `acceptIncomingFile()`, `streamFileChunks()`).
- In `emitProgress(...)`:
  - Compute `percent` first; emit whenever `force === true`, OR `currentMs - lastProgressEmitMs >= progressIntervalMs`, OR `percent - lastEmittedPercent >= 2`.
- In `finalizeReceiverTransfer(...)`:
  - Before awaiting `this.receiverWriteChain` and `this.writeSink.close()`, immediately emit `100%` progress and `this.setStatus("transferring", "Saving file to disk...")` so the UI never freezes at `0%` during disk flush.

### 2.2 `usePeerReceiver.ts`
- In `acceptDownload()`'s `catch`, set `setStatus("error")` and `setStatusDetail("Unable to initialize file download.")` alongside `setErrorMessage(...)`.

---

## 3. Verification Plan
- Add unit tests in `signalingClient.test.ts` (disposed `connect()` rejection) and `peerTransferEngine.test.ts` (`StrictMode` async `dispose()` during `iceServersProvider()` + `>= 2%` intermediate progress emission).
- Run `npm test`, `npm run lint`, and `npm run build` in `frontend/`.
