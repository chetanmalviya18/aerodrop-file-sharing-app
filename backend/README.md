# AeroDrop P2P Signaling Server (Backend)

## Overview

**AeroDrop** is a **Direct Peer-to-Peer (P2P) File Transfer System** built on WebRTC `RTCDataChannel` and WebSocket signaling. Files and folders stream directly between Sender and Receiver browsers without ever being uploaded to or stored on a backend server or database.

- **Zero Server Storage:** File bytes travel directly peer-to-peer over DTLS-encrypted `RTCDataChannel`.
- **1 GB Max File Size (v1):** Enforced (`1,073,741,824` bytes) across client validation and transfer metadata handshake.
- **Far-Away NAT Traversal:** Supports configurable STUN servers and self-hosted `coturn` TURN relay with time-limited HMAC-SHA1 credentials.
- **Multi-Origin CORS:** Allows both the User Transfer Dashboard (`FRONTEND_URL`, default `http://localhost:5173`) and the standalone Admin Console (`ADMIN_URL`, default `http://localhost:5174`).

---

## Architecture

```text
User Dashboard (:5173) ──┐
                         ├──> HTTP (/api/*) & WebSocket (/ws) ──> Signaling Server (:2000)
Admin Monitor  (:5174) ──┘

Sender Browser  <──── WebRTC RTCDataChannel (DTLS) ────>  Receiver Browser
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

---

## Running Locally (Without Docker)

```bash
cd backend/main-server
cp .env.example .env
npm install
npm run dev
```

Verify tests and build:
```bash
npm test
npm run build
```

---

## API & WebSocket Endpoints

### HTTP Endpoints (`/api`)
- `GET /api/health` — Signaling server liveness check
- `GET /api/ice-config` — STUN/TURN `iceServers` (with ephemeral HMAC credentials) and `maxFileSizeBytes` (`1073741824`)
- `GET /api/rooms/stats` — Anonymized counts and metadata of active signaling rooms
- `GET /api/logs` — Latest 100 server log entries

### WebSocket Signaling (`/ws`)
- Client → Server: `create-room`, `join-room`, `offer`, `answer`, `ice-candidate`, `leave-room`
- Server → Client: `room-created`, `room-joined`, `peer-joined`, `offer`, `answer`, `ice-candidate`, `peer-left`, `error`

A Postman collection is included at `backend/aerodrop_postman_collection.json`.

---

## Author

Chetan Malviya
