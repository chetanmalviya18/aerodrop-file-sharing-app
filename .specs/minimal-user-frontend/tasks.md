# Implementation Tasks — Minimal, Essential-Only User Frontend

- [x] **[TASK-1.1] Simplify Shell, Header & Transfer Components**
  - Clean `frontend/src/shared/components/AppShell.tsx` (remove `aerodrop.p2p /`, `E2E DTLS · NO CLOUD`, `TRANSPORT SPEC` box; focus stage width `max-w-3xl`; keep concise `Direct P2P · Up to 2 GB · Encrypted` footer).
  - Clean `frontend/src/shared/components/BrandHeader.tsx` (remove `kicker` line).
  - Clean `ConnectionBadge.tsx`, `PairingCard.tsx`, and `TransferProgress.tsx` (plain-English status/route labels, plain helper text, 3-cell HUD without `Chunks` row).
  - Verify `cd frontend && npm run lint && npm run build`.

- [ ] **[TASK-1.2] Streamline `SenderPage` & `ReceiverPage` + Remove `TransferTelemetryCard`**
  - Update `frontend/src/pages/SenderPage.tsx` and `ReceiverPage.tsx` to remove `TransferTelemetryCard`, technical kickers, and chunk counts, leaving only essential send/receive/pairing/progress UI + compact `Encrypted · Code XXX-XXX` indicator when paired.
  - Delete unused `frontend/src/features/transfer/components/TransferTelemetryCard.tsx`.
  - Run `cd frontend && npm test && npm run lint && npm run build`.
