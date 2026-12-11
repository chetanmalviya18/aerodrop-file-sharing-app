# Implementation Tasks — Transfer Dashboard & Separate Admin React App

**Feature:** `transfer-dashboard-and-admin-app`  
**Stage:** 3 of 3 (`tasks.md` — Pending User Approval)  
**Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/transfer-dashboard-and-admin-app/requirements.md)  
**Design:** [`design.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/transfer-dashboard-and-admin-app/design.md)

---

- [x] [TASK-1.1] Add `ADMIN_URL` multi-origin CORS support to `backend/main-server` and `infra/` with integration tests
  - **Details:** Add `ADMIN_URL` (default `http://localhost:5174`) to `env.ts`, `backend/main-server/.env.example`, `infra/.env.example`, `infra/docker-compose.yml`, and `infra/docker-compose.dev.yml`; merge `FRONTEND_URL` + `ADMIN_URL` in `app.ts` CORS config (`index.ts` passes `adminUrl: env.ADMIN_URL`); add CORS assertion for both origins in `tests/integration/signaling.server.test.ts`.
  - **Verification:** `npm test` and `npm run build` pass in `backend/main-server`.

- [x] [TASK-1.2] Upgrade `frontend/` to 2-column Send & Receive Transfer Dashboard and remove `/admin-1822`
  - **Details:** Create `SessionHistoryProvider` + `sessionHistoryContext`, `TransferTelemetryCard.tsx`, and `SessionActivityCard.tsx`; record terminal transfer outcomes in `usePeerSender` and `usePeerReceiver`; update `AppShell.tsx` (Send/Receive quick nav, no System Monitor link), `SenderPage.tsx`, and `ReceiverPage.tsx` into the 2-column dashboard layout; remove `AdminPage.tsx`, `features/admin/`, and `/admin-1822` route from `App.tsx`.
  - **Verification:** `npm test`, `npm run lint`, and `npm run build` pass in `frontend/`.

- [ ] [TASK-1.3] Create standalone `admin/` React + Vite + TypeScript + Tailwind v4 app (port `5174`)
  - **Details:** Scaffold `admin/` (`package.json`, `vite.config.ts` on port `5174`, `tsconfig*.json`, `eslint.config.js`, `index.html`, `src/index.css`, `.env.example`, `.gitignore`), `ThemeProvider` / `ThemeToggle` (Obsidian Dark default + Crisp Light toggle), `AdminShell`, `MonitorPage`, and `features/monitor/` (`useRoomStats`, `useLiveLogs`, `DashboardStats`, `SignalingStatus`, `ActiveRoomsList`, `LiveLogs`).
  - **Verification:** `npm install`, `npm run lint`, and `npm run build` pass cleanly in `admin/`.

- [ ] [TASK-1.4] Update READMEs (`backend/README.md`, `frontend/README.md`, `admin/README.md`) and run full monorepo verification
  - **Details:** Document the 3-service setup (`backend/main-server` `:2000`, `frontend` `:5173`, `admin` `:5174`) and run all tests, lints, and production builds across all three packages.
  - **Verification:** `backend/main-server`, `frontend`, and `admin` all pass tests, lint, and builds with exit code `0`.
