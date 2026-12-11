import { formatBytes } from "../../../shared/utils/formatBytes";
import {
  CHUNK_SIZE,
  MAX_FILE_SIZE_BYTES,
} from "../domain/protocol";
import type {
  ConnectionRouteMode,
  TransferStatus,
} from "../infrastructure/PeerTransferEngine";

interface TransferTelemetryCardProps {
  status: TransferStatus;
  connectionMode: ConnectionRouteMode;
  isPackaging?: boolean;
}

const STATUS_LABELS: Record<TransferStatus, string> = {
  idle: "Standby",
  "waiting-for-peer": "Waiting for Peer",
  connecting: "Connecting",
  "awaiting-acceptance": "Awaiting Consent",
  transferring: "Streaming",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
  error: "Interrupted",
};

export default function TransferTelemetryCard({
  status,
  connectionMode,
  isPackaging = false,
}: TransferTelemetryCardProps) {
  const activeLabel = isPackaging ? "Packaging ZIP" : STATUS_LABELS[status];
  const isLive =
    isPackaging ||
    status === "waiting-for-peer" ||
    status === "connecting" ||
    status === "awaiting-acceptance" ||
    status === "transferring";

  const routeText =
    connectionMode === "direct"
      ? "Direct P2P"
      : connectionMode === "relay"
        ? "TURN Relay"
        : "Auto (STUN/TURN)";

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
          Session Telemetry
        </h2>
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-mono font-medium ${
            status === "completed"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
              : isLive
                ? "border-blue-500/30 bg-blue-500/10 text-[var(--accent)]"
                : status === "error" || status === "cancelled" || status === "declined"
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-500"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              status === "completed"
                ? "bg-emerald-500"
                : isLive
                  ? "bg-[var(--accent)] animate-pulse"
                  : "bg-[var(--text-muted)]"
            }`}
          />
          {activeLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
            Peer Route
          </span>
          <span className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1 block">
            {routeText}
          </span>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
            Transport
          </span>
          <span className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1 block">
            DTLS · SCTP
          </span>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
            Max Transfer
          </span>
          <span className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1 block tabular-nums">
            {formatBytes(MAX_FILE_SIZE_BYTES)}
          </span>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
            Slice Size
          </span>
          <span className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1 block tabular-nums">
            {formatBytes(CHUNK_SIZE)}
          </span>
        </div>
      </div>
    </div>
  );
}
