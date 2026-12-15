import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppShell from "../shared/components/AppShell";
import BrandHeader from "../shared/components/BrandHeader";
import { useWakeLock } from "../shared/hooks/useWakeLock";
import { formatBytes } from "../shared/utils/formatBytes";
import { formatLimitLabel } from "../features/transfer/domain/protocol";
import { parseSecretFromHash } from "../features/transfer/infrastructure/ChunkCrypto";
import ConnectionBadge from "../features/transfer/components/ConnectionBadge";
import FileDropzone from "../features/transfer/components/FileDropzone";
import PairingCard from "../features/transfer/components/PairingCard";
import SessionActivityCard from "../features/transfer/components/SessionActivityCard";
import TransferProgress from "../features/transfer/components/TransferProgress";
import { usePeerSender } from "../features/transfer/hooks/usePeerSender";

type WorkstationMode = "send" | "receive" | "activity";

function extractJoinTarget(rawInput: string): {
  identifier: string;
  shareSecret: string | null;
} {
  const trimmed = rawInput.trim();
  const match = trimmed.match(/\/(?:receive|file)\/([^/?#]+)/i);
  const shareSecret = parseSecretFromHash(trimmed);
  if (match?.[1]) {
    return {
      identifier: decodeURIComponent(match[1]),
      shareSecret,
    };
  }
  return {
    identifier: trimmed.replace(/\s+/g, "").toUpperCase(),
    shareSecret: null,
  };
}

export default function SenderPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawMode = searchParams.get("mode");
  const mode: WorkstationMode =
    rawMode === "receive"
      ? "receive"
      : rawMode === "activity"
        ? "activity"
        : "send";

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
    securityInfo,
    maxFileSizeBytes,
    errorMessage,
    selectFiles,
    selectDroppedEntries,
    clearSelection,
    startSharing,
    cancelTransfer,
    reset,
  } = usePeerSender();

  const handleJoinByCode = (e: FormEvent) => {
    e.preventDefault();
    const target = extractJoinTarget(codeInput);
    if (target.identifier.length < 4) {
      setCodeError("Enter a 6-character pairing code or paste a share link.");
      return;
    }
    setCodeError(null);
    const hashSuffix = target.shareSecret
      ? `#k=${encodeURIComponent(target.shareSecret)}`
      : "";
    navigate(`/receive/${encodeURIComponent(target.identifier)}${hashSuffix}`);
  };

  const isSessionActive = status !== "idle" || isPackaging;
  const keepScreenAwake =
    isPackaging ||
    status === "waiting-for-peer" ||
    status === "connecting" ||
    status === "awaiting-acceptance" ||
    status === "transferring";
  useWakeLock(keepScreenAwake);

  const pageTitle =
    mode === "activity"
      ? "Activity"
      : mode === "receive" && !isSessionActive
        ? "Receive"
        : "Send";

  const statusSlot = roomInfo ? (
    <span className="text-[11px] font-mono font-medium text-[var(--accent)]">
      Code #{roomInfo.code}
    </span>
  ) : undefined;

  return (
    <AppShell
      pageTitle={pageTitle}
      statusSlot={statusSlot}
      maxFileSizeBytes={maxFileSizeBytes}
    >
      {mode === "activity" ? (
        <div className="space-y-5">
          {isSessionActive && (
            <div className="rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                A transfer is currently active in this tab.
              </p>
              <button
                type="button"
                onClick={() => setSearchParams({}, { replace: true })}
                className="h-8 px-3 rounded-md text-xs font-semibold bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors"
              >
                Back to Transfer
              </button>
            </div>
          )}

          <SessionActivityCard />
        </div>
      ) : (
        <section
          aria-label="Transfer workspace"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7"
        >
          <BrandHeader
            title={
              mode === "receive" && !isSessionActive
                ? "Receive Files"
                : "Send Files or Folders"
            }
            subtitle={
              mode === "receive" && !isSessionActive
                ? "Enter a 6-character pairing code or paste a share link."
                : `Choose files or a folder up to ${formatLimitLabel(maxFileSizeBytes)} to share directly.`
            }
          />

          {mode === "receive" && !isSessionActive ? (
            <form onSubmit={handleJoinByCode} className="space-y-4">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 sm:p-5">
                <label
                  htmlFor="pairing-code-input"
                  className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] mb-2"
                >
                  Pairing Code or Share Link
                </label>
                <input
                  id="pairing-code-input"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="ABC234 or share URL"
                  className="w-full text-center text-base sm:text-lg font-mono font-semibold tracking-wider rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 px-4 text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                />
              </div>

              {codeError && (
                <p className="text-xs font-medium text-[var(--status-err)]">
                  {codeError}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-md font-semibold text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
              >
                Connect
              </button>
            </form>
          ) : isPackaging ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Preparing files...
                  </span>
                  <span className="text-sm font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {packagingProgress?.percent ?? 0}%
                  </span>
                </div>
                <div className="w-full h-1 bg-[var(--border-subtle)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-150"
                    style={{ width: `${packagingProgress?.percent ?? 0}%` }}
                  />
                </div>
                <p className="text-xs font-mono text-[var(--text-muted)] truncate">
                  {packagingProgress?.currentFile ?? "Scanning files..."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void cancelTransfer()}
                className="w-full h-10 rounded-md font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-red-500/50 hover:text-[var(--status-err)] transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : status === "idle" ? (
            <div>
              <FileDropzone
                selection={selection}
                validationError={validationError}
                maxFileSizeBytes={maxFileSizeBytes}
                onSelectFiles={selectFiles}
                onSelectDropped={selectDroppedEntries}
                onClear={clearSelection}
              />

              <button
                type="button"
                onClick={() => void startSharing()}
                disabled={!selection}
                className={`w-full h-11 rounded-md font-semibold text-sm transition-colors ${
                  !selection
                    ? "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed"
                    : "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
                }`}
              >
                {selection?.kind === "bundle"
                  ? "Package & Create Link"
                  : "Create Share Link"}
              </button>
            </div>
          ) : status === "waiting-for-peer" ||
            status === "connecting" ||
            status === "awaiting-acceptance" ? (
            <div>
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />

              {activeFile && (
                <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-3.5 py-2.5 flex items-center justify-between gap-3 mb-4 text-xs">
                  <span className="font-medium text-[var(--text-primary)] truncate">
                    {activeFile.name}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {securityInfo && (
                      <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded-sm border border-teal-600/30 bg-teal-500/10 text-[var(--status-ok)]">
                        Encrypted · {securityInfo.safetyCode}
                      </span>
                    )}
                    <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                      {formatBytes(activeFile.size)}
                    </span>
                  </div>
                </div>
              )}

              {roomInfo && (
                <PairingCard
                  roomId={roomInfo.roomId}
                  code={roomInfo.code}
                  shareSecret={roomInfo.shareSecret}
                />
              )}

              <button
                type="button"
                onClick={() => void cancelTransfer()}
                className="w-full h-10 rounded-md font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-red-500/50 hover:text-[var(--status-err)] transition-colors"
              >
                Cancel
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
                onCancel={() => void cancelTransfer()}
              />
            </div>
          ) : status === "completed" ? (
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
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Sent Successfully
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 break-words">
                    {activeFile?.name} was delivered directly to the receiver.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={reset}
                className="w-full h-11 rounded-md font-semibold text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
              >
                Send Another File
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg border border-amber-600/30 bg-amber-500/10 p-4">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {status === "declined"
                    ? "Transfer Declined"
                    : status === "cancelled"
                      ? "Transfer Cancelled"
                      : "Transfer Failed"}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {errorMessage || statusDetail || "The session ended."}
                </p>
              </div>
              <button
                type="button"
                onClick={reset}
                className="w-full h-10 rounded-md font-medium text-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                Start Over
              </button>
            </div>
          )}
        </section>
      )}
    </AppShell>
  );
}
