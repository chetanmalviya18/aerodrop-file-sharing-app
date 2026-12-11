# AeroDrop P2P Transfer Dashboard (Frontend)

## Overview

The user-facing React + TypeScript Transfer Dashboard for **AeroDrop**, enabling direct browser-to-browser file and folder transfers up to **1 GB** across any distance with zero intermediate cloud or server storage.

- **2-Column Transfer Dashboard:** Primary Send/Receive workspace paired with live session telemetry (`Direct P2P` / `TURN Relay`, DTLS/SCTP status) and an in-memory session activity log.
- **Files & Folders:** Stream single files (`.zip`, `.jpg`, `.png`, `.mp3`, `.mp4`, `.pdf`, etc.) directly as-is, or select/drop folders & multiple files to package into `.zip` in-browser via `fflate`.
- **Direct-to-Disk Receiving:** Streams incoming chunks directly to disk via the File System Access API (`showSaveFilePicker`) when supported, with a `Blob` download fallback.
- **Obsidian Dark & Crisp Light Themes:** Precision dark default (`#09090B`) with persistent light-mode toggle.

*(System monitoring now runs as a dedicated standalone app in `admin/` on port `5174`.)*

---

## Tech Stack

- React 19 + TypeScript
- Vite 8 + Tailwind CSS v4
- React Router DOM v7 + `fflate`
- Axios + Vitest

---

## Project Structure

```text
src/
├── app/                     # App.tsx (ThemeProvider + SessionHistoryProvider + /, /receive/:id, /file/:id)
├── pages/                   # SenderPage, ReceiverPage
├── features/
│   └── transfer/
│       ├── domain/          # protocol.ts (1 GB limits, framing, sanitizeFileName), bundle.ts
│       ├── infrastructure/  # SignalingClient, PeerTransferEngine, FileWriterAdapter, ZipBundler
│       ├── hooks/           # usePeerSender, usePeerReceiver, SessionHistoryProvider
│       └── components/      # FileDropzone, PairingCard, TransferProgress, ConnectionBadge, TransferTelemetryCard, SessionActivityCard
└── shared/                  # AppShell, ThemeProvider, ThemeToggle, BrandHeader, api, formatBytes
tests/
└── unit/                    # protocol, bundle, ZipBundler, SignalingClient, PeerTransferEngine tests
```

---

## Running Locally

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` (ensure `backend/main-server` is running at `http://localhost:2000`).

---

## Verification Commands

```bash
npm test      # Vitest unit tests
npm run lint  # ESLint
npm run build # TypeScript check + Vite production bundle
```

---

## Author

Chetan Malviya
