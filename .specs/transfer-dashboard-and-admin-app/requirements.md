# Requirements Specification — Transfer Dashboard & Separate Admin React App

**Feature:** `transfer-dashboard-and-admin-app`  
**Stage:** 1 of 3 (`requirements.md` — Pending User Approval)  
**Project:** AeroDrop P2P (`d:\My-Projects\PERN Stack\aerodrop`)

---

## 1. Overview & Goal

Split AeroDrop's frontend into two focused applications:
1. **User Transfer Dashboard (`frontend/`, port `5173`):** Upgrade the narrow single-card UI into a full **Send & Receive P2P Workspace Dashboard** with live connection/route telemetry, in-session transfer activity history, and seamless Send / Receive workflows—with all admin routes removed.
2. **Dedicated Admin Monitor App (`admin/`, port `5174`):** Extract the system observability dashboard into its own standalone React + Vite + TypeScript + Tailwind application so operators run and deploy Admin monitoring independently from end users.

---

## 2. Functional Requirements

### FR-1: User Transfer Dashboard (`frontend/`)
- **FR-1.1 (Multi-Panel Dashboard Layout):**
  - Replace the single-card `460px` layout on `/` and `/receive/:id` with a structured responsive dashboard (`max-w-6xl`):
    - **Navigation / Workspace Header:** Clean app bar with AeroDrop branding, quick **Send** / **Receive** workspace switcher, signaling status pill, and Light/Dark theme toggle (removing the `/admin-1822` System Monitor link and route completely from `frontend/`).
    - **Primary Transfer Panel:**
      - **Send Mode:** File/folder dropzone (`<= 1 GB`), bundle preview, client-side ZIP packaging progress, live pairing code + share link, and active transfer telemetry (`MB/s`, `ETA`, chunks, progress bar, cancel).
      - **Receive Mode:** 6-character code / room link join bar, incoming file consent card, live receiving progress bar, and save/completion actions (both via `/receive/:id` route and directly from the Receive workspace tab).
    - **Telemetry & Session Activity Sidebar:**
      - **Connection & Quota Card:** Live WebRTC route status (`Direct P2P`, `TURN Relay`, or `Standby`), DTLS encryption badge, and `1 GB` max transfer limit indicator.
      - **Session Transfer Activity Log (In-Memory Only):** Ephemeral list of transfers performed in the current browser tab session (direction `SENT` / `RECEIVED`, filename/archive name, size, timestamp, final status `Completed` / `Cancelled` / `Declined`), with zero server or database storage.

### FR-2: Separate Admin React Application (`admin/`)
- **FR-2.1 (Standalone App Setup):**
  - Create a separate React + TypeScript + Vite + Tailwind CSS v4 project at `admin/` configured to run on port **`5174`** (`npm run dev`).
  - Include `admin/package.json`, `admin/vite.config.ts`, `admin/tsconfig*.json`, `admin/eslint.config.js`, `admin/index.html`, `admin/.env.example`, and `admin/.gitignore` (or root `.gitignore` coverage).
- **FR-2.2 (Admin Observability Features):**
  - Display real-time P2P system metrics fetched from `main-server` (`VITE_API_BASE_URL`):
    - **Overview Cards:** Active Rooms, Waiting for Peer, Paired Transfers, Connected Peers (`/api/rooms/stats`).
    - **Signaling & NAT Traversal Panel:** Signaling Server `UP`/`DOWN` status (`/api/health`), active STUN & TURN server URLs, and configured `maxFileSizeBytes` (`/api/ice-config`).
    - **Active Signaling Rooms:** Anonymized room grid/table (`#roomIdPreview`, state `waiting`/`paired`, peer count `1/2` or `2/2`, created time).
    - **Live Signaling Log Stream:** Real-time polling console for `/api/logs`.
  - Share the same **Obsidian Dark** (default) + **Crisp Light** theme switcher design system.
- **FR-2.3 (Remove Admin Code from `frontend/`):**
  - Remove `/admin-1822`, `AdminPage.tsx`, and `frontend/src/features/admin/` from `frontend/`.

### FR-3: Backend CORS Support (`backend/main-server`)
- **FR-3.1:** Update `backend/main-server` environment configuration (`ADMIN_URL`, defaulting to `http://localhost:5174`) and Express CORS middleware in `src/app.ts` so both `FRONTEND_URL` (`http://localhost:5173`) and `ADMIN_URL` (`http://localhost:5174`) are permitted origins without manual CORS workarounds.

---

## 3. Non-Functional Requirements

- **NFR-1 (Zero Server Storage Maintained):** Session activity in `frontend/` remains strictly ephemeral in browser state (never persisted on `main-server`).
- **NFR-2 (Independent Builds & Tests):** Both `frontend/` and `admin/` must independently pass TypeScript typechecking, ESLint, and Vite production builds (`npm run build`), while all existing `frontend/` and `backend/main-server/` Vitest suites continue passing.

---

## 4. Acceptance Criteria

1. **AC-1:** Opening `http://localhost:5173` renders the new multi-panel Send & Receive Transfer Dashboard with live connection telemetry and in-session transfer history, and `/admin-1822` is no longer part of `frontend/`.
2. **AC-2:** Opening `http://localhost:5174` (`admin/`) renders the standalone AeroDrop System Monitor dashboard and successfully polls `/api/health`, `/api/ice-config`, `/api/rooms/stats`, and `/api/logs` from `http://localhost:2000/api` with zero CORS errors.
3. **AC-3:** Both `frontend/` and `admin/` support the Obsidian Dark + Crisp Light theme toggle.
4. **AC-4:** `backend/main-server`, `frontend/`, and `admin/` all pass tests/lint/build checks cleanly.
