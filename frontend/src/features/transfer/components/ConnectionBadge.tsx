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
      ? "Direct"
      : mode === "relay"
        ? "Relay"
        : "Connecting";

  const displayDetail =
    detail ||
    (mode === "direct"
      ? "Connected directly"
      : mode === "relay"
        ? "Connected via relay"
        : "Connecting...");

  return (
    <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 py-2.5 flex items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`} />
        <span className="text-xs font-medium text-[var(--text-primary)] truncate">
          {displayDetail}
        </span>
      </div>
      <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0">
        {routeLabel}
      </span>
    </div>
  );
}
