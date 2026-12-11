# Technical Design — Modern UI & Theme System Redesign

**Feature:** `modern-ui-theme`  
**Stage:** 2 of 3 (`design.md` — Pending User Approval)  
**Approved Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/modern-ui-theme/requirements.md)  
**Confirmed Default Theme:** **Precision Dark (Obsidian `#09090B`)** with persistent Light (`#FAFAFA`) toggle.

---

## 1. Visual Design System & Tokens

### 1.1 Typography & Pre-Paint Theme Initialization ([`index.html`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/index.html))
- Load `Inter` (weights `400, 500, 600, 700`) and `JetBrains Mono` (weights `400, 500, 600, 700`) with system font fallbacks.
- Inject a tiny synchronous head script reading `localStorage.getItem("aerodrop-theme")` (defaulting to `"dark"` when unset) to set `class="dark"` on `<html>` before first paint—preventing any Light-mode flash.

### 1.2 CSS Variables & Surface Tokens ([`index.css`](file:///d:/My-Projects/PERN%20Stack/aerodrop/frontend/src/index.css))
- Enable Tailwind v4 class-based dark variant: `@custom-variant dark (&:where(.dark, .dark *));`.
- Define semantic CSS variables on `:root` (Crisp Light) and `.dark` (Obsidian Dark):

| Token | Obsidian Dark (`.dark`, default) | Crisp Light (`:root`) |
| :--- | :--- | :--- |
| `--bg-canvas` | `#09090B` | `#FAFAFA` |
| `--bg-surface` | `#111114` | `#FFFFFF` |
| `--bg-elevated` | `#18181B` | `#F4F4F5` |
| `--border-subtle` | `#27272A` | `#E4E4E7` |
| `--border-strong` | `#3F3F46` | `#D4D4D8` |
| `--text-primary` | `#FAFAFA` | `#09090B` |
| `--text-secondary` | `#A1A1AA` | `#52525B` |
| `--text-muted` | `#71717A` | `#71717A` |
| `--accent` | `#3B82F6` | `#2563EB` |
| `--accent-hover` | `#2563EB` | `#1D4ED8` |

- Add a subtle low-contrast dot-grid utility `.bg-tech-grid` (`radial-gradient` 24px spacing, low opacity) for subtle depth without pastel gradients.

---

## 2. Shared Layout & Theme Components

```text
frontend/src/shared/
├── theme/
│   └── ThemeContext.tsx        # ThemeProvider + useTheme() ("dark" | "light", localStorage sync)
└── components/
    ├── AppShell.tsx            # Minimal 56px top bar + main workspace + discreet footer
    ├── BrandHeader.tsx         # Compact geometric mark + page title/subtitle
    └── ThemeToggle.tsx         # Crisp Sun/Moon icon button with aria-label
```

- **`AppShell.tsx`:**
  - Props: `children`, `maxWidth?: "sm" | "lg"` (`max-w-[480px]` for transfer pages, `max-w-5xl` for `/admin-1822`), `navAction?: { label: string; to: string }`.
  - **Header (`h-14 border-b`):** Geometric AeroDrop vector mark + `AeroDrop` + monospace `P2P` pill on left; `Monitor` (or `← Transfer`) link + `ThemeToggle` on right.
  - **Footer:** Subtle 1-line technical spec (`WebRTC RTCDataChannel · DTLS Encrypted · 1 GB Limit · Zero Server Storage`).

---

## 3. Feature Component Redesign

### 3.1 Transfer Pages (`SenderPage.tsx` & `ReceiverPage.tsx`)
- **Surface Card:** Single clean `rounded-2xl` container (`bg-[var(--bg-surface)] border border-[var(--border-subtle)]`) replacing `rounded-[2.5rem]` glassmorphic floating cards.
- **Segmented Control (`Send` / `Receive`):** Sharp `rounded-xl` segmented bar (`bg-[var(--bg-elevated)] p-1 border border-[var(--border-subtle)]`) with crisp active surface elevation.
- **`FileDropzone.tsx`:**
  - `1px dashed` border (`border-[var(--border-strong)]`) highlighting to accent blue on drag-over.
  - Clean `Select Files` and `Select Folder` hairline buttons.
  - Selected single file or bundle renders as a structured horizontal/stacked spec card (clean file/folder vector icon, monospace extension/ZIP tag, filename, exact byte size & file count)—no tilted floating stickers or pastel rainbow cards.
- **`PairingCard.tsx`:**
  - Monospace 6-character code block (`text-2xl font-mono font-semibold tracking-[0.22em]`) with inline Copy Code button.
  - Clean share-link input + Copy Link button with subtle copied confirmation.
- **`ConnectionBadge.tsx` & `TransferProgress.tsx`:**
  - `ConnectionBadge`: Compact status bar with `6px` status dot (`emerald` Direct P2P, `amber` TURN Relay, `blue` Signaling) and right-aligned `DTLS` label.
  - `TransferProgress`: `6px` (`h-1.5`) linear progress bar with smooth fill and subtle sweep animation at `0%`, plus 4-cell `tabular-nums` telemetry row (`Transferred`, `Chunks`, `Speed`, `ETA`) and clean outline Cancel button.
- **`ReceiverPage.tsx`:**
  - Mirrors `SenderPage` layout inside `AppShell`: connecting skeleton, incoming file spec card with **Accept & Download** (solid accent button) and **Decline** (hairline secondary button), live receiving `TransferProgress`, completion state, and clean error state.

### 3.2 Admin Dashboard (`AdminPage.tsx` & `src/features/admin/components/*`)
- Wrapped in `AppShell` (`maxWidth="lg"`, `navAction={{ label: "Back to Transfer", to: "/" }}`).
- **`DashboardStats.tsx`:** 4 clean `1px`-bordered stat cards with `tabular-nums` monospace values.
- **`SignalingStatus.tsx`:** Liveness pill (`UP` / `DOWN`), `STUN` / `TURN` / `1 GB` summary cells, and monospace ICE URL tags.
- **`ActiveRoomsList.tsx`:** Clean hairline cards/rows displaying anonymized room previews (`#a1b2c3d4`), status badge (`waiting` / `paired`), and `peers/2`.
- **`LiveLogs.tsx`:** Monospace terminal log panel matching Dark/Light theme tokens.

---

## 4. Verification Plan
- Run `npm test`, `npm run lint`, and `npm run build` in `frontend/` after implementation to verify zero regressions across all 30+ unit tests, strict TypeScript/ESLint compliance, and clean production bundling.
