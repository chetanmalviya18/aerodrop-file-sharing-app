# AeroDrop P2P Signaling Server (Backend)

## Overview

**AeroDrop** is a **Direct Peer-to-Peer (P2P) File Transfer System** built on WebRTC `RTCDataChannel` and WebSocket signaling. Files stream directly between Sender and Receiver browsers without ever being uploaded to or stored on a backend server or database.

- **Zero Server Storage:** File bytes travel directly peer-to-peer over DTLS-encrypted `RTCDataChannel`.
- **1 GB Max File Size (v1):** Enforced (`1,073,741,824` bytes) across client validation and transfer metadata handshake.
- **Far-Away NAT Traversal:** Supports configurable STUN servers and self-hosted `coturn` TURN relay with time-limited HMAC-SHA1 credentials.
- **Ephemeral 1-to-1 Rooms:** Supports both shareable URLs (`/receive/:roomId`) and 6-character pairing codes, with a strict 2-peer room limit.

---

## Architecture

```text
Sender Browser  <──── WebSocket (/ws: room, SDP, ICE) ────>  Signaling Server (:2000)
Receiver Browser <────────────────────────────────────────>  (No file data or filenames)

Sender Browser  <──── WebRTC RTCDataChannel (DTLS) ───────>  Receiver Browser
                     (Direct via STUN or Relayed via coturn :3478)
```

---

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **HTTP & WebSocket:** Express 5 + `ws`
- **Logging:** Pino + `pino-http` (with 100-entry in-memory ring buffer at `/api/logs`)
- **NAT Traversal:** Self-hosted `coturn` (`infra/docker-compose.yml`)
- **Testing:** Vitest

---

## Project Structure (`backend/main-server`)

```text
src/
├── domain/          # P2P constants (1 GB limit), room & signaling protocol types
├── application/     # IRoomRegistry port, RoomService, IceConfigService
├── infrastructure/  # env config, Pino logger, WebSocket SignalingServer (/ws)
├── presentation/    # Express controllers, routes, middleware, AppError hierarchy
├── app.ts           # Express composition root
└── index.ts         # HTTP + WebSocket server bootstrap
tests/
├── unit/            # RoomService & IceConfigService tests
└── integration/     # SignalingServer WebSocket + HTTP tests
```

---

## Running with Docker (`infra/`)

1. Copy the environment template and set a strong `TURN_SECRET`:
   ```bash
   cp infra/.env.example infra/.env
   ```
2. Start the signaling server and `coturn` relay from the repository root:
   ```bash
   docker compose -f infra/docker-compose.yml --env-file infra/.env up --build
   ```
   For hot-reload development:
   ```bash
   docker compose -f infra/docker-compose.dev.yml --env-file infra/.env up --build
   ```

### Services
- **Signaling HTTP + WS Server:** `http://localhost:2000` (`ws://localhost:2000/ws`)
- **coturn STUN/TURN Server:** `localhost:3478` (UDP/TCP) + UDP relay range `49152-49200`

---

## Running Locally (Without Docker)

```bash
cd backend/main-server
cp .env.example .env
npm install
npm run dev
```

Run tests and production build:
```bash
npm test
npm run build
```

---

## API & WebSocket Endpoints

### HTTP Endpoints (`/api`)
- `GET /api/health` — Signaling server liveness check
- `GET /api/ice-config` — Returns STUN/TURN `iceServers` (with ephemeral HMAC credentials) and `maxFileSizeBytes` (`1073741824`)
- `GET /api/rooms/stats` — Anonymized counts and metadata of active signaling rooms
- `GET /api/logs` — Latest 100 server log entries

### WebSocket Signaling (`/ws`)
- Client → Server: `create-room`, `join-room`, `offer`, `answer`, `ice-candidate`, `leave-room`
- Server → Client: `room-created`, `room-joined`, `peer-joined`, `offer`, `answer`, `ice-candidate`, `peer-left`, `error`

A Postman collection is included at `backend/aerodrop_postman_collection.json`.

---

## Author

Chetan Malviya
