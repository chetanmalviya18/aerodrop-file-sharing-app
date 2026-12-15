# Design Specification — Graceful P2P Transfer Completion Handshake

## 1. Architecture & Protocol Changes

### 1.1 Control Protocol (`frontend/src/features/transfer/domain/protocol.ts`)
- Add `{ type: "RECEIVED" }` to `DataChannelControlMessage`:
  ```ts
  export type DataChannelControlMessage =
    | ({ type: "FILE_META" } & FileMetadataPayload)
    | { type: "ACCEPT" }
    | { type: "DECLINE" }
    | { type: "CANCEL"; reason?: string }
    | { type: "COMPLETE"; totalChunks: number; totalBytes: number }
    | { type: "RECEIVED" }
    | { type: "ERROR"; message: string };
  ```
- Handle `case "RECEIVED": return { type: "RECEIVED" };` in `parseDataChannelControlMessage`.

### 1.2 Sender Completion Handshake (`PeerTransferEngine.ts`)
1. Track ACK wait state on `PeerTransferEngine`:
   - `awaitingCompletionAck: boolean` (reset in `resetSessionState`)
   - `completionAckResolve` / `completionAckReject` callbacks (cleared in `cleanupResources`)
   - `completionAckTimeoutMs` option (default `15_000`) + `postAckCleanupTimer` handle cleared on `cleanupResources`/`dispose`.
2. In `streamFileChunks(file)`:
   - After sending all slices + `{ type: "COMPLETE", totalChunks, totalBytes }`:
     - Emit final `100%` progress (`emitProgress(file.size, file.size, totalChunks, totalChunks, true)`).
     - Transition detail message via `this.setStatus("transferring", "Waiting for receiver to save file...")`.
     - Await `this.waitForCompletionAck()`:
       - Resolves when `attachSenderDataChannel` `dc.onmessage` receives `msg.type === "RECEIVED"`.
       - Resolves gracefully if `peer-left` or `dc.onclose` happens while `awaitingCompletionAck === true && dc.bufferedAmount === 0`.
       - Timeout fallback: if `bufferedAmount === 0` after `completionAckTimeoutMs`, resolves gracefully; if `bufferedAmount > 0` (chunks never flushed), rejects with `"Receiver did not acknowledge file delivery."`.
       - Rejects immediately if user cancels (`cancel()`), receiver sends `CANCEL`/`ERROR`, or RTCPeerConnection drops (`failed`/`disconnected`) with unsent data.
     - Only upon resolution:
       - `this.setStatus("completed", "File sent directly to peer.");`
       - `this.callbacks.onComplete?.();`
       - `this.cleanupResources();`

### 1.3 Receiver ACK & Deferred Cleanup (`PeerTransferEngine.ts`)
In `finalizeReceiverTransfer`:
1. Await `this.receiverWriteChain` and `this.writeSink.close()`.
2. Verify `receivedBytes` and `receivedChunks` match `incomingMeta` and `expectedBytes`/`expectedChunks`.
3. Send `{ type: "RECEIVED" }` via `this.sendControl({ type: "RECEIVED" })`.
4. Emit `100%` progress, set `this.setStatus("completed", "File received successfully.")`, and invoke `this.callbacks.onComplete?.()`.
5. Defer `this.cleanupResources()` by `150ms` (`postAckCleanupTimer`) so the outbound WebRTC `RECEIVED` frame finishes transmitting before closing `RTCDataChannel`/`RTCPeerConnection` and signaling `leave-room`. Cancel `postAckCleanupTimer` inside `cleanupResources()` so manual `dispose()` cleans up synchronously with zero leaked timers.

## 2. Verification Plan
- `frontend/tests/unit/protocol.test.ts`: Verify `parseDataChannelControlMessage('{"type":"RECEIVED"}')` parses cleanly.
- `frontend/tests/unit/peerTransferEngine.test.ts`:
  - Existing 6 tests continue passing unchanged.
  - New regression test verifying: while receiver `writeSink.close()` is still pending, sender remains in `"transferring"`, has NOT called `leaveRoom` or `close()`, and transitions to `"completed"` + cleans up immediately once `writeSink.close()` finishes and `RECEIVED` is sent.
