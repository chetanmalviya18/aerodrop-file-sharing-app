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
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600" />
            </span>
            <span>
              {isReceiving ? "Receiving file stream..." : "Sending file stream..."}
            </span>
          </div>
          <span className="text-sm font-extrabold text-blue-600 tabular-nums">
            {percent}%
          </span>
        </div>

        <p className="text-sm font-bold text-gray-900 truncate mb-2.5 text-left">
          {fileName}
        </p>

        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={isReceiving ? "Receiving file progress" : "Sending file progress"}
          className="relative w-full h-3.5 bg-gray-200 rounded-full overflow-hidden mb-3"
        >
          {percent === 0 ? (
            <div className="h-full w-full bg-gradient-to-r from-blue-200 via-blue-400 to-blue-200 animate-pulse" />
          ) : (
            <div
              className="relative h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full transition-all duration-150"
              style={{ width: `${percent}%` }}
            >
              {percent < 100 && (
                <div className="absolute inset-0 bg-white/25 animate-pulse" />
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-medium text-gray-500">
          <span className="tabular-nums">
            {formatBytes(bytesTransferred)} / {formatBytes(totalBytes)}
            {totalChunks > 0 ? ` (${chunksTransferred}/${totalChunks} chunks)` : ""}
          </span>
          <span className="tabular-nums">
            {formatSpeed(speed)} • ETA {formatEta(eta)}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="w-full py-3.5 rounded-2xl font-bold text-sm text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors"
      >
        {actionLabel}
      </button>
    </div>
  );
}
