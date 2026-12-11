import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppShell from "../shared/components/AppShell";
import BrandHeader from "../shared/components/BrandHeader";
import { formatBytes } from "../shared/utils/formatBytes";
import {
  CHUNK_SIZE,
  computeTotalChunks,
} from "../features/transfer/domain/protocol";
import ConnectionBadge from "../features/transfer/components/ConnectionBadge";
import FileDropzone from "../features/transfer/components/FileDropzone";
import PairingCard from "../features/transfer/components/PairingCard";
import SessionActivityCard from "../features/transfer/components/SessionActivityCard";
import TransferProgress from "../features/transfer/components/TransferProgress";
import TransferTelemetryCard from "../features/transfer/components/TransferTelemetryCard";
import { usePeerSender } from "../features/transfer/hooks/usePeerSender";

type HomeMode = "send" | "receive";

function extractJoinIdentifier(rawInput: string): string {
  const trimmed = rawInput.trim();
  const match = trimmed.match(/\/(?:receive|file)\/([^/?#]+)/i);
  if (match?.[1]) {
    return decodeURIComponent(match[1]);
  }
  return trimmed.replace(/\s+/g, "").toUpperCase();
}

export default function SenderPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const mode: HomeMode =
    searchParams.get("mode") === "receive" ? "receive" : "send";

  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  const {
    selection,
    activeFile,
    validationError,
    isPackaging,
    packagingProgress,
    status,
    statusDetail,
    roomInfo,
    progress,
    connectionMode,
    errorMessage,
    selectFiles,
    selectDroppedEntries,
    clearSelection,
    startSharing,
    cancelTransfer,
    reset,
  } = usePeerSender();

  const setMode = (nextMode: HomeMode) => {
    if (nextMode === "receive") {
      setSearchParams({ mode: "receive" }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const handleJoinByCode = (e: FormEvent) => {
    e.preventDefault();
    const identifier = extractJoinIdentifier(codeInput);
    if (identifier.length < 4) {
      setCodeError(
        "Enter a 6-character pairing code or paste an AeroDrop share link.",
      );
      return;
    }
    setCodeError(null);
    navigate(`/receive/${encodeURIComponent(identifier)}`);
  };

  const isSessionActive = status !== "idle" || isPackaging;

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Transfer Dashboard
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
          Send or receive files and folders directly peer-to-peer with zero server storage.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section
          aria-label="Active transfer workspace"
          className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm"
        >
          <BrandHeader
            title={
              mode === "receive" && !isSessionActive
                ? "Join Transfer Session"
                : "Active Transfer"
            }
            subtitle={
              mode === "receive" && !isSessionActive
                ? "Enter a 6-character pairing code or paste a transfer link."
                : "Select files or a folder up to 1 GB to stream directly to a peer."
            }
          />

          {!isSessionActive && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] mb-5">
              <button
                type="button"
                onClick={() => setMode("send")}
                className={`h-9 rounded-lg text-xs font-medium transition-colors ${
                  mode === "send"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Send Files / Folder
              </button>
              <button
                type="button"
                onClick={() => setMode("receive")}
                className={`h-9 rounded-lg text-xs font-medium transition-colors ${
                  mode === "receive"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Receive File / Link
              </button>
            </div>
          )}

          {mode === "receive" && !isSessionActive ? (
            <form onSubmit={handleJoinByCode} className="space-y-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4">
                <label
                  htmlFor="pairing-code-input"
                  className="block text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-2"
                >
                  Pairing Code or Share URL
                </label>
                <input
                  id="pairing-code-input"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="ABC234 or http://.../receive/..."
                  className="w-full text-center text-base sm:text-lg font-mono font-semibold tracking-wider rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 px-4 text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/50 focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                />
              </div>

              {codeError && (
                <p className="text-xs font-medium text-red-500">{codeError}</p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl font-medium text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
              >
                Connect to Sender
              </button>
            </form>
          ) : isPackaging ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Packaging archive locally...
                  </span>
                  <span className="text-xs font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {packagingProgress?.percent ?? 0}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[var(--border-subtle)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] rounded-full transition-all duration-150"
                    style={{ width: `${packagingProgress?.percent ?? 0}%` }}
                  />
                </div>
                <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                  {packagingProgress?.currentFile ?? "Preparing files..."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void cancelTransfer()}
                className="w-full h-10 rounded-xl font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-red-500/50 hover:text-red-500 transition-colors"
              >
                Cancel Packaging
              </button>
            </div>
          ) : status === "idle" ? (
            <div>
              <FileDropzone
                selection={selection}
                validationError={validationError}
                onSelectFiles={selectFiles}
                onSelectDropped={selectDroppedEntries}
                onClear={clearSelection}
              />

              <button
                type="button"
                onClick={() => void startSharing()}
                disabled={!selection}
                className={`w-full h-11 rounded-xl font-medium text-sm transition-colors ${
                  !selection
                    ? "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed"
                    : "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
                }`}
              >
                {selection?.kind === "bundle"
                  ? "Package & Create Link"
                  : "Create Transfer Link"}
              </button>
            </div>
          ) : status === "waiting-for-peer" ||
            status === "connecting" ||
            status === "awaiting-acceptance" ? (
            <div>
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />

              {activeFile && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-3 py-2 flex items-center justify-between gap-2 mb-3 text-xs">
                  <span className="font-medium text-[var(--text-primary)] truncate">
                    {activeFile.name}
                  </span>
                  <span className="font-mono text-[var(--text-muted)] shrink-0 tabular-nums">
                    {formatBytes(activeFile.size)}
                  </span>
                </div>
              )}

              {roomInfo && (
                <PairingCard roomId={roomInfo.roomId} code={roomInfo.code} />
              )}

              <button
                type="button"
                onClick={() => void cancelTransfer()}
                className="w-full h-10 rounded-xl font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-red-500/50 hover:text-red-500 transition-colors"
              >
                Cancel Session
              </button>
            </div>
          ) : status === "transferring" ? (
            <div>
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />
              <TransferProgress
                fileName={activeFile?.name ?? "File"}
                direction="sending"
                progress={progress}
                totalBytesFallback={activeFile?.size}
                totalChunksFallback={
                  activeFile
                    ? computeTotalChunks(activeFile.size, CHUNK_SIZE)
                    : 0
                }
                onCancel={() => void cancelTransfer()}
              />
            </div>
          ) : status === "completed" ? (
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
                    Transfer Complete
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 break-words">
                    {activeFile?.name} delivered directly to peer.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={reset}
                className="w-full h-11 rounded-xl font-medium text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
              >
                Send Another File or Folder
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {status === "declined"
                    ? "Transfer Declined"
                    : status === "cancelled"
                      ? "Transfer Cancelled"
                      : "Transfer Interrupted"}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {errorMessage ||
                    statusDetail ||
                    "The transfer session ended."}
                </p>
              </div>
              <button
                type="button"
                onClick={reset}
                className="w-full h-10 rounded-xl font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                Start Over
              </button>
            </div>
          )}
        </section>

        <aside
          aria-label="Transfer telemetry and session activity"
          className="lg:col-span-5 space-y-5"
        >
          <TransferTelemetryCard
            status={status}
            connectionMode={connectionMode}
            isPackaging={isPackaging}
          />
          <SessionActivityCard />
        </aside>
      </div>
    </AppShell>
  );
}
