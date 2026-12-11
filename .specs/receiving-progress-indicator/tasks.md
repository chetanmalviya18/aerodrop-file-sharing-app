# Implementation Tasks — Dynamic Receiving Progress & Status Indicator

**Feature:** `receiving-progress-indicator`  
**Stage:** 3 of 3 (`tasks.md` — Pending User Approval)  
**Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/receiving-progress-indicator/requirements.md)  
**Design:** [`design.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/receiving-progress-indicator/design.md)

---

- [x] [TASK-1.1] Emit immediate `0%` progress snapshots, track chunk counts, and serialize `receiverWriteChain` in `PeerTransferEngine.ts` with unit tests
  - **Details:** Extend `TransferProgressSnapshot` (`chunksTransferred`, `totalChunks`), emit immediate `0%` snapshots in `acceptIncomingFile()` and `streamFileChunks()`, serialize `writeSink.write()` onto `receiverWriteChain` so `COMPLETE` awaits all writes without counter races, and add unit tests in `frontend/tests/unit/peerTransferEngine.test.ts`.
  - **Verification:** `npm test` and `npx tsc -b` pass in `frontend/`.

- [x] [TASK-1.2] Add pulsing receiving/sending status badge, dynamic progress bar, and instant state mount in `TransferProgress.tsx`, `ReceiverPage.tsx`, and `SenderPage.tsx`
  - **Details:** Add `direction`, `totalBytesFallback`, and `totalChunksFallback` props to `TransferProgress.tsx` with pulsing active status pill, animated dynamic bar (even at `0%`), and chunk count display; remove `<AnimatePresence mode="wait">` exit delay in `ReceiverPage.tsx` and `SenderPage.tsx`.
  - **Verification:** `npm test`, `npm run lint`, and `npm run build` pass in `frontend/`.
