# AeroDrop Admin — System Monitor

## Overview

Standalone React + TypeScript observability console for **AeroDrop P2P**, running independently from the user-facing transfer dashboard.

- **Overview Metrics:** Active rooms, waiting rooms, paired transfers, and connected peers (`/api/rooms/stats`).
- **Signaling & NAT Traversal:** Live signaling server liveness (`/api/health`), configured STUN/TURN URLs, and max file limit (`/api/ice-config`).
- **Active Rooms:** Anonymized room grid (`#roomIdPreview`, state, peer count, timestamp) with zero filenames or user payloads.
- **Signaling Log Stream:** Real-time polling console (`/api/logs`).
- **Obsidian Dark & Crisp Light Themes:** Matches AeroDrop's precision theme system with persistent toggle.

---

## Running Locally

```bash
cd admin
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5174` (requires `backend/main-server` running at `http://localhost:2000` with `ADMIN_URL=http://localhost:5174` allowed in CORS).

---

## Verification Commands

```bash
npm run lint  # ESLint
npm run build # TypeScript check + Vite production bundle
```
