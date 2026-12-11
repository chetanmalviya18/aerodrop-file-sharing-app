# Requirements Specification — Dynamic Receiving Progress & Status Indicator

**Feature:** `receiving-progress-indicator`  
**Stage:** 1 of 3 (`requirements.md` — Pending User Approval)  
**Related Feature:** [`p2p-file-transfer`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/p2p-file-transfer/requirements.md)

---

## 1. Root Cause & Problem Statement

During local testing of AeroDrop P2P transfers, users reported that no clear indicator, dynamic progress bar, or active receiving status was visible while a file was being received.

Code inspection identified four contributing causes:
1. **Transition Delay Hiding `transferring` State:** [`ReceiverPage.tsx`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/pages/ReceiverPage.tsx) and [`SenderPage.tsx`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/pages/SenderPage.tsx) wrap state views in Framer Motion `<AnimatePresence mode="wait">`, which blocks mounting the `transferring` view (`TransferProgress`) until the consent view finishes exiting. Fast transfers (e.g., on localhost) can finish before `TransferProgress` ever mounts.
2. **Missing Initial `0%` Progress Snapshot:** [`PeerTransferEngine.ts`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/features/transfer/infrastructure/PeerTransferEngine.ts) does not emit an initial `0%` snapshot with `totalBytes = fileSize` when entering `transferring`, so `TransferProgress` temporarily displays `0 Bytes / 0 Bytes` until the first 150 ms throttle interval elapses.
3. **Lack of Dynamic Receiving Visuals:** [`TransferProgress.tsx`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/features/transfer/components/TransferProgress.tsx) renders a static solid bar without an active direction/status indicator (`Receiving...` / `Sending...`), pulsing activity dot, chunk counter, or animated bar feedback.
4. **Async Disk-Write Accounting Race:** In `PeerTransferEngine.handleReceiverBinaryChunk`, `receivedBytes` and `receivedChunks` are incremented *after* `await writeSink.write(chunkBuffer)`, which delays progress updates during disk I/O and can race against `COMPLETE` / `finalizeReceiverTransfer`.

---

## 2. Functional Requirements

- **FR-1 (Immediate `transferring` UI Transition):** Clicking **Accept & Download** (and receiving `ACCEPT` on Sender) shall immediately display the `transferring` progress UI without waiting for exit animations to finish.
- **FR-2 (Immediate Initial Progress Snapshot):** Entering `transferring` on both Sender and Receiver shall immediately emit a progress snapshot with `bytesTransferred: 0`, `totalBytes: fileSize`, `chunksTransferred: 0`, `totalChunks`, and `percent: 0`.
- **FR-3 (Dynamic Receiving / Sending Indicator & Animated Bar):** `TransferProgress` shall display:
  - An active pulsing status badge (`Receiving file...` / `Sending file...`).
  - A dynamic animated progress bar (smooth width transition + animated indeterminate/shimmer motion while transferring, plus visual pulse when at `0%` awaiting the first chunk).
  - Live transferred bytes / total bytes, chunk progress (`chunksTransferred / totalChunks` chunks), transfer speed (`MB/s` or `KB/s`), and ETA.
- **FR-4 (Race-Free Progress & Completion Accounting):** `PeerTransferEngine` shall update received byte/chunk counters deterministically and await all pending `writeSink.write` operations cleanly before finalizing `COMPLETE`, ensuring progress updates smoothly even during `FileSystemWritableFileStream` disk writes.

---

## 3. Acceptance Criteria

1. **AC-1:** On Receiver, immediately after confirming the save location, the UI shows the active `"Receiving..."` badge, animated progress bar, `0 Bytes / <totalSize>`, and chunk counter (`0 / <totalChunks>`).
2. **AC-2:** As chunks arrive, the progress bar, percentage, bytes transferred, chunk count, speed, and ETA update dynamically until `100%`.
3. **AC-3:** Even with slow async disk writes (`FileSystemWritableFileStream`), `COMPLETE` waits for all writes to flush and never fails due to counter races.
4. **AC-4:** All existing and new unit tests (`npm test`), `npm run lint`, and `npm run build` pass.
