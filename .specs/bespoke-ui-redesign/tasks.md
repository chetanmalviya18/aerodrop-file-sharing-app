# Implementation Tasks — AeroDrop Bespoke UI Redesign

> **Execution Rules:**
> - Complete one task at a time and verify `lint` + `build` + unit tests before marking `- [x]` and committing locally.
> - Do not modify WebRTC/signaling domain or infrastructure engines (`PeerTransferEngine`, `SignalingClient`, `ZipBundler`, `RoomService`).
> - Strictly satisfy `verbatimModuleSyntax`, `erasableSyntaxOnly`, `react-refresh`, and `react-hooks` v7 rules.

---

## Phase 1: User Transfer Workstation (`frontend/`)

- [x] **[TASK-1.1] User App Swiss Design System, Default Light Theme & Split-Rail Shell**
  - Update `frontend/index.html` to load `Plus Jakarta Sans` + `IBM Plex Mono` and default initial theme to Swiss Paper Light (`"light"`) when `localStorage` is unset.
  - Update `frontend/src/shared/theme/ThemeProvider.tsx` default fallback to `"light"`.
  - Rewrite `frontend/src/index.css` with Swiss Paper Light (`#F4F3EF`, `#FFFFFF`, `#EBEAE4`, `#0047FF`) and Matte Carbon Dark (`#0A0B0D`, `#121418`, `#191C22`, `#3B82F6`) CSS custom properties, removing `.bg-tech-grid`.
  - Rebuild `frontend/src/shared/components/AppShell.tsx`, `ThemeToggle.tsx`, and `BrandHeader.tsx` into an asymmetric Split-Rail Workstation (`240px` sidebar navigation for `Send` / `Receive` / `Activity` on `md+`, responsive mobile header/tab navigation on `<md>`, context strip, zero-storage specs pill, and Swiss/Carbon theme switcher).
  - Verify `cd frontend && npm run lint && npm run build`.

- [x] **[TASK-1.2] Offline QR Pairing, Corner-Crosshair Dropzone & Transfer HUD Components**
  - Install `qrcode` and `@types/qrcode` in `frontend/`.
  - Redesign `frontend/src/features/transfer/components/FileDropzone.tsx` with a technical corner-crosshair dropzone, clean File/Folder selectors, and sharp staged file-manifest summary.
  - Redesign `frontend/src/features/transfer/components/PairingCard.tsx` with offline local QR code rendering (`qrcode` SVG/DataURL on crisp white quiet-zone plate), oversized `IBM Plex Mono` pairing code, and copy actions.
  - Redesign `frontend/src/features/transfer/components/TransferProgress.tsx`, `ConnectionBadge.tsx`, `TransferTelemetryCard.tsx`, and `SessionActivityCard.tsx` using `4px` progress rails, `divide-x` monospace HUD metrics, and tabular session ledger formatting.
  - Verify `cd frontend && npm run lint && npm run build`.

- [x] **[TASK-1.3] User Workstation Pages (`SenderPage` & `ReceiverPage`)**
  - Redesign `frontend/src/pages/SenderPage.tsx` around the Split-Rail `?mode=send|receive|activity` views (`Send` staging + QR pairing + live stream, `Receive` pairing code / share link entry, and `Activity` dedicated session ledger + compact live telemetry strip).
  - Redesign `frontend/src/pages/ReceiverPage.tsx` with architectural incoming file manifest, `Accept & Stream to Disk` / `Decline` controls, memory-fallback notice, and `4px` Transfer HUD.
  - Verify `cd frontend && npm test && npm run lint && npm run build`.

---

## Phase 2: Admin Operations Workbench (`admin/`)

- [x] **[TASK-2.1] Admin App Swiss Design System, Default Light Theme & Operations Rail**
  - Update `admin/index.html` and `admin/src/shared/theme/ThemeProvider.tsx` to load `Plus Jakarta Sans` + `IBM Plex Mono` and default to Swiss Paper Light (`"light"`).
  - Rewrite `admin/src/index.css` with matching Swiss Paper Light / Matte Carbon Dark tokens including `--bg-terminal` and remove `.bg-tech-grid`.
  - Rebuild `admin/src/shared/components/AdminShell.tsx` and `admin/src/shared/components/ThemeToggle.tsx` into an Operations Rail shell (`224px` sidebar on `md+` with section links, live signaling indicator, polling metadata, and responsive `<md` bar).
  - Verify `cd admin && npm run lint && npm run build`.

- [ ] **[TASK-2.2] Admin Operations Telemetry Strip, Filterable Rooms Table & Log Terminal**
  - Redesign `admin/src/features/monitor/components/DashboardStats.tsx` as a unified `divide-x` 4-metric KPI strip.
  - Redesign `admin/src/features/monitor/components/SignalingStatus.tsx` with crisp STUN/TURN/Payload status bar and ICE URI inventory list.
  - Redesign `admin/src/features/monitor/components/ActiveRoomsList.tsx` as an operator-grade table with `All` / `Paired` / `Waiting` segmented filters, `IBM Plex Mono` hashes, peer counts, and pure live TTL remaining column.
  - Redesign `admin/src/features/monitor/components/LiveLogs.tsx` as an interactive high-contrast log terminal supporting live search filtering, `Pause`/`Resume` stream freeze, match counts, and semantic log line styling.
  - Update `admin/src/pages/MonitorPage.tsx` section landmarks to tie cleanly into the Operations Rail navigation.
  - Verify `cd admin && npm run lint && npm run build`.

---

## Phase 3: Cross-Stack Verification

- [ ] **[TASK-3.1] End-to-End Regression Suite & Production Build Verification**
  - Run `npm test && npm run build` in `backend/main-server`.
  - Run `npm test && npm run lint && npm run build` in `frontend`.
  - Run `npm run lint && npm run build` in `admin`.
  - Confirm zero TypeScript, ESLint, Vite build, or test regressions across the monorepo.
