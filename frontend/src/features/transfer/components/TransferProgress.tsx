import {
  formatBytes,
  formatEta,
  formatSpeed,
} from "../../../shared/utils/formatBytes";
import type { TransferProgressSnapshot } from "../infrastructure/PeerTransferEngine";

interface TransferProgressProps {
  fileName: string;
  direction?: "sending" | "receiving";
  progress: TransferProgressSnapshot | null;
  totalBytesFallback?: number;
  totalChunksFallback?: number;
  onCancel: () => void;
  actionLabel?: string;
}

export default function TransferProgress({
  fileName,
  direction = "sending",
  progress,
  totalBytesFallback = 0,
  totalChunksFallback = 0,
  onCancel,
  actionLabel = "Cancel Transfer",
}: TransferProgressProps) {
  const percent = progress?.percent ?? 0;
  const bytesTransferred = progress?.bytesTransferred ?? 0;
  const totalBytes = progress?.totalBytes || totalBytesFallback;
  const chunksTransferred = progress?.chunksTransferred ?? 0;
  const totalChunks = progress?.totalChunks || totalChunksFallback;
  const speed = progress?.speedBytesPerSec ?? 0;
  const eta = progress?.etaSeconds ?? null;
  const isReceiving = direction === "receiving";

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse" />
              <span>
                {isReceiving ? "Inbound P2P Stream" : "Outbound P2P Stream"}
              </span>
            </div>
            <span className="text-xl font-mono font-semibold text-[var(--text-primary)] tabular-nums">
              {percent}%
            </span>
          </div>

          <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
            {fileName}
          </p>

          {/* Crisp 4px progress rail */}
          <div
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={
              isReceiving ? "Receiving file progress" : "Sending file progress"
            }
            className="relative w-full h-1 bg-[var(--border-subtle)] overflow-hidden"
          >
            {percent === 0 ? (
              <div className="h-full w-full bg-[var(--accent)]/60 animate-pulse" />
            ) : (
              <div
                className="h-full bg-[var(--accent)] transition-all duration-150"
                style={{ width: `${percent}%` }}
              />
            )}
          </div>
        </div>

        {/* Hairline 4-cell telemetry HUD */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-xs font-mono tabular-nums">
          <div className="px-4 py-3">
            <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] block">
              Transferred
            </span>
            <span className="text-[var(--text-primary)] font-medium mt-0.5 block">
              {formatBytes(bytesTransferred)} / {formatBytes(totalBytes)}
            </span>
          </div>
          <div className="px-4 py-3">
            <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] block">
              Throughput
            </span>
            <span className="text-[var(--text-primary)] font-medium mt-0.5 block">
              {formatSpeed(speed)}
            </span>
          </div>
          <div className="px-4 py-3">
            <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] block">
              ETA
            </span>
            <span className="text-[var(--text-primary)] font-medium mt-0.5 block">
              {formatEta(eta)}
            </span>
          </div>
          <div className="px-4 py-3">
            <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] block">
              Chunks
            </span>
            <span className="text-[var(--text-primary)] font-medium mt-0.5 block">
              {totalChunks > 0
                ? `${chunksTransferred} / ${totalChunks}`
                : `${chunksTransferred}`}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="w-full h-10 rounded-md font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-red-500/50 hover:text-[var(--status-err)] transition-colors"
      >
        {actionLabel}
      </button>
    </div>
  );
}
