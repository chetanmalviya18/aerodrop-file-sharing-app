# AeroDrop — Direct Peer-to-Peer File & Folder Sharing

> **Zero-storage, end-to-end encrypted browser-to-browser file transfer.** Send single files or entire folders (up to **1 GB**) directly between peers anywhere on the internet—eliminating intermediate cloud uploads like Google Drive.

---

## Why AeroDrop?

Traditional file-sharing tools follow a **store-then-download** model: User A uploads a file to a cloud server, waits for storage/processing, and User B downloads a copy from that server.

**AeroDrop removes the storage middleman completely:**
- **Direct P2P Streaming:** File bytes stream directly from Sender to Receiver over a **DTLS-encrypted WebRTC `RTCDataChannel`**. Nothing is written to server disks or databases.
- **Works Across Distant Networks:** Uses **STUN** for direct NAT hole-punching and a self-hosted **`coturn` TURN relay** (with time-limited HMAC-SHA1 credentials) for peers behind strict firewalls or symmetric NATs.
- **Files & Folders in Any Format:** Stream single files (`.zip`, `.jpg`, `.png`, `.mp3`, `.mp4`, `.pdf`, etc.) directly as-is, or drop multi-file selections and nested folders to bundle into `.zip` client-side in the browser.

---

## System Architecture

```mermaid
flowchart LR
    subgraph UserApps["User Transfer Dashboards (:5173)"]
        Sender["Sender Browser"]
        Receiver["Receiver Browser"]
    end

    Admin["Admin Monitor App (:5174)"]

    subgraph Backend["Signaling & NAT Traversal"]
        Signal["Signaling Server (Express 5 + ws :2000)"]
        Stun["STUN Servers"]
        Turn["coturn TURN Relay (:3478)"]
    end

    Sender <-- "WS (/ws): room, offer, answer, ICE" --> Signal
    Receiver <-- "WS (/ws): room, offer, answer, ICE" --> Signal
    Admin -- "REST Polling (/api/health, /ice-config, /rooms/stats, /logs)" --> Signal

    Sender <-- "WebRTC RTCDataChannel (DTLS + SCTP · 64 KB chunks)" --> Receiver
    Sender <-. "ICE Binding / Strict NAT Relay" .-> Stun
    Sender <-. "TURN Relay" .-> Turn
    Receiver <-. "TURN Relay" .-> Turn
```

### Key Engineering Decisions

| Challenge | Solution Implemented |
| :--- | :--- |
| **Memory safety for 1 GB transfers** | Sender reads `64 KB` slices via `File.slice()` gated by `RTCDataChannel.bufferedAmountLowThreshold` (`1 MB` high / `256 KB` low). Receiver streams directly to disk via the **File System Access API** (`showSaveFilePicker` + serialized write queue), with an automatic `Blob` fallback for browsers without it. |
| **Strict-NAT connectivity without static secrets** | `IceConfigService` mints short-lived **HMAC-SHA1** TURN credentials (`--use-auth-secret`) compatible with `coturn`, so long-lived secrets never reach the browser. |
| **In-browser folder bundling without UI freeze** | `ZipBundler` streams files in `256 KB` slices through **`fflate`**, using `ZipPassThrough` (store mode) for pre-compressed media/archives (`.jpg`, `.png`, `.mp3`, `.mp4`, `.zip`) and `ZipDeflate` for text/code, with live progress and `AbortSignal` cancellation. |
| **Privilege & UX separation** | End-user transfer features live in [`frontend/`](./frontend) (`:5173`) with zero admin routes; operational telemetry lives in a standalone React app in [`admin/`](./admin) (`:5174`) with explicit multi-origin CORS support. |
| **Clean, testable backend** | [`backend/main-server/`](./backend/main-server) follows layered Clean Architecture (`domain` → `application` with `IRoomRegistry` port → `infrastructure` → `presentation`), ready to swap in-memory rooms for Redis Pub/Sub if scaled horizontally. |

---

## Core Features

### User Transfer Dashboard (`frontend/` · `:5173`)
- **2-Column Workspace:** Active Send/Receive workspace paired with live **Session Telemetry** (`Direct P2P` vs `TURN Relay`, DTLS/SCTP status, `1 GB` quota) and an ephemeral in-memory **Session Activity** log.
- **Flexible Pairing:** Connect via shareable URL (`/receive/:roomId`) or a collision-free **6-character pairing code** (`ROOM_FULL` guard enforces max 2 peers per room).
- **Receiver Consent & Safety:** Displays sanitized filename, byte size, and chunk count for explicit **Accept & Download** / **Decline** before any bytes write to disk.
- **Live Telemetry & Control:** Real-time percentage, transferred bytes, chunk count, transfer speed (`MB/s`), ETA, and instant mid-transfer cancellation.
- **Obsidian Dark & Crisp Light Themes:** Precision developer-inspired UI (`Inter` + `JetBrains Mono`) with zero-flicker theme persistence.

