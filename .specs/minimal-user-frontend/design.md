# Design Specification — Minimal, Essential-Only User Frontend

## 1. Layout & Shell Refinements (`AppShell.tsx`, `BrandHeader.tsx`)
1. **`AppShell.tsx`:**
   - Top bar (`48px`): Left side displays only the clean `resolvedTitle` (removing `aerodrop.p2p /`), right side displays `statusSlot` when active (no `E2E DTLS · NO CLOUD` placeholder).
   - Sidebar bottom area: Replace the 3-line `TRANSPORT SPEC` card (`RTCDataChannel · DTLS 1.2+`) with a subtle, compact metadata line (`Direct P2P · Up to {limit} · Encrypted`) above `ThemeToggle`.
   - Stage width (`max-w-3xl`): Focus the single primary workspace card nicely without excessive empty horizontal sprawl once the bottom telemetry box is removed.
2. **`BrandHeader.tsx`:**
   - Remove the technical uppercase `kicker` slot and render strictly `title` + `subtitle` with a hairline divider.

## 2. Streamlined Transfer Components
1. **`ConnectionBadge.tsx`:**
   - Left: status dot + plain `detail` message (`"Connected directly"`, `"Connected via relay"`, `"Waiting for receiver..."`).
   - Right: minimal route tag (`Direct` / `Relay` / `Connecting` — removing `DTLS · DIRECT P2P` / `SIGNALING`).
2. **`PairingCard.tsx`:**
   - Keep QR code + 6-char pairing code (`Copy Code`) + share link (`Copy Link`).
   - Replace `#k URL fragment` cryptographic note with plain user guidance: `"Keep this page open until the download finishes."`
3. **`TransferProgress.tsx`:**
   - Header label: `"Receiving"` or `"Sending"` (removing `"INBOUND P2P STREAM"` / `"OUTBOUND P2P STREAM"`).
   - Keep `4px` progress bar + bold `percent%` + `fileName`.
   - Bottom HUD: 3 clean cells (`Transferred`, `Speed`, `ETA`) separated by `divide-x`, removing the `Chunks` counter row.
4. **Remove Dead `TransferTelemetryCard.tsx`:**
   - Remove `TransferTelemetryCard.tsx` usage from `SenderPage.tsx` and `ReceiverPage.tsx` and delete the unused component so no dead code remains.

## 3. Clean Pages (`SenderPage.tsx`, `ReceiverPage.tsx`)
1. **`SenderPage.tsx`:**
   - Remove `TransferTelemetryCard`, `kicker` props, `CHUNK_SIZE` / `computeTotalChunks` imports, and verbose technical subtitles.
   - During active session (`awaiting-acceptance` / `transferring`), show a single compact `"Encrypted · Code XXX-XXX"` tag alongside `activeFile` / status strip once `securityInfo` is ready.
   - On `activity` view, show only `SessionActivityCard` (plus active session return banner if transferring).
2. **`ReceiverPage.tsx`:**
   - Remove `TransferTelemetryCard` and `kicker` props.
   - In `awaiting-acceptance` manifest, show file name, extension badge, formatted byte size, and subtle `"Encrypted · ${securityInfo.safetyCode}"` badge (omitting chunk count), plus `Accept & Download` / `Decline`.

## 4. Verification
- `cd frontend && npm test && npm run lint && npm run build` passes with zero unused imports, TypeScript errors, or test regressions.
