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
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Link Telemetry
        </span>
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium ${
            status === "completed"
              ? "text-[var(--status-ok)]"
              : isLive
                ? "text-[var(--accent)]"
                : status === "error" ||
                    status === "cancelled" ||
                    status === "declined"
                  ? "text-[var(--status-warn)]"
                  : "text-[var(--text-secondary)]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              status === "completed"
                ? "bg-[var(--status-ok)]"
                : isLive
                  ? "bg-[var(--accent)] animate-pulse"
                  : "bg-[var(--text-muted)]"
            }`}
          />
          {activeLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        <div className="px-4 py-3">
          <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] block">
            Peer Route
          </span>
          <span className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1 block">
            {routeText}
          </span>
        </div>
        <div className="px-4 py-3">
          <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] block">
            Transport
          </span>
          <span className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1 block">
            DTLS · SCTP
          </span>
        </div>
        <div className="px-4 py-3">
          <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] block">
            Payload Limit
          </span>
          <span className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1 block tabular-nums">
            {formatBytes(MAX_FILE_SIZE_BYTES)}
          </span>
        </div>
        <div className="px-4 py-3">
          <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] block">
            Slice Frame
          </span>
          <span className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1 block tabular-nums">
            {formatBytes(CHUNK_SIZE)}
          </span>
        </div>
      </div>
    </div>
  );
}
