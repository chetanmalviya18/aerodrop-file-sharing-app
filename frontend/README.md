# AeroDrop P2P File Transfer (Frontend)

## Overview

The React + TypeScript frontend for **AeroDrop**, enabling direct browser-to-browser file transfers up to **1 GB** across any distance with zero intermediate cloud or server storage.

- **Direct P2P Streaming:** Uses `WebRTC RTCDataChannel` with `64 KB` slicing and `bufferedAmountLowThreshold` backpressure.
- **Direct-to-Disk Receiving:** Streams incoming chunks directly to disk via the File System Access API (`showSaveFilePicker`) when supported, with a `Blob` download fallback.
- **Remote Pairing:** Shareable `/receive/:roomId` links and 6-character pairing codes (`/`, `/receive/:id`, `/file/:id`).
- **Real-Time Telemetry (`/admin-1822`):** Displays active anonymized signaling rooms, STUN/TURN ICE status, and live signaling logs.

---

## Tech Stack

- React 19 + TypeScript
- Vite 8 + Tailwind CSS v4
- Framer Motion + React Router DOM v7
- Axios + Vitest

---

## Project Structure

```text
src/
├── app/                     # Router setup (App.tsx)
├── pages/                   # SenderPage (/), ReceiverPage (/receive/:id), AdminPage (/admin-1822)
├── features/
│   ├── transfer/
│   │   ├── domain/          # 1 GB limits, framing types, filename sanitization
│   │   ├── infrastructure/  # SignalingClient, PeerTransferEngine, FileWriterAdapter
│   │   ├── hooks/           # usePeerSender, usePeerReceiver
│   │   └── components/      # FileDropzone, PairingCard, TransferProgress, ConnectionBadge
│   └── admin/               # DashboardStats, SignalingStatus, ActiveRoomsList, LiveLogs
└── shared/                  # API config, BrandHeader, byte/speed/ETA formatters
tests/
└── unit/                    # protocol, SignalingClient, and PeerTransferEngine tests
```

---

## Running Locally

1. Install dependencies:
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   ```
2. Start the development server (ensure the signaling backend is running at `http://localhost:2000`):
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173`.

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
