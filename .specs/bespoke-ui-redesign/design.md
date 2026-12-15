# Design Specification — AeroDrop Bespoke UI Redesign

## 1. Visual Design System & Tokens

Both `frontend/` (`:5173`) and `admin/` (`:5174`) adopt a unified **"Swiss Technical Workstation"** aesthetic: flat crisp surfaces, structural `1px` hairline borders, asymmetric workstation rails, zero decorative radial dot-grids, and high-precision typographic hierarchy.

### 1.1 Default Theme & Toggle
- **Default Theme:** **Swiss Paper Light** (`theme = "light"` when `localStorage` has no prior preference).
- **Alternate Theme:** **Matte Carbon Dark** (`theme = "dark"` via `<html class="dark">` toggle).
- Both `index.html` bootstrap scripts and `ThemeProvider.tsx` (`frontend` and `admin`) default to `"light"` if `localStorage` is unset, while preserving persisted `"light"` or `"dark"` user selections.

### 1.2 CSS Custom Properties (`frontend/src/index.css` & `admin/src/index.css`)

| Token | Swiss Paper Light (`:root`, default) | Matte Carbon Dark (`.dark`) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F4F3EF` | `#0A0B0D` | Main workstation stage background |
| `--bg-surface` | `#FFFFFF` | `#121418` | Rail, toolbar, panel, and table surfaces |
| `--bg-elevated` | `#EBEAE4` | `#191C22` | Sub-panels, active nav pills, subtle fills |
| `--bg-terminal` | `#111318` | `#07080A` | Admin live log stream viewport |
| `--border-subtle` | `#DFDDD6` | `#242830` | Primary `1px` architectural dividers |
| `--border-strong` | `#C7C4BA` | `#353B47` | Interactive hover / focus / crosshair edges |
| `--text-primary` | `#111214` | `#F3F4F6` | Headings, metrics, file names |
| `--text-secondary` | `#4E5158` | `#A1A6B3` | Subtitles, metadata, descriptions |
| `--text-muted` | `#7D8088` | `#6B7280` | Micro-labels, timestamps, table headers |
| `--accent` | `#0047FF` | `#3B82F6` | Primary CTAs, progress fill, active rail bar |
| `--accent-hover` | `#0039CC` | `#2563EB` | Hover state for primary buttons |
| `--accent-soft` | `rgba(0, 71, 255, 0.08)` | `rgba(59, 130, 246, 0.14)` | Subtle focus rings & active mode tint |
| `--status-ok` | `#0F766E` | `#10B981` | P2P direct / Signaling up / Completed |
| `--status-warn` | `#B45309` | `#F59E0B` | Waiting / Packaging / TURN relay |
| `--status-err` | `#B91C1C` | `#EF4444` | Offline / Cancelled / Error |

### 1.3 Typography (`index.html` + `@layer base`)
- **UI Font:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`) with system geometric fallback.
- **Mono Font:** `IBM Plex Mono` (`400`, `500`, `600`) for pairing codes, speeds, byte sizes, room hashes, ICE URIs, and terminal logs.
- **Numeric Discipline:** `tabular-nums` applied to all bytes, percentages, speeds, ETAs, timers, and KPI counters.

---

## 2. User App (`frontend/`) — Split-Rail Workstation Architecture

### 2.1 Navigation & Layout Structure (`AppShell.tsx`)
Replaces the centered header + top nav bar + stacked container with a full-height asymmetric split-rail shell:
- **Left Sidebar Rail (`240px` fixed on `md+`, collapsible drawer or compact top-bar + bottom-tab bar on `<md>`):**
  - **Brand Lockup:** Crisp geometric AeroDrop mark (`20x20` SVG precision node icon) + `AeroDrop` + `P2P v2` micro-tag.
  - **Primary Workspace Views:**
    - `Send` (`/` or `/?mode=send`) — Select files/folders, inspect staging ledger, generate room & QR, stream outbound.
    - `Receive` (`/?mode=receive` or active `/receive/:id`, `/file/:id`) — Enter 6-char pairing code / paste link OR inspect incoming transfer stream.
    - `Activity` (`/?mode=activity`) — Dedicated session history ledger (moved out of the right-hand stack so the main canvas stays uncluttered).
  - **Bottom Rail Controls:**
    - Compact signaling health/mode pill (`Zero-Storage WebRTC · 1 GB Max`)
    - Dual-state `ThemeToggle` (`Swiss Light` / `Carbon Dark`).
- **Fluid Stage (`flex-1 min-w-0`):**
  - **Compact Context Strip (`48px` height):** Breadcrumb/view title on the left, live connection badge or active room ID tag on the right (no redundant marketing subtitle blocks).
  - **Workspace Stage:** Clean, generous padding (`px-5 py-6 md:px-10 md:py-8`) housing a focal workspace (`max-w-5xl`).

### 2.2 Staging & Corner-Crosshair Dropzone (`FileDropzone.tsx`)
Replaces dashed rounded AI box with a technical drafting dropzone:
- Rectangular frame (`rounded-lg`, `border border-[var(--border-subtle)]`, hover/drag highlights in `--accent` with `--accent-soft` fill) accented by subtle `12px` corner L-brackets (`border-[var(--border-strong)]` / `--accent` on drag) that visually anchor the target zone.
- Clean dual picker triggers: `Select Files` (`<input multiple>`) and `Select Folder` (`webkitdirectory`), plus full recursive drag-and-drop via existing `collectEntriesFromDataTransfer`.
- **Staged File Ledger:** When files/folders are staged, replaces the empty dropzone with a sharp file-manifest card:
  - File/archive name, extension/bundle chip (`ZIP`, `MP4`, `DIR`, etc.), file count (for bundles), and exact byte size + chunk count preview in `IBM Plex Mono`.
  - Clear / Replace action + high-contrast full-width `Start P2P Session` (`#0047FF`) button.

