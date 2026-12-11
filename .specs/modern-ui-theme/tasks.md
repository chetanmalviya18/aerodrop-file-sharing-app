# Implementation Tasks — Modern UI & Theme System Redesign

**Feature:** `modern-ui-theme`  
**Stage:** 3 of 3 (`tasks.md` — Pending User Approval)  
**Requirements:** [`requirements.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/modern-ui-theme/requirements.md)  
**Design:** [`design.md`](file:///d:/My-Projects/PERN%20Stack/aerodrop/.specs/modern-ui-theme/design.md)

---

- [x] [TASK-1.1] Implement theme tokens (`index.html`, `index.css`), `ThemeContext.tsx`, `ThemeToggle.tsx`, and `AppShell.tsx`
  - **Details:** Configure `Inter` & `JetBrains Mono` fonts and pre-paint dark-mode bootstrap in `frontend/index.html`; define Obsidian Dark & Crisp Light CSS custom properties + `.bg-tech-grid` in `frontend/src/index.css`; create `src/shared/theme/ThemeContext.tsx`, `src/shared/components/ThemeToggle.tsx`, and `src/shared/components/AppShell.tsx`; wrap routes in `ThemeProvider` in `src/app/App.tsx`.
  - **Verification:** `npx tsc -b` and `npm run lint` pass in `frontend/`.

- [ ] [TASK-1.2] Restyle transfer workspace (`SenderPage.tsx`, `ReceiverPage.tsx`, `BrandHeader.tsx`, `FileDropzone.tsx`, `PairingCard.tsx`, `ConnectionBadge.tsx`, `TransferProgress.tsx`)
  - **Details:** Replace pastel gradients, glassmorphism blobs, and tilted sticker cards with crisp `1px` hairline-bordered surfaces, monospace telemetry, `6px` precision progress bar, and clean Obsidian/Light theme support inside `AppShell`.
  - **Verification:** `npx tsc -b` and `npm run lint` pass in `frontend/`.

- [ ] [TASK-1.3] Restyle `AdminPage.tsx` & `features/admin/components/*` and run full verification suite
  - **Details:** Restyle `AdminPage.tsx`, `DashboardStats.tsx`, `SignalingStatus.tsx`, `ActiveRoomsList.tsx`, and `LiveLogs.tsx` using `AppShell` (`maxWidth="lg"`) and shared theme tokens; run full `npm test`, `npm run lint`, and `npm run build` in `frontend/`.
  - **Verification:** All tests, ESLint checks, and Vite production build pass cleanly.
