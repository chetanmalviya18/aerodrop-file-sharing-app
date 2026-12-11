# Requirements Specification — Modern UI & Theme System Redesign

**Feature:** `modern-ui-theme`  
**Stage:** 1 of 3 (`requirements.md` — Pending User Approval)  
**Project:** AeroDrop P2P (`d:\My-Projects\PERN Stack\aerodrop`)

---

## 1. Problem Statement

While AeroDrop's P2P transfer engine and folder sharing work reliably, the current UI exhibits typical generic AI-template visuals:
- Pastel multi-color gradient backgrounds (`from-blue-50 via-purple-50 to-teal-50`) and oversized `rounded-[2.5rem]` glassmorphic cards.
- Heavy rounded pastel badges and generic checkmark/alert styling lacking visual restraint.
- No unified application shell/header or Light/Dark theme support.
- Visual mismatch between the user-facing transfer pages (`/`, `/receive/:id`) and the `/admin-1822` dashboard.

---

## 2. Design Direction & Aesthetic Principles

1. **Precision Utility Aesthetic (Linear / Vercel / Raycast Inspired):**
   - Replace pastel gradients and bubbly glassmorphism with crisp `1px` structural borders, subtle surface elevation, restrained corner radii (`8px`–`16px`), and disciplined spacing.
   - Use clean sans-serif UI typography paired with `monospace` (`tabular-nums`) for technical data: 6-character pairing codes, file sizes, transfer speeds (`MB/s`), chunk counts, ETA, and logs.
   - Use a single restrained accent palette (cobalt blue primary + semantic emerald/amber/red status indicators) against neutral zinc/slate surfaces.
2. **Dual Modern Themes (Dark & Light Mode):**
   - **Obsidian Dark Theme:** Deep `#09090B` canvas, `#111114` elevated surfaces, `#27272A` hairline borders, `#FAFAFA` primary text, `#A1A1AA` secondary text.
   - **Crisp Light Theme:** Clean `#FAFAFA` canvas, `#FFFFFF` elevated surfaces, `#E4E4E7` hairline borders, `#09090B` primary text, `#52525B` secondary text.
   - Instant theme switcher in the persistent top navigation bar, persisted in `localStorage` and initialized from `prefers-color-scheme` with zero flash of wrong theme.

---

## 3. Functional Requirements

- **FR-1 (Unified App Shell & Header):**
  - Introduce a minimal, clean top header across `/`, `/receive/:id`, `/file/:id`, and `/admin-1822` containing:
    - Geometric AeroDrop logo mark and wordmark.
    - Subtle navigation action (e.g., link to `/admin-1822` System Monitor or back to Transfer).
    - Light / Dark theme toggle button.
- **FR-2 (Modernized Transfer Workspace — `SenderPage` & `ReceiverPage`):**
  - **Clean Card & Dropzone:** Sharp hairline-bordered workspace (`max-w-lg`) with subtle micro-grid or crisp neutral backdrop, refined segmented mode toggle (`Send` / `Receive`), clean file/folder selection buttons, and uncluttered file/bundle preview card.
  - **Technical Pairing Card:** High-contrast monospace 6-character code block with click-to-copy, plus sleek shareable URL copy row.
  - **Precision Progress Panel:** Crisp `6px` progress bar, live `tabular-nums` telemetry (`MB/s`, `ETA`, bytes, chunks), connection route pill (`Direct P2P` / `TURN Relay`), and clean outline/ghost Cancel button.
- **FR-3 (Cohesive `/admin-1822` System Dashboard):**
  - Restyle `AdminPage`, `DashboardStats`, `SignalingStatus`, `ActiveRoomsList`, and `LiveLogs` to share the exact same Light/Dark CSS tokens, hairline borders, and monospace telemetry styling.
- **FR-4 (Zero Functional Regression):**
  - Preserve 100% of existing P2P capabilities: `1 GB` file/folder validation, client-side ZIP bundling (`fflate`), `StrictMode`-safe WebRTC engine, live progress, cancellation, and `/admin-1822` polling.
- **FR-5 (Accessibility & Responsiveness):**
  - Maintain WCAG AA contrast across both Light and Dark themes, clear `focus-visible` rings for keyboard navigation, and clean mobile-to-desktop responsiveness.

---

## 4. Acceptance Criteria

1. **AC-1:** Both Light and Dark themes render cleanly across `/`, `/receive/:id`, and `/admin-1822`, and user theme preference persists across page reloads.
2. **AC-2:** Zero pastel gradients (`blue-50 via-purple-50 to-teal-50`) or oversized `rounded-[2.5rem]` glassmorphism cards remain.
3. **AC-3:** All existing unit tests (`npm test`), ESLint (`npm run lint`), and Vite production build (`npm run build`) pass with zero errors.
