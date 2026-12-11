# Technical Design — Transfer Dashboard & Separate Admin React App

**Feature:** `transfer-dashboard-and-admin-app`  
**Stage:** 2 of 3 (`design.md` — Pending User Approval)  
**Approved Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/transfer-dashboard-and-admin-app/requirements.md)

---

## 1. Monorepo Architecture

```text
aerodrop/
├── backend/main-server/         # Signaling (:2000) — allows CORS for both frontend (:5173) & admin (:5174)
├── infra/                       # Docker Compose + coturn
├── frontend/                    # User P2P Transfer Dashboard App (Vite :5173)
│   └── src/
│       ├── app/App.tsx          # ThemeProvider + SessionHistoryProvider + Routes (/, /receive/:id, /file/:id)
│       ├── pages/               # SenderPage (Send/Receive Dashboard), ReceiverPage (Receive Dashboard)
│       ├── features/transfer/   # domain/, infrastructure/, hooks/ (+ sessionHistory), components/ (+ Telemetry, Activity)
│       └── shared/              # AppShell (no admin link), ThemeProvider, ThemeToggle, BrandHeader, api, formatBytes
└── admin/                       # Standalone System Monitor App (Vite :5174)
    ├── package.json
    ├── vite.config.ts           # server: { port: 5174 }
    ├── index.html               # Pre-paint Obsidian Dark bootstrap + Inter/JetBrains Mono
    ├── .env.example
    └── src/
        ├── index.css            # Obsidian Dark & Crisp Light tokens + .bg-tech-grid
        ├── main.tsx
        ├── app/App.tsx          # ThemeProvider + MonitorPage
        ├── pages/MonitorPage.tsx
        ├── features/monitor/    # hooks/ (useRoomStats, useLiveLogs) + components/ (Stats, SignalingStatus, ActiveRooms, LiveLogs)
        └── shared/              # ThemeProvider, ThemeToggle, AdminShell, api.ts, formatBytes.ts
```

---

## 2. Backend CORS Configuration (`backend/main-server`)

- **[`env.ts`](file:///d:/My-Projects/PERN%20Stack/aerodrop/backend/main-server/src/infrastructure/config/env.ts):**
  - Add `ADMIN_URL: process.env.ADMIN_URL || "http://localhost:5174"`.
  - Add `ADMIN_URL` to `backend/main-server/.env.example`, `infra/.env.example`, `infra/docker-compose.yml`, and `infra/docker-compose.dev.yml`.
- **[`app.ts`](file:///d:/My-Projects/PERN%20Stack/aerodrop/backend/main-server/src/app.ts):**
  - Accept `frontendUrl: string` and optional `adminUrl?: string` in `AppDependencies`.
  - Merge comma-separated origins from both into a deduplicated `allowedOrigins` array for `cors({ origin: ... })` so both `http://localhost:5173` and `http://localhost:5174` work seamlessly.
- **[`signaling.server.test.ts`](file:///d:/My-Projects/PERN%20Stack/aerodrop/backend/main-server/tests/integration/signaling.server.test.ts):**
  - Verify `Access-Control-Allow-Origin` reflects both configured `frontendUrl` and `adminUrl`.

---

## 3. User Transfer Dashboard (`frontend/`, port `5173`)

### 3.1 Ephemeral Session History (`sessionHistoryContext.ts` + `SessionHistoryProvider.tsx`)
```ts
export interface SessionTransferRecord {
  id: string;
  direction: "sent" | "received";
  fileName: string;
  fileSize: number;
  status: "completed" | "cancelled" | "declined" | "error";
  routeMode: ConnectionRouteMode;
  timestamp: number;
}
```
- Provided at the app root (`App.tsx`) so history persists when switching between `/` and `/receive/:id` within the same browser session, and clears on refresh or clicking **Clear** (zero server/DB storage).
- Both `usePeerSender` and `usePeerReceiver` record terminal transfer outcomes (`completed`, `cancelled`, `declined`, `error`) once per transfer session.

### 3.2 Two-Column Dashboard Layout (`TransferDashboardGrid`)
- Upgrade `AppShell` (`maxWidth="lg"` = `max-w-6xl`):
  - **Header:** `AeroDrop P2P` logo on left; clean `Send` / `Receive` quick links + `ThemeToggle` on right (**remove** `/admin-1822` link).
- **Dashboard Grid (`grid grid-cols-1 lg:grid-cols-12 gap-5 items-start`):**
  - **Left Column (`lg:col-span-7` — Primary Transfer Workspace):**
    - On `/`: Clean **Send Files / Folder** vs **Receive Transfer** mode switch (supports `?mode=receive` query param), File/Folder dropzone (`<= 1 GB`), ZIP packaging progress, Pairing Code + Share URL, and active transfer progress.
    - On `/receive/:id` (`/file/:id`): Connecting skeleton, incoming file/bundle consent card, **Accept & Download** / **Decline**, live receiving progress, and completion/error cards.
  - **Right Column (`lg:col-span-5` — Telemetry & Session Activity):**
    - **`TransferTelemetryCard.tsx`:** Displays live connection status dot, route (`Direct P2P` / `TURN Relay` / `Standby`), encryption (`DTLS 1.2+`), slice size (`64 KB`), and max quota (`1 GB`).
    - **`SessionActivityCard.tsx`:** Scrollable activity feed of completed/interrupted transfers in the current browser session (`SENT` / `RECEIVED` badge, filename, size, timestamp, status pill) + Clear button.
- **Cleanup in `frontend/`:** Delete `frontend/src/pages/AdminPage.tsx` and `frontend/src/features/admin/` completely, and remove `/admin-1822` from `frontend/src/app/App.tsx`.

---

## 4. Standalone Admin React Application (`admin/`, port `5174`)

- **Project Config:**
  - `admin/package.json`: `"name": "aerodrop-admin"`, dependencies `react`, `react-dom`, `axios`, `tailwindcss`, `@tailwindcss/vite`; devDependencies matching `frontend/` (`vite`, `typescript`, `eslint`, `@vitejs/plugin-react`, etc.).
  - `admin/vite.config.ts`: configures `server: { port: 5174 }` and `plugins: [react(), tailwindcss()]`.
  - `admin/.env.example` & `admin/.env` (untracked): `VITE_API_BASE_URL=http://localhost:2000/api`.
- **UI & Components (`admin/src/`):**
  - Reuse the exact **Obsidian Dark** (`#09090B`) default + **Crisp Light** (`#FAFAFA`) token system in `index.css` / `index.html` / `ThemeProvider.tsx`.
  - **`AdminShell.tsx`:** Clean header with `AeroDrop` + `ADMIN` monospace badge, live auto-refresh indicator, and `ThemeToggle`.
  - **`MonitorPage.tsx`:** Composes `DashboardStats` (Active Rooms, Waiting, Paired, Connected Peers), `SignalingStatus` (`UP`/`DOWN`, STUN/TURN URLs, `1 GB` limit), `ActiveRoomsList` (anonymized `#roomIdPreview` grid), and `LiveLogs` (real-time `/api/logs` stream).

---

## 5. Verification Plan
1. **Backend (`backend/main-server`):** `npm test` (including multi-origin CORS test for `FRONTEND_URL` + `ADMIN_URL`) and `npm run build`.
2. **User Dashboard (`frontend/`):** `npm test`, `npm run lint`, and `npm run build`.
3. **Admin App (`admin/`):** `npm install`, `npm run lint`, and `npm run build`.