### 2.3 QR Code + Pairing Experience (`PairingCard.tsx`)
Adds `qrcode` (`^1.5.4`) + `@types/qrcode` (`^1.5.5`) to `frontend/package.json` for local, offline client-side SVG/DataURL generation (zero external QR API calls).
- **Two-Column Pairing Instrument Panel:**
  - **Left Column:** Crisp scannable QR code (`144x144`) encoding `${window.location.origin}/receive/${roomId}`, rendered onto a clean white quiet-zone plate (`bg-white p-2.5 rounded-md border`) so mobile cameras scan reliably in both Light and Dark themes.
  - **Right Column:**
    - Oversized `IBM Plex Mono` 6-character pairing code (`AAA BBB`) with one-click `Copy Code` feedback.
    - Read-only share link row with one-click `Copy Link` feedback.
    - Waiting pulse status (`Waiting for peer handshake...`) cleanly integrated without clutter.

### 2.4 Transfer Telemetry & HUD (`TransferProgress.tsx`, `TransferTelemetryCard.tsx`, `ConnectionBadge.tsx`)
- **Crisp Progress Bar (`TransferProgress.tsx`):** `4px` (`h-1`) sharp-edge track with `--accent` fill (`rounded-none` or `rounded-xs`), percentage & streaming indicator aligned above, and a 4-cell monospace HUD strip below (`Transferred`, `Throughput`, `ETA`, `Chunks`) separated by hairline vertical rules (`divide-x`).
- **Live Telemetry Strip (`TransferTelemetryCard.tsx`):** Compact bottom/side workstation telemetry strip showing Protocol (`WebRTC DataChannel`), Route (`Direct Host` / `STUN P2P` / `TURN Relay` / `Negotiating`), Encryption (`DTLS 1.2+ End-to-End`), Chunk Size (`64 KB`), and active Room/Code when paired — replacing the generic stacked right-column cards.
- **Connection Badge (`ConnectionBadge.tsx`):** Architectural status tag with crisp dot + route mode label + detail string.

### 2.5 Dedicated Activity View (`SessionActivityCard.tsx` & `SenderPage.tsx`)
- In `SenderPage.tsx`, `mode = "send" | "receive" | "activity"` driven via `searchParams` (`?mode=...`) so refreshing preserves the selected tab and `/` defaults cleanly to `send`.
- `SessionActivityCard.tsx` acts as a crisp, scannable ledger table/list of completed/failed/cancelled transfers in the current browser session (direction arrow, file name, size, duration/timestamp, status pill, `Clear Ledger` button) plus an empty-state diagnostic prompt.
- On `ReceiverPage.tsx` (`/receive/:id` and `/file/:id`), the left rail highlights `Receive` with a quick `Back to Send` link and keeps the incoming file manifest, `Accept & Stream to Disk` / `Decline` controls, memory-fallback notice, and `TransferProgress` HUD front and center.

---

## 3. Admin App (`admin/`) — Operations Workbench Architecture

### 3.1 Operations Rail & Shell (`AdminShell.tsx`)
Replaces the centered topbar container with a clean technical operations layout:
- **Left Operations Rail (`224px` on `md+`, compact responsive header on `<md>`):**
  - **Brand Lockup:** `AeroDrop` + `OPS CONSOLE` badge.
  - **Section Anchor Navigation:** `Overview & Telemetry`, `ICE / NAT Config`, `Active Rooms`, `Log Terminal` (smooth scroll anchors / active highlight) + live signaling pulse indicator (`SIGNALING UP` / `SIGNALING DOWN` / `CHECKING`).
  - **Bottom Controls:** Polling interval metadata (`3s stats · 1.5s logs`) + `ThemeToggle` (`Swiss Light` / `Carbon Dark`).
