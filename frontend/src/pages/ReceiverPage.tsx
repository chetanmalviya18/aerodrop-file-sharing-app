import { Link, useParams } from "react-router-dom";
import AppShell from "../shared/components/AppShell";
import BrandHeader from "../shared/components/BrandHeader";
import { formatBytes } from "../shared/utils/formatBytes";
import ConnectionBadge from "../features/transfer/components/ConnectionBadge";
import SessionActivityCard from "../features/transfer/components/SessionActivityCard";
import TransferProgress from "../features/transfer/components/TransferProgress";
import TransferTelemetryCard from "../features/transfer/components/TransferTelemetryCard";
import { usePeerReceiver } from "../features/transfer/hooks/usePeerReceiver";

export default function ReceiverPage() {
  const { id } = useParams();
  const {
    status,
    statusDetail,
    fileMeta,
    progress,
    connectionMode,
    errorMessage,
    startingDownload,
    showMemoryFallbackWarning,
    acceptDownload,
    declineDownload,
    cancelTransfer,
  } = usePeerReceiver(id);

  const extBadge = fileMeta
    ? (fileMeta.fileName.split(".").pop()?.slice(0, 5) || "FILE").toUpperCase()
    : "FILE";

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Receive Workspace
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
          Inspect incoming file metadata and stream directly to your device.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section
          aria-label="Incoming transfer workspace"
          className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm"
        >
          <BrandHeader
            title="Incoming Peer Transfer"
            subtitle="Encrypted browser-to-browser transfer session."
          />

          {(status === "connecting" || status === "idle") && (
            <div className="space-y-3">
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-5 space-y-2.5">
                <div className="h-4 w-2/3 rounded bg-[var(--border-subtle)] animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-[var(--border-subtle)] animate-pulse" />
                <p className="text-xs text-[var(--text-muted)] pt-1">
                  Negotiating direct peer connection...
                </p>
              </div>
            </div>
          )}

          {status === "awaiting-acceptance" && fileMeta && (
            <div>
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 mb-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] inline-flex items-center justify-center">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {fileMeta.fileName}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                        {extBadge}
                      </span>
                      <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                        {formatBytes(fileMeta.fileSize)}
                      </span>
                      <span className="text-xs font-mono text-[var(--text-muted)]">
                        · {fileMeta.totalChunks} chunks
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {showMemoryFallbackWarning && (
                <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-500">
                  Your browser lacks direct-to-disk streaming; files over 512 MB
                  may use significant memory.
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => void acceptDownload()}
                  disabled={startingDownload}
                  className="w-full h-11 rounded-xl font-medium text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors disabled:opacity-60"
                >
                  {startingDownload
                    ? "Preparing Disk Stream..."
                    : "Accept & Download"}
                </button>
                <button
                  type="button"
                  onClick={declineDownload}
                  className="w-full h-10 rounded-xl font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Decline
                </button>
              </div>
            </div>
          )}

          {status === "transferring" && (
            <div>
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />
              <TransferProgress
                fileName={fileMeta?.fileName ?? "Incoming file"}
                direction="receiving"
                progress={progress}
                totalBytesFallback={fileMeta?.fileSize}
                totalChunksFallback={fileMeta?.totalChunks}
                onCancel={() => void cancelTransfer()}
                actionLabel="Cancel Download"
              />
            </div>
          )}

          {status === "completed" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-start gap-3">
                <div className="h-8 w-8 rounded-lg bg-emerald-500/20 text-emerald-500 inline-flex items-center justify-center shrink-0">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Download Complete
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 break-words">
                    {fileMeta?.fileName} ({formatBytes(fileMeta?.fileSize ?? 0)})
                    received directly from sender.
                  </p>
                </div>
              </div>

              <Link to="/" className="block">
                <button
                  type="button"
                  className="w-full h-11 rounded-xl font-medium text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
                >
                  Send a File or Folder
                </button>
              </Link>
            </div>
          )}

          {(status === "error" ||
            status === "cancelled" ||
            status === "declined") && (
            <div className="space-y-4">
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {status === "declined"
                    ? "Transfer Declined"
                    : status === "cancelled"
                      ? "Transfer Cancelled"
                      : "Session Unavailable"}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {errorMessage ||
                    statusDetail ||
                    "This transfer room expired, is full, or the sender disconnected."}
                </p>
              </div>
              <Link to="/" className="block">
                <button
                  type="button"
                  className="w-full h-10 rounded-xl font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                >
                  Back to Transfer Dashboard
                </button>
              </Link>
            </div>
          )}
        </section>

        <aside
          aria-label="Receive telemetry and session activity"
          className="lg:col-span-5 space-y-5"
        >
          <TransferTelemetryCard
            status={status}
            connectionMode={connectionMode}
          />
          <SessionActivityCard />
        </aside>
      </div>
    </AppShell>
  );
}
