import type { ConnectionRouteMode } from "../infrastructure/PeerTransferEngine";

interface ConnectionBadgeProps {
  mode: ConnectionRouteMode;
  detail?: string;
}

export default function ConnectionBadge({ mode, detail }: ConnectionBadgeProps) {
  const dotClass =
    mode === "direct"
      ? "bg-[var(--status-ok)]"
      : mode === "relay"
        ? "bg-[var(--status-warn)]"
        : "bg-[var(--accent)]";

  const routeLabel =
    mode === "direct"
      ? "DIRECT P2P"
      : mode === "relay"
        ? "TURN RELAY"
        : "SIGNALING";

  const displayDetail =
    detail ||
    (mode === "direct"
      ? "Connected directly to peer"
      : mode === "relay"
        ? "Connected via TURN relay"
        : "Negotiating peer connection");

  return (
    <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 py-2.5 flex items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`} />
        <span className="text-xs font-medium text-[var(--text-primary)] truncate">
          {displayDetail}
        </span>
      </div>
      <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] shrink-0">
        DTLS · {routeLabel}
      </span>
    </div>
  );
}
