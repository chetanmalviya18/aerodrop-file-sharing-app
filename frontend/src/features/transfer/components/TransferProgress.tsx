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
    <div className="space-y-3">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent)]" />
            </span>
            <span>
              {isReceiving ? "Receiving stream" : "Sending stream"}
            </span>
          </div>
          <span className="text-sm font-mono font-semibold text-[var(--text-primary)] tabular-nums">
            {percent}%
          </span>
        </div>

        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
          {fileName}
        </p>

        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={
            isReceiving ? "Receiving file progress" : "Sending file progress"
          }
          className="relative w-full h-1.5 bg-[var(--border-subtle)] rounded-full overflow-hidden"
        >
          {percent === 0 ? (
            <div className="h-full w-full bg-[var(--accent)]/60 animate-pulse" />
          ) : (
            <div
              className="h-full bg-[var(--accent)] rounded-full transition-all duration-150"
              style={{ width: `${percent}%` }}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)] text-[11px] font-mono tabular-nums">
          <div>
            <span className="text-[var(--text-muted)] block text-[10px] uppercase tracking-wider">
              Transferred
            </span>
            <span className="text-[var(--text-primary)]">
              {formatBytes(bytesTransferred)} / {formatBytes(totalBytes)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[var(--text-muted)] block text-[10px] uppercase tracking-wider">
              Speed · ETA
            </span>
            <span className="text-[var(--text-primary)]">
              {formatSpeed(speed)} · {formatEta(eta)}
            </span>
          </div>
          {totalChunks > 0 && (
            <div className="col-span-2 flex items-center justify-between text-[var(--text-muted)] pt-1">
              <span>Chunks</span>
              <span>
                {chunksTransferred} / {totalChunks}
              </span>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="w-full h-10 rounded-xl font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-red-500/50 hover:text-red-500 transition-colors"
      >
        {actionLabel}
      </button>
    </div>
  );
}
