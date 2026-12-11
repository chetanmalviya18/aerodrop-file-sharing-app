import type { ConnectionRouteMode } from "../infrastructure/PeerTransferEngine";

interface ConnectionBadgeProps {
  mode: ConnectionRouteMode;
  detail?: string;
}

export default function ConnectionBadge({ mode, detail }: ConnectionBadgeProps) {
  const dotClass =
    mode === "direct"
      ? "bg-emerald-500"
      : mode === "relay"
        ? "bg-amber-500"
        : "bg-blue-500";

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
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2 flex items-center justify-between gap-2 mb-4">
      <div className="flex items-center gap-2 min-w-0">
        <span className={`h-2 w-2 rounded-full shrink-0 animate-pulse ${dotClass}`} />
        <span className="text-xs font-medium text-[var(--text-secondary)] truncate">
          {displayDetail}
        </span>
      </div>
      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)] shrink-0">
        DTLS · {routeLabel}
      </span>
    </div>
  );
}
