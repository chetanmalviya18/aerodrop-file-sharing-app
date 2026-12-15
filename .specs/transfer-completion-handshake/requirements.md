# Requirements — Graceful P2P Transfer Completion Handshake

## 1. Problem Statement
When sending a file over WebRTC (`PeerTransferEngine.streamFileChunks`), the sender currently calls `this.cleanupResources()` immediately after queueing the `COMPLETE` control message onto `RTCDataChannel`. Because `RTCDataChannel.send()` is buffered asynchronously by SCTP and disk writes (`FileSystemWritableFileStream.close()` / `Blob` assembly) on the receiver are asynchronous:
1. Closing `dataChannel` and `RTCPeerConnection` immediately discards unsent bytes still sitting in `dataChannel.bufferedAmount` on real networks.
2. Calling `signaling.leaveRoom(roomId)` immediately dispatches `{ type: "peer-left" }` over WebSocket to the receiver before the receiver finishes flushing buffered chunks or closing the output file sink, triggering `"Sender disconnected from the session."` on the receiver side even though the sender tab stayed open.

## 2. Functional Requirements
1. **Control Protocol Acknowledgement (`RECEIVED`):**
   - Extend `DataChannelControlMessage` in `frontend/src/features/transfer/domain/protocol.ts` with a `{ type: "RECEIVED" }` acknowledgement message parsed and validated by `parseDataChannelControlMessage`.
2. **Sender Drain & Delivery Confirmation:**
   - After sending `COMPLETE` in `PeerTransferEngine.streamFileChunks`, the sender SHALL NOT immediately close `dataChannel`, `RTCPeerConnection`, or call `signaling.leaveRoom`.
   - The sender SHALL stay in `"transferring"` state (`"Waiting for receiver to save file..."`) until the receiver confirms receipt via `{ type: "RECEIVED" }` (or a safe completion fallback occurs only after `bufferedAmount === 0` drains and the channel closes gracefully without error).
   - Only after confirmation (or safe drain fallback) SHALL the sender emit `onComplete`, transition to `"completed"`, and release WebRTC/signaling resources.
3. **Receiver Flush Before Cleanup:**
   - In `PeerTransferEngine.finalizeReceiverTransfer`, after verifying exact byte/chunk counts and awaiting `writeSink.close()`, the receiver SHALL send `{ type: "RECEIVED" }` to the sender over `dataChannel`, transition to `"completed"`, invoke `onComplete`, and then gracefully clean up resources.
4. **Resilient Late-Leave Handling:**
   - If the sender receives `{ type: "peer-left" }` while already waiting for completion ACK with `bufferedAmount === 0` (meaning the receiver finished and disconnected quickly), OR if the receiver has already reached `"completed"`, it SHALL NOT treat the session as failed.

## 3. Non-Functional & Verification Requirements
- All existing unit tests in `frontend` and `backend/main-server` MUST continue passing.
- Add new unit tests in `frontend/tests/unit/peerTransferEngine.test.ts` explicitly simulating **asynchronous DataChannel buffer drain + slow receiver disk flush** (`slowWritable` + non-zero `bufferedAmount`) and verifying that the sender waits for `RECEIVED` before disconnecting/leaving the signaling room and both sides finish in `"completed"`.
