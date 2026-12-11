# Implementation Tasks — Folder & Multi-File Sharing (Up to 1 GB)

**Feature:** `folder-and-multi-file-sharing`  
**Stage:** 3 of 3 (`tasks.md` — Pending User Approval)  
**Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/folder-and-multi-file-sharing/requirements.md)  
**Design:** [`design.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/folder-and-multi-file-sharing/design.md)

---

- [x] [TASK-1.1] Install `fflate`, implement `src/features/transfer/domain/bundle.ts`, and add unit tests (`tests/unit/bundle.test.ts`)
  - **Details:** Add `fflate` dependency to `frontend/package.json`; create `bundle.ts` implementing `sanitizeArchiveEntryPath()`, `buildSelectionFromFiles()`, `buildSelectionFromEntries()`, and `collectEntriesFromDataTransfer()` (recursive `webkitGetAsEntry` traversal + `1 GB` total size / empty folder validation); verify with `npm test` and `npx tsc -b`.

- [x] [TASK-1.2] Implement streaming `src/features/transfer/infrastructure/ZipBundler.ts` with unit tests (`tests/unit/zipBundler.test.ts`)
  - **Details:** Stream `BundleEntry[]` in `256 KB` slices through `fflate` (`ZipPassThrough` for pre-compressed media/archives and `ZipDeflate` level 1 for compressible files), report progress `(percent, currentFile)`, support `AbortSignal` cancellation, and verify zipped output structure/bytes via `fflate.unzipSync` in unit tests.

- [x] [TASK-1.3] Update `usePeerSender.ts`, `FileDropzone.tsx`, and `SenderPage.tsx` for folder/multi-file picking, drag-and-drop, and packaging UI
  - **Details:** Add `multiple` file selection, a **Select Folder** (`webkitdirectory`) control, recursive folder drag-and-drop, bundle summary preview, and live cancelable packaging progress in `SenderPage.tsx`; run full `npm test`, `npm run lint`, and `npm run build` in `frontend/`.
