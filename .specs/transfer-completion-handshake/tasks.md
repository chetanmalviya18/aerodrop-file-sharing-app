# Implementation Tasks — Graceful P2P Transfer Completion Handshake

- [x] **[TASK-1.1] Add `RECEIVED` Control Message & Implement Sender/Receiver ACK Handshake**
  - Update `DataChannelControlMessage` and `parseDataChannelControlMessage` in `frontend/src/features/transfer/domain/protocol.ts` to support `{ type: "RECEIVED" }`.
  - Update `PeerTransferEngine` in `frontend/src/features/transfer/infrastructure/PeerTransferEngine.ts` so:
    - Sender waits for `RECEIVED` confirmation (or graceful drain/close after `COMPLETE`) before completing and invoking `cleanupResources()`.
    - Receiver sends `RECEIVED` after `writeSink.close()` succeeds and defers `cleanupResources()` briefly so the confirmation frame transmits reliably.
    - Pending ACK waiters and timers are cleaned up cleanly on `cancel()`, `dispose()`, and `failTransfer()`.
  - Verify `cd frontend && npm run lint && npm run build`.

- [x] **[TASK-1.2] Add Protocol & Async Completion Handshake Regression Tests**
  - Add `RECEIVED` parsing coverage in `frontend/tests/unit/protocol.test.ts`.
  - Add a regression test in `frontend/tests/unit/peerTransferEngine.test.ts` verifying sender stays open (`transferring`, no `leave-room` or `dc.close()`) while receiver disk close is pending, and both complete cleanly once `RECEIVED` arrives.
  - Run `cd frontend && npm test && npm run lint && npm run build`.
