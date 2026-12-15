# Requirements — Minimal, Essential-Only User Frontend

## 1. Objective
Declutter the User Transfer Workstation (`frontend/`) by removing internal WebRTC/cryptographic jargon and developer telemetry panels from the end-user interface, while keeping core functionality (Send, Receive, QR + Code Pairing, Progress/Speed/ETA, Activity History, Theme Toggle, and essential security verification) clean and focused.

## 2. Specific Decluttering Requirements

1. **Remove Persistent Telemetry Panel (`TransferTelemetryCard`):**
   - Remove the persistent bottom `LINK TELEMETRY` panel (`Peer Route`, `Chunk Integrity`, `Safety Code: Pending Handshake`, `Limits · Slice: 2 GB · 64 KB`) from `SenderPage.tsx` and `ReceiverPage.tsx`.

2. **Simplify `AppShell.tsx` Navigation & Header:**
   - Remove the `aerodrop.p2p / ...` terminal breadcrumb prefix and the `E2E DTLS · NO CLOUD` right-hand label; show only the clean page title (plus optional room badge `#CODE` when active).
   - Replace the sidebar `TRANSPORT SPEC` (`RTCDataChannel · DTLS 1.2+`) box with a concise single-line footer (`Direct P2P · Up to 2 GB`) above the `ThemeToggle`.

3. **Plain Human Copy in `BrandHeader.tsx`, `SenderPage.tsx`, and `ReceiverPage.tsx`:**
   - Remove technical kicker tags (`DIRECT WEBRTC STREAM`, `INBOUND WEBRTC STREAM`, `INBOUND PAIRING`).
   - Simplify headings/subtitles to concise user-facing text (e.g., *"Send Files or Folders"*, *"Choose files or a folder up to 2 GB to share directly."*).

4. **Streamline Active Session UI (`ConnectionBadge.tsx`, `PairingCard.tsx`, `TransferProgress.tsx`):**
   - **`ConnectionBadge.tsx`:** Show only a clean plain-English status label (`"Connected directly"`, `"Connected via relay"`, `"Connecting..."`) without `DTLS · DIRECT P2P` / `SIGNALING` protocol tags.
   - **`PairingCard.tsx`:** Show the QR code, 6-character code (`Copy Code`), and Share URL (`Copy Link`) with plain helper copy (*"Keep this page open until the download finishes."*), removing `#k URL fragment` cryptographic explanation text.
   - **`TransferProgress.tsx`:** Keep essential user metrics (`Percentage`, `File Name`, progress bar, `Transferred`, `Speed`, `ETA`, `Cancel` button) and remove internal `Chunks` counter (`120 / 500`) and `OUTBOUND P2P STREAM` / `INBOUND P2P STREAM` uppercase tags.
   - **Essential Security Confirmation (non-intrusive):** On `ReceiverPage` (`awaiting-acceptance`) and `SenderPage` (once paired, *only when `securityInfo` is available*), show a single compact `"Encrypted · Code XXX-XXX"` badge (no protocol/key jargon unless hovered/inspected).

5. **Preserve Admin Console Unchanged:**
   - All telemetry, ICE/NAT, rooms, and log terminal UI in `admin/` remains intact for operators.

## 3. Verification
- `frontend`: `npm test`, `npm run lint`, and `npm run build` MUST pass cleanly with zero regressions.
