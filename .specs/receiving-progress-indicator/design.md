# Technical Design — Dynamic Receiving Progress & Status Indicator

**Feature:** `receiving-progress-indicator`  
**Stage:** 2 of 3 (`design.md` — Pending User Approval)  
**Approved Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/receiving-progress-indicator/requirements.md)

---

## 1. Engine Changes (`PeerTransferEngine.ts`)

### 1.1 Extended Progress Snapshot
Update `TransferProgressSnapshot` in [`PeerTransferEngine.ts`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/features/transfer/infrastructure/PeerTransferEngine.ts):
```ts
export interface TransferProgressSnapshot {
  bytesTransferred: number;
  totalBytes: number;
  chunksTransferred: number;
  totalChunks: number;
  percent: number;
  speedBytesPerSec: number;
  etaSeconds: number | null;
}
```

### 1.2 Immediate `0%` Snapshot Emission
- **Receiver (`acceptIncomingFile`):** Immediately after `this.setStatus("transferring", "Receiving file...")` and `this.sendControl({ type: "ACCEPT" })`, call `this.emitProgress(0, this.incomingMeta.fileSize, 0, this.incomingMeta.totalChunks, true)`.
- **Sender (`streamFileChunks`):** Immediately on entry, call `this.emitProgress(0, file.size, 0, totalChunks, true)`.

### 1.3 Race-Free Async Disk-Write Serialization
Add `private receiverWriteChain: Promise<void> = Promise.resolve();` (reset in `resetSessionState()`):
1. In `handleReceiverBinaryChunk`:
   - Synchronously validate `this.aborted`, `this.status === "transferring"`, `this.writeSink`, and byte-limit (`receivedBytes + byteLength <= fileSize`).
   - Increment `this.receivedBytes += chunkBuffer.byteLength` and `this.receivedChunks += 1` immediately upon receiving the ordered SCTP frame, and call `this.emitProgress(...)` so UI feedback is instantaneous.
   - Chain `this.writeSink.write(chunkBuffer)` onto `this.receiverWriteChain`, catching any disk I/O error to abort and fail the transfer cleanly.
2. In `finalizeReceiverTransfer`:
   - `await this.receiverWriteChain` before calling `await this.writeSink.close()`, ensuring every queued `write()` resolves before closing the file handle and validating `receivedBytes` / `receivedChunks`.

---

## 2. UI & Animation Changes

### 2.1 `TransferProgress.tsx`
- Add props:
  - `direction: "sending" | "receiving"`
  - `totalBytesFallback?: number`
  - `totalChunksFallback?: number`
- Render a pulsing live status header pill (`bg-blue-50 text-blue-700 border-blue-200` with animated `animate-ping` / pulsing dot):
  - `"Receiving file..."` when `direction === "receiving"`
  - `"Sending file..."` when `direction === "sending"`
- Render a dynamic progress bar:
  - Shows a full-width animated pulse/shimmer track (`animate-pulse`) even at `0%` while waiting for the first chunk, and smoothly animates the filled bar (`transition-all duration-150`) with a subtle shimmer overlay while `percent < 100`.
- Display:
  - `{formatBytes(bytesTransferred)} / {formatBytes(totalBytes)}`
  - `{chunksTransferred} / {totalChunks} chunks` (when `totalChunks > 0`)
  - `{formatSpeed(speed)} • ETA {formatEta(eta)}`

### 2.2 `ReceiverPage.tsx` & `SenderPage.tsx`
- Remove `<AnimatePresence mode="wait">` blocking exits around transfer states so `TransferProgress` mounts **immediately** upon switching to `status === "transferring"` without missing fast transfers.
- Pass `direction="receiving"` + `fileMeta` fallbacks on [`ReceiverPage.tsx`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/pages/ReceiverPage.tsx) and `direction="sending"` + `selectedFile` fallbacks on [`SenderPage.tsx`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/pages/SenderPage.tsx).

---

## 3. Verification Plan
1. **Unit Tests (`frontend/tests/unit/peerTransferEngine.test.ts`):**
   - Assert `0%` progress snapshot is emitted immediately upon `acceptIncomingFile` and `streamFileChunks` start.
   - Assert slow async `writable.write` (delayed by `25ms`) completes cleanly without `COMPLETE` race errors.
2. **Static & Build Checks:**
   - Run `npm test`, `npm run lint`, and `npm run build` in `frontend/`.
