import { Link, useLocation, useParams } from "react-router-dom";
import AppShell from "../shared/components/AppShell";
import BrandHeader from "../shared/components/BrandHeader";
import { useWakeLock } from "../shared/hooks/useWakeLock";
import { formatBytes } from "../shared/utils/formatBytes";
import { parseSecretFromHash } from "../features/transfer/infrastructure/ChunkCrypto";
import ConnectionBadge from "../features/transfer/components/ConnectionBadge";
import TransferProgress from "../features/transfer/components/TransferProgress";
import TransferTelemetryCard from "../features/transfer/components/TransferTelemetryCard";
import { usePeerReceiver } from "../features/transfer/hooks/usePeerReceiver";

export default function ReceiverPage() {
  const { id } = useParams();
  const location = useLocation();
  const shareSecret = parseSecretFromHash(location.hash);

  const {
    status,
    statusDetail,
    fileMeta,
    progress,
    connectionMode,
    securityInfo,
    maxFileSizeBytes,
    errorMessage,
    startingDownload,
    showMemoryFallbackWarning,
    acceptDownload,
    declineDownload,
    cancelTransfer,
  } = usePeerReceiver(id, shareSecret);

  const keepScreenAwake =
    status === "connecting" ||
    status === "awaiting-acceptance" ||
    status === "transferring";
  useWakeLock(keepScreenAwake);

  const extBadge = fileMeta
    ? (fileMeta.fileName.split(".").pop()?.slice(0, 5) || "FILE").toUpperCase()
    : "FILE";

  const statusSlot = id ? (
    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
      SESSION #{id.slice(0, 8).toUpperCase()}
    </span>
  ) : undefined;

  return (
    <AppShell
      pageTitle="Incoming Receive"
      statusSlot={statusSlot}
      maxFileSizeBytes={maxFileSizeBytes}
    >
      <div className="space-y-6">
        <section
          aria-label="Incoming transfer workspace"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7"
        >
          <BrandHeader
            kicker="INBOUND WEBRTC STREAM"
            title="Incoming Peer Transfer"
            subtitle="Inspect the incoming payload manifest and stream bytes directly to your device."
          />

          {(status === "connecting" || status === "idle") && (
            <div className="space-y-4">
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-5 space-y-2.5">
                <div className="h-3.5 w-2/3 rounded-sm bg-[var(--border-subtle)] animate-pulse" />
                <div className="h-3 w-1/2 rounded-sm bg-[var(--border-subtle)] animate-pulse" />
                <p className="text-xs font-mono text-[var(--text-muted)] pt-1">
                  Negotiating WebRTC handshake...
                </p>
              </div>
            </div>
          )}

          {status === "awaiting-acceptance" && fileMeta && (
            <div>
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />

              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 sm:p-5 mb-4">
                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent)] inline-flex items-center justify-center">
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
                    <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      Payload Ready
                    </p>
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate mt-0.5">
                      {fileMeta.fileName}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
                        {extBadge}
                      </span>
                      <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                        {formatBytes(fileMeta.fileSize)}
                      </span>
                      <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                        · {fileMeta.totalChunks} chunks
                      </span>
                      {securityInfo && (
                        <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-sm border border-teal-600/30 bg-teal-500/10 text-[var(--status-ok)]">
                          AES-256-GCM · {securityInfo.safetyCode}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {showMemoryFallbackWarning && (
                <div className="mb-4 rounded-md border border-amber-600/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-[var(--status-warn)]">
                  This browser lacks direct-to-disk streaming; payloads over 512 MB
                  may require extra RAM before saving.
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => void acceptDownload()}
                  disabled={startingDownload}
                  className="flex-1 h-11 rounded-md font-semibold text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors disabled:opacity-60"
                >
                  {startingDownload
                    ? "Preparing Disk Stream..."
                    : "Accept & Stream to Disk"}
                </button>
                <button
                  type="button"
                  onClick={declineDownload}
                  className="sm:w-36 h-11 rounded-md font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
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
              <div className="rounded-lg border border-teal-600/30 bg-teal-500/10 p-4 flex items-start gap-3">
                <div className="h-8 w-8 rounded-md bg-teal-500/20 text-[var(--status-ok)] inline-flex items-center justify-center shrink-0">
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
                  className="w-full h-11 rounded-md font-semibold text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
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
              <div className="rounded-lg border border-red-600/30 bg-red-500/10 p-4">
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
                  className="w-full h-10 rounded-md font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                >
                  Back to Workstation
                </button>
              </Link>
            </div>
          )}
        </section>

        <TransferTelemetryCard
          status={status}
          connectionMode={connectionMode}
          securityInfo={securityInfo}
          maxFileSizeBytes={maxFileSizeBytes}
        />
      </div>
    </AppShell>
  );
}
