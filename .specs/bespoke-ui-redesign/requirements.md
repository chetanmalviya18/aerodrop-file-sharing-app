# Requirements Specification — Bespoke UI Redesign (User App & Admin Console)

**Feature:** `bespoke-ui-redesign`  
**Stage:** 1 of 3 (`requirements.md` — Pending User Approval)  
**Project:** AeroDrop P2P (`d:\My-Projects\PERN Stack\aerodrop`)

---

## 1. Objective

Completely replace the existing UI across **both** React applications—the **User Transfer App (`frontend/`, `:5173`)** and the **Admin Operations Console (`admin/`, `:5174`)**—removing all generic AI-template card layouts, dot-grid backdrops, and boilerplate SaaS widget styling, and replacing them with a purpose-built, high-craft workstation interface.

---

## 2. Anti-Template Design Mandate

1. **Zero Generic AI Patterns:**
   - Remove the centered floating `AppShell` card template, generic dot-grid backdrop, `Inter` + default Tailwind blue-500 card stacks, and repetitive 4-box KPI grids.
2. **Cohesive Swiss-Precision Design Language:**
   - **Typography:** `Plus Jakarta Sans` for UI headings/labels paired with `IBM Plex Mono` (`tabular-nums`) for codes, byte counts, speeds, timestamps, and logs.
   - **Layout Architecture:** True **App Workstation** layouts (persistent navigation/status rail + fluid workspace stage) rather than centered single-column marketing cards.
   - **Dual Theme Support:** High-craft **Matte Carbon (Dark)** and **Swiss Paper (Light)** palettes with crisp `1px` architectural hairlines and a single high-contrast Signal Accent.

---

## 3. Functional Requirements

### FR-1: User Transfer Workstation (`frontend/`, `:5173`)
- **FR-1.1 (Split-Rail Workstation Layout):**
  - Persistent left sidebar rail (collapsing cleanly to a compact header/nav on mobile) containing:
    - AeroDrop geometric mark and protocol spec (`WebRTC · DTLS`).
    - Primary navigation (`Send`, `Receive`, `Activity` count badge).
    - Technical status footer (`1 GB` max transfer, `64 KB` slice size, live route mode) and theme switcher.
- **FR-1.2 (Redesigned Send Workspace):**
  - Clean architectural drop stage with subtle corner crosshairs, `Browse Files` & `Browse Folder` triggers, and a crisp horizontal **File/Folder Manifest Strip** (preserving single-file pass-through and client-side `fflate` folder ZIP bundling).
  - **Enhanced Pairing Stage:** Displays the 6-character pairing code, shareable link copy bar, **and a scannable QR code** for instant mobile/remote pairing.
  - **Transfer HUD:** Bold `tabular-nums` percentage readout, crisp `4px` progress bar, 3-column telemetry (`Transferred`, `Throughput`, `ETA`), chunk counter, and Cancel action.
- **FR-1.3 (Redesigned Receive Workspace):**
  - Clean code/link join view on `Receive` tab and `/receive/:id` (`/file/:id`), incoming file manifest card with explicit **Accept & Save** / **Decline** actions, live receiving HUD, and browser memory warning when `showSaveFilePicker` is unavailable on `> 512 MB` files.
- **FR-1.4 (Dedicated Session Activity View / Drawer):**
  - View ephemeral in-session transfer history (`Sent` / `Received`, filename, size, route, timestamp, status) cleanly from the workspace without cluttering the active transfer screen.

### FR-2: Standalone Admin Operations Console (`admin/`, `:5174`)
- **FR-2.1 (Operations Workbench Layout):**
  - Distinct left operations rail showing Signaling Liveness (`Live` / `Offline`), polling interval (`3s`), section navigation (`Overview`, `Rooms`, `Logs`), manual Refresh button, and theme switcher.
- **FR-2.2 (High-Density Operational Strip & Data Table):**
  - Replace disconnected KPI boxes with a unified **split-divider metric bar** (`Active Rooms | Waiting | Paired | Connected Peers`).
  - Replace room cards with a real **sortable/filterable Active Rooms table** (`All`, `Waiting`, `Paired` filters; columns for `Room ID`, `State`, `Peers`, `Created`, `Expires`).
  - Structured **ICE & NAT Configuration** panel listing STUN/TURN servers and max transfer cap.
- **FR-2.3 (Interactive Signaling Log Terminal):**
  - Full-width log stream with live **text search filter**, **Pause / Resume** polling toggle, and severity highlighting (`INFO`, `WARN`, `ERROR`).

### FR-3: Zero Functional Regression
- Preserve 100% of existing backend APIs, WebSocket signaling behavior, `1 GB` size limit, `StrictMode` stability, folder ZIP packaging, and all existing automated tests (`backend/main-server` 14 tests, `frontend` 30 tests).

---

## 4. Acceptance Criteria

1. **AC-1:** `frontend/` (`:5173`) renders the new Split-Rail Workstation UI with QR code pairing, redesigned Send/Receive stages, Session Activity view, and both Light/Dark themes.
2. **AC-2:** `admin/` (`:5174`) renders the new Operations Workbench UI with unified metric bar, filterable Active Rooms table, ICE panel, and interactive searchable/pausable Log Terminal.
3. **AC-3:** Both `frontend/` and `admin/` work cleanly across desktop and mobile viewports with WCAG AA contrast.
4. **AC-4:** All Vitest unit/integration tests, ESLint checks, and Vite production builds pass across `backend/main-server`, `frontend`, and `admin`.
