# Technical Design — Folder & Multi-File Sharing (Up to 1 GB)

**Feature:** `folder-and-multi-file-sharing`  
**Stage:** 2 of 3 (`design.md` — Pending User Approval)  
**Approved Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/folder-and-multi-file-sharing/requirements.md)

---

## 1. Architecture & Packaging Strategy

Single files stream directly through [`PeerTransferEngine`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/features/transfer/infrastructure/PeerTransferEngine.ts) with zero packaging overhead. Multi-file selections and folders are normalized in-browser, validated against `MAX_FILE_SIZE_BYTES` (`1 GB`), and packaged client-side into a `.zip` `File` using **`fflate`** before starting the WebRTC transfer.

```mermaid
flowchart TD
    Input["User Selects / Drops Files or Folder"]
    Traverse["collectEntriesFromDataTransfer / FileList"]
    Check{"Single standalone file?"}
    Validate["Validate 1 byte <= totalSize <= 1 GB"]
    Direct["Send File directly (no ZIP)"]
    Bundle["packageBundleToZipFile (fflate streaming Zip)"]
    Engine["PeerTransferEngine.startSender(file)"]

    Input --> Traverse --> Validate --> Check
    Check -- "Yes" --> Direct --> Engine
    Check -- "No (Folder or 2+ files)" --> Bundle --> Engine
```

---

## 2. Domain Module (`frontend/src/features/transfer/domain/bundle.ts`)

### 2.1 Types
```ts
export interface BundleEntry {
  file: File;
  relativePath: string;
}

export type SelectedTransferPayload =
  | {
      kind: "single";
      file: File;
      displayName: string;
      totalSize: number;
      fileCount: 1;
    }
  | {
      kind: "bundle";
      entries: BundleEntry[];
      archiveName: string;
      totalSize: number;
      fileCount: number;
    };
```

### 2.2 Path Sanitization & Selection Helpers
- **`sanitizeArchiveEntryPath(rawPath: string): string`:**
  - Converts `\` to `/`, strips control chars, removes empty segments, `.`, and `..`, sanitizes unsafe OS characters (`<>:"|?*`) per segment, and returns normalized POSIX relative paths (e.g., `Photos/2026/img.jpg`).
- **`buildSelectionFromFiles(files: File[], fromFolderInput: boolean)`:**
  - Rejects empty lists or `totalSize === 0` (`"Folder or selection contains no data (0 bytes)."`).
  - Validates `validateFileSize(totalSize, MAX_FILE_SIZE_BYTES)` (`<= 1 GB`).
  - If `!fromFolderInput && files.length === 1`: returns `{ kind: "single", ... }`.
  - Otherwise: maps `webkitRelativePath || file.name` through `sanitizeArchiveEntryPath`, ensures unique entry paths if duplicate names occur in multi-file selection, derives `archiveName` (`<topFolder>.zip` if all paths share one root folder, else `aerodrop-bundle.zip`), and returns `{ kind: "bundle", ... }`.
- **`collectEntriesFromDataTransfer(dataTransfer: DataTransfer)`:**
  - Recursively walks `DataTransferItem.webkitGetAsEntry()` for dropped folders (`FileSystemDirectoryReader.readEntries()` looped until an empty batch is returned, handling Chromium's 100-entry batch cap).
  - Falls back to `Array.from(dataTransfer.files)` when `webkitGetAsEntry` is unavailable.

---

## 3. In-Browser Streaming ZIP Packager (`frontend/src/features/transfer/infrastructure/ZipBundler.ts`)

- **Library:** `fflate` (`Zip`, `ZipPassThrough`, `ZipDeflate`).
- **Smart Per-File Compression (`isAlreadyCompressed(path)`):**
  - Media, archives, and pre-compressed formats (`.zip`, `.gz`, `.7z`, `.rar`, `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.mp3`, `.aac`, `.ogg`, `.flac`, `.mp4`, `.mov`, `.mkv`, `.avi`, `.webm`, `.pdf`, `.woff2`) use **`ZipPassThrough`** (store mode, `level 0`) for maximum throughput and minimal CPU load.
  - Text/code/uncompressed assets use **`ZipDeflate({ level: 1 })`** for fast lightweight compression.
- **Chunked Non-Blocking Reads (`256 KB` slices):**
  - Reads each file sequentially via `file.slice(offset, offset + 262_144).arrayBuffer()` and pushes `new Uint8Array(buf)` into the `fflate` stream (`entryStream.push(chunk, isLast)`), checking `signal?.aborted` on every slice so cancellation stops immediately.
  - Emits `(percent, currentFile)` progress updates via `onProgress`.
  - Collects output `Uint8Array` segments into `new File(outputParts, sanitizeFileName(archiveName), { type: "application/zip" })` and validates `validateFileSize(zipFile.size)`.

---

## 4. Sender Hook & UI Updates

- **[`usePeerSender.ts`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/features/transfer/hooks/usePeerSender.ts):**
  - Replaces `selectedFile` state with `selection: SelectedTransferPayload | null` (plus `selectFiles(files, fromFolder)`, `selectEntries(entries, archiveNameHint)`).
  - Adds `isPackaging`, `packagingProgress: { percent: number; currentFile: string } | null`, and `packagingAbortRef` (`AbortController`) so **Cancel** aborts packaging immediately.
  - `startSharing()`: if `selection.kind === "bundle"`, runs `packageBundleToZipFile(...)`, checks `validateFileSize(zipFile.size)`, and passes the resulting `File` to `engine.startSender(zipFile)`.
- **[`FileDropzone.tsx`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/features/transfer/components/FileDropzone.tsx):**
  - Adds `multiple` on the main file `<input>` + a **"Select Folder"** button triggering a hidden `<input type="file" />` configured with `webkitdirectory` via `ref` (strictly typed without `any`).
  - Handles recursive folder drops via `collectEntriesFromDataTransfer`.
  - Displays either the single-file card or a bundle summary card (`archiveName`, `fileCount files`, `formatBytes(totalSize)`, `"Packaged as .zip in browser"`).
- **[`SenderPage.tsx`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/pages/SenderPage.tsx):**
  - Displays a clean `"Packaging folder... X%"` progress view with current filename and a Cancel button while `isPackaging` is true, then transitions to `PairingCard` and `TransferProgress`.

---

## 5. Verification Plan
1. **Unit Tests (`frontend/tests/unit/`):**
   - `bundle.test.ts`: Tests `sanitizeArchiveEntryPath` (`..`, leading `/`, Windows separators), single-file bypass vs. multi-file/folder bundle detection, `> 1 GB` rejection, and empty selection rejection.
   - `zipBundler.test.ts`: Packages nested entries (`Photos/2026/a.jpg` + `notes.txt`) with `fflate`, unzips via `fflate.unzipSync` to assert exact folder paths and byte-for-byte contents, and tests `AbortSignal` cancellation.
2. **Full Frontend Verification:**
   - `npm test`, `npm run lint`, and `npm run build` pass in `frontend/`.
