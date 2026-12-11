# Requirements Specification — Folder & Multi-File Sharing (Up to 1 GB)

**Feature:** `folder-and-multi-file-sharing`  
**Stage:** 1 of 3 (`requirements.md` — Pending User Approval)  
**Project:** AeroDrop P2P (`d:\My-Projects\PERN Stack\aerodrop`)

---

## 1. Overview & Goal

Extend **AeroDrop P2P** so users can seamlessly share:
- **Any single file** (`.zip`, `.jpg`, `.jpeg`, `.png`, `.mp3`, `.mp4`, `.pdf`, etc.) directly as-is, **and**
- **Multiple files** or **entire folders** (preserving nested folder hierarchy) directly peer-to-peer across any distance—without uploading anything to a server—within the **1 GB (`1,073,741,824` bytes)** limit.

---

## 2. Scope

### In Scope
- Selecting **single files**, **multiple files**, or **folders** via file/folder pickers and drag-and-drop (including recursive folder traversal).
- Enforcing the **1 GB (`1,073,741,824` bytes)** maximum total size across single files, multi-file selections, and folder trees.
- Client-side **in-browser ZIP packaging** (preserving relative directory structure) whenever a folder or multiple files are shared, producing a single downloadable `.zip` archive on the receiver across all browsers.
- Packaging progress indicator and cancellation support before/during transfer.
- Direct zero-packaging pass-through for single files so `.jpg`, `.png`, `.mp3`, `.mp4`, `.zip`, etc. keep their original filenames and zero extra overhead.

### Out of Scope
- Files or folder bundles exceeding **1 GB**.
- Server-side ZIP creation or temporary server storage.
- Automatic client-side folder extraction on the receiver (receiver downloads a standard `.zip` file compatible with every OS and browser).

---

## 3. Functional Requirements

### FR-1: Single File, Multi-File, and Folder Input
- **FR-1.1:** [`FileDropzone.tsx`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/features/transfer/components/FileDropzone.tsx) shall allow selecting:
  - One or multiple files via click (`<input type="file" multiple />`).
  - An entire folder via a dedicated **Select Folder** button (`webkitdirectory`).
  - Any combination of files and nested folders via **drag-and-drop** (`DataTransferItem.webkitGetAsEntry()` recursive directory reading).
- **FR-1.2:** Empty folders (containing 0 files) or 0-byte total selections shall be rejected immediately with a clear validation message.

### FR-2: 1 GB Total Size Limit & Path Hygiene
- **FR-2.1:** The combined byte size of all selected entries (`sum(file.size)`) must satisfy `1 byte <= totalSize <= 1,073,741,824 bytes` (`1 GB`). Selections exceeding `1 GB` shall be rejected immediately with a clear error message before packaging or creating a signaling room.
- **FR-2.2:** Relative paths stored inside a bundled archive shall be normalized and sanitized (no leading `/`, no `..` traversal segments, normalized forward slashes).

### FR-3: Selection Summary Preview
- **FR-3.1 (Single File):** Selecting 1 standalone file shall display the single-file card (`fileName`, extension badge, formatted size) and send the file directly without ZIP wrapping.
- **FR-3.2 (Folder or Multi-File Bundle):** Selecting a folder or `2+` files shall display:
  - Bundle archive name (e.g., `<folderName>.zip` for a single folder, or `aerodrop-bundle.zip` for multi-file selection).
  - Total file count (e.g., `24 files`) and total size.
  - Visual indicator that contents will be packaged as a `.zip` archive in the browser.

### FR-4: Non-Blocking Client-Side ZIP Packaging
- **FR-4.1:** Before signaling/sending `FILE_META` for a folder or multi-file bundle, the Sender client shall package the entries asynchronously in the browser so the UI stays responsive.
- **FR-4.2:** The Sender UI shall display live packaging progress (`"Packaging files (X%)..."`) and allow the user to cancel packaging at any point.
- **FR-4.3:** Once packaged, the resulting `.zip` `File` shall be validated against the `1 GB` limit and transferred via the existing `PeerTransferEngine` (`FILE_META` → Receiver consent → 64 KB WebRTC streaming).

### FR-5: Receiver Compatibility
- **FR-5.1:** Receiver shall receive `<folderName>.zip` (or `<bundle>.zip`) through the existing consent screen, live receiving progress bar, and direct-to-disk / Blob download flow without requiring browser-specific directory write APIs.

---

## 4. Non-Functional Requirements

- **NFR-1 (Zero Server Involvement):** All folder traversal and ZIP packaging must execute 100% locally in the Sender's browser.
- **NFR-2 (Fast Media Packaging):** Use fast compression/store strategy so already-compressed media (`.jpg`, `.png`, `.mp3`, `.mp4`, `.zip`) packages quickly without excessive CPU or browser freeze.
- **NFR-3 (Testability):** Folder entry normalization, size validation, path sanitization, and ZIP bundling helpers must be covered by automated Vitest unit tests.

---

## 5. Acceptance Criteria

1. **AC-1 (Single Media / Archive):** Dropping a single `.mp4`, `.mp3`, `.jpg`, `.png`, or `.zip` (`<= 1 GB`) transfers it directly with its original filename (not re-zipped).
2. **AC-2 (Folder Upload via Picker or Drag & Drop):** Selecting or dropping a folder `Photos/` containing nested subfolders (`Photos/2026/a.jpg`, `Photos/clip.mp4`) creates `Photos.zip`, transfers it via WebRTC, and extracts with the exact nested folder structure intact.
3. **AC-3 (Multi-File Selection):** Selecting 3 files (`song.mp3`, `cover.png`, `notes.pdf`) packages them into `aerodrop-bundle.zip` and transfers cleanly.
4. **AC-4 (1 GB Enforcement):** Dropping a folder whose total contents exceed `1 GB` is immediately rejected with a clear `1 GB` limit error.
5. **AC-5 (Empty Folder Guard):** Dropping an empty folder is rejected cleanly with an explicit message.