- **Main Operations Viewport (`flex-1 min-w-0`):** Full-width technical workbench container (`max-w-7xl mx-auto px-5 py-6 md:px-8`).

### 3.2 Unified Metric Strip (`DashboardStats.tsx`)
Replaces 4 separate floating SaaS boxes with a single unified architectural strip (`border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]`):
- Cell 1: `Active Rooms` (`stats.activeRooms`)
- Cell 2: `Waiting Peers` (`stats.waitingRooms`)
- Cell 3: `Paired Sessions` (`stats.pairedRooms`)
- Cell 4: `Connected Peers` (`stats.connectedPeers`)
- Each cell uses uppercase `10px` monospace label, `28px` `IBM Plex Mono` `tabular-nums` metric, and micro-contextual sublabel.

### 3.3 Signaling & ICE / NAT Panel (`SignalingStatus.tsx`)
- Crisp 2-part architectural panel:
  - Top bar: Health indicator + `STUN Servers`, `TURN Relays`, `Max P2P Payload` (`1 GB`) in a unified hairline split bar.
  - Collapsible/scrollable ICE URI inventory table listing exact configured `stun:` / `turn:` / `turns:` endpoints in `IBM Plex Mono`.

### 3.4 Filterable Active Rooms Table (`ActiveRoomsList.tsx`)
Replaces card grid with an operator-grade data table:
- **Filter Segmented Control:** `All (N)`, `Paired (N)`, `Waiting (N)` + anonymized privacy indicator (`Zero filenames stored`).
- **Table Columns (`IBM Plex Mono` values):** `Room Hash` (`#roomIdPreview`), `State` (`paired` / `waiting` / `closed` pill), `Peers` (`peerCount/2`), `Created` (`toLocaleTimeString()`), `TTL Remaining` (computed cleanly from `room.expiresAt` minus a lazily updated tick timestamp or snapshot time without impure render calls — strictly compliant with `react-hooks` purity rules).
- Mobile fallback stacks cleanly without horizontal overflow.

### 3.5 Searchable & Pausable Live Log Terminal (`LiveLogs.tsx`)
Upgrades the plain log box into an authentic operator log console (`bg-[var(--bg-terminal)]` high-contrast surface):
- **Terminal Header Controls:**
  - Filter input (`Search logs...` case-insensitive substring match against `time` and `message`).
  - `Pause Stream` / `Resume Stream` toggle (freezes displayed log buffer snapshot when paused while badge shows `PAUSED` + live buffered count when resumed).
  - Match count / total buffer (`showing X / Y` out of latest 100 `/api/logs`).
- **Log Body:** Crisp `IBM Plex Mono` `11.5px` entries with subtle timestamp dimming (`text-zinc-500`), semantic keyword tinting (e.g., error/disconnect vs room/join/ice events), and clean empty/no-match messages.

---

## 4. Technical & Lint Safety Constraints
1. **`erasableSyntaxOnly: true` & `verbatimModuleSyntax: true`:** Use `import type` for all type-only imports (`ReactNode`, `FormEvent`, `DragEvent`, `RoomSummary`, `LogEntry`, etc.) and avoid non-erasable TS constructs (`enum`, parameter properties).
2. **`eslint-plugin-react-refresh`:** Keep `ThemeProvider.tsx`, `SessionHistoryProvider.tsx`, `themeContext.ts`, and `sessionHistoryContext.ts` separated exactly as today (no mixed component + hook exports).
3. **`eslint-plugin-react-hooks` v7:** No impure `Date.now()` calls directly during render (use a `useState` clock updated via `setInterval` inside `useEffect` in `ActiveRoomsList.tsx` if rendering live countdowns, or derive cleanly via effect), and no synchronous `setState` in `useEffect` bodies.
4. **Domain / Infrastructure Isolation:** Do NOT modify `PeerTransferEngine.ts`, `SignalingClient.ts`, `FileWriterAdapter.ts`, `ZipBundler.ts`, `bundle.ts`, `protocol.ts`, `usePeerSender.ts`, `usePeerReceiver.ts`, `useRoomStats.ts`, or `useLiveLogs.ts` unless a strictly additive UI type/helper is needed (none expected). All existing 30 `frontend` unit tests and 14 `backend` unit tests remain green.