### Admin System Monitor (`admin/` · `:5174`)
- **Live Metrics:** Active rooms, waiting rooms, paired transfers, and connected peers (`/api/rooms/stats`).
- **Signaling & ICE Health:** Liveness indicator (`/api/health`), configured STUN/TURN endpoints, and max P2P size (`/api/ice-config`).
- **Anonymized Room Grid:** Tracks room state and peer counts without storing or displaying filenames or file payloads.
- **Signaling Log Stream:** Real-time console polling `/api/logs` (100-entry ring buffer).

---

## Tech Stack

- **User Dashboard (`frontend/`):** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router DOM v7, `fflate`, Axios, Vitest
- **Admin Monitor (`admin/`):** React 19, TypeScript, Vite 8, Tailwind CSS v4, Axios
- **Signaling Backend (`backend/main-server/`):** Node.js, TypeScript, Express 5, `ws` (WebSockets), Pino / `pino-http`, Vitest
- **Infrastructure (`infra/`):** Docker Compose, `coturn`

---

## Monorepo Structure

```text
aerodrop/
├── backend/
│   ├── main-server/                 # Express + WebSocket signaling & ICE config service
│   │   ├── src/
│   │   │   ├── domain/              # 1 GB limits, room & signaling protocol schemas
│   │   │   ├── application/         # IRoomRegistry port, RoomService, IceConfigService
│   │   │   ├── infrastructure/      # env config, Pino logger, WebSocket SignalingServer
│   │   │   └── presentation/        # REST controllers, routes, middleware, AppError
│   │   └── tests/                   # Unit & WebSocket integration tests
│   └── aerodrop_postman_collection.json
├── frontend/                        # User P2P Transfer Dashboard (:5173)
│   ├── src/
│   │   ├── app/                     # Router, ThemeProvider, SessionHistoryProvider
│   │   ├── pages/                   # SenderPage (/), ReceiverPage (/receive/:id)
│   │   ├── features/transfer/       # protocol, bundle, ZipBundler, SignalingClient, PeerTransferEngine, hooks, UI
│   │   └── shared/                  # AppShell, ThemeToggle, BrandHeader, formatters
│   └── tests/unit/                  # Vitest suite (protocol, bundle, ZipBundler, signaling, engine)
├── admin/                           # Standalone Admin System Monitor (:5174)
│   └── src/
│       ├── features/monitor/        # Polling hooks & telemetry widgets
│       ├── pages/MonitorPage.tsx
│       └── shared/                  # AdminShell, ThemeToggle, API client
├── infra/                           # Docker Compose stacks + coturn config
├── docs/                            # Project presentation decks
└── .specs/                          # Spec-Driven Development docs (requirements, design, tasks)
```

---

## Getting Started

### Option A: Run All 3 Services Locally (Node.js)

**Prerequisites:** Node.js `>= 20` and npm.

1. **Start the Signaling Server (`:2000`):**
   ```bash
   cd backend/main-server
   cp .env.example .env
   npm install
   npm run dev
   ```

2. **Start the User Transfer Dashboard (`:5173`):**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```

3. **Start the Admin System Monitor (`:5174`):**
   ```bash
   cd admin
   cp .env.example .env
   npm install
   npm run dev
   ```

Open **`http://localhost:5173`** to send/receive files and **`http://localhost:5174`** to monitor signaling rooms and logs.

### Option B: Run Backend + `coturn` TURN Relay with Docker

```bash
cp infra/.env.example infra/.env
# Update TURN_SECRET in infra/.env before running
docker compose -f infra/docker-compose.yml --env-file infra/.env up --build
```
*(Use `infra/docker-compose.dev.yml` for hot-reload backend development.)*

---

## Testing & Verification

| Package | Command | Coverage |
| :--- | :--- | :--- |
| **Backend** (`backend/main-server`) | `npm test` · `npm run build` | Unit tests (`RoomService`, `IceConfigService`) + WebSocket & CORS integration tests (`SignalingServer`) |
| **Frontend** (`frontend`) | `npm test` · `npm run lint` · `npm run build` | Unit tests (`protocol`, `bundle`, `ZipBundler`, `SignalingClient`, `PeerTransferEngine` backpressure & slow-disk queue) |
| **Admin** (`admin`) | `npm run lint` · `npm run build` | ESLint & TypeScript/Vite production build |

---

## Author

**Chetan Malviya**  
GitHub: [@chetanmalviya18](https://github.com/chetanmalviya18)
