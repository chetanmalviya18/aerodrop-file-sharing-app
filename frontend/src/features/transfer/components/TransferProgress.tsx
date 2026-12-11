import {
  formatBytes,
  formatEta,
  formatSpeed,
} from "../../../shared/utils/formatBytes";
import type { TransferProgressSnapshot } from "../infrastructure/PeerTransferEngine";

interface TransferProgressProps {
  fileName: string;
  progress: TransferProgressSnapshot | null;
  onCancel: () => void;
  actionLabel?: string;
}

export default function TransferProgress({
  fileName,
  progress,
  onCancel,
  actionLabel = "Cancel Transfer",
}: TransferProgressProps) {
  const percent = progress?.percent ?? 0;
  const bytesTransferred = progress?.bytesTransferred ?? 0;
  const totalBytes = progress?.totalBytes ?? 0;
  const speed = progress?.speedBytesPerSec ?? 0;
  const eta = progress?.etaSeconds ?? null;

  return (
    <div className="space-y-4">
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="text-sm font-bold text-gray-900 truncate">{fileName}</p>
          <span className="text-sm font-extrabold text-blue-600">
            {percent}%
          </span>
        </div>

        <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-3">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-150"
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] font-medium text-gray-500">
          <span>
            {formatBytes(bytesTransferred)} / {formatBytes(totalBytes)}
          </span>
          <span>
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
