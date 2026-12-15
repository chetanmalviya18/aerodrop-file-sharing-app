import { useEffect, useRef, useState, type DragEvent } from "react";
import { formatBytes } from "../../../shared/utils/formatBytes";
import {
  MAX_FILE_SIZE_BYTES,
  formatLimitLabel,
} from "../domain/protocol";
import {
  collectEntriesFromDataTransfer,
  type BundleEntry,
  type SelectedTransferPayload,
} from "../domain/bundle";

interface FileDropzoneProps {
  selection: SelectedTransferPayload | null;
  disabled?: boolean;
  validationError: string | null;
  maxFileSizeBytes?: number;
  onSelectFiles: (files: File[], fromFolderInput: boolean) => void;
  onSelectDropped: (
    entries: BundleEntry[],
    options?: { forceBundle?: boolean; archiveNameHint?: string | null },
  ) => void;
  onClear: () => void;
}

export default function FileDropzone({
  selection,
  disabled = false,
  validationError,
  maxFileSizeBytes = MAX_FILE_SIZE_BYTES,
  onSelectFiles,
  onSelectDropped,
  onClear,
}: FileDropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const [scanningDrop, setScanningDrop] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.webkitdirectory = true;
      folderInputRef.current.setAttribute("directory", "");
    }
  }, []);

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;

    setScanningDrop(true);
    try {
      const dropped = await collectEntriesFromDataTransfer(e.dataTransfer);
      onSelectDropped(dropped.entries, {
        forceBundle: dropped.hasDirectory,
        archiveNameHint: dropped.rootFolderName,
      });
    } finally {
      setScanningDrop(false);
    }
  };

  const displayName =
    selection?.kind === "single"
      ? selection.displayName
      : selection?.kind === "bundle"
        ? selection.archiveName
        : "";

  const extBadge =
    selection?.kind === "bundle"
      ? "ZIP"
      : (displayName.split(".").pop()?.slice(0, 5) || "FILE").toUpperCase();

  const cornerClass = dragging
    ? "border-[var(--accent)]"
    : "border-[var(--border-strong)]";

  return (
    <div className="space-y-3 mb-5">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        aria-label="Choose files to send peer-to-peer"
        className="hidden"
        onChange={(e) => {
          onSelectFiles(Array.from(e.target.files ?? []), false);
          e.target.value = "";
        }}
        disabled={disabled}
      />

      <input
        ref={folderInputRef}
        type="file"
        multiple
        aria-label="Choose folder to send peer-to-peer"
        className="hidden"
        onChange={(e) => {
          onSelectFiles(Array.from(e.target.files ?? []), true);
          e.target.value = "";
        }}
        disabled={disabled}
      />

      {!selection ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => void handleDrop(e)}
          onClick={() => {
            if (!disabled) fileInputRef.current?.click();
          }}
          className={`relative rounded-lg border p-7 sm:p-10 text-center transition-colors cursor-pointer ${
            dragging
              ? "border-[var(--accent)] bg-[var(--accent-soft)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]/40"
          }`}
        >
          {/* Technical corner crosshairs */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 transition-colors ${cornerClass}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 transition-colors ${cornerClass}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 transition-colors ${cornerClass}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 transition-colors ${cornerClass}`}
          />

          {scanningDrop ? (
            <div className="py-8 text-xs font-mono text-[var(--accent)] animate-pulse">
              INDEXING DIRECTORY TREE...
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="h-10 w-10 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] inline-flex items-center justify-center mb-3.5">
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
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                  />
                </svg>
              </div>

              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Drop payload or select from device
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1 mb-5">
                Any file type, multi-file selection, or full folders ·{" "}
                {formatLimitLabel(maxFileSizeBytes)} limit
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="h-9 px-4 rounded-md text-xs font-semibold border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                >
                  Select Files
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    folderInputRef.current?.click();
                  }}
                  className="h-9 px-4 rounded-md text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                >
                  Select Folder
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="h-10 w-10 shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent)] inline-flex items-center justify-center">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  viewBox="0 0 24 24"
                >
                  {selection.kind === "bundle" ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                  )}
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Staged Payload
                </p>
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate mt-0.5">
                  {displayName}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
                    {extBadge}
                  </span>
                  <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                    {formatBytes(selection.totalSize)}
                  </span>
                  {selection.kind === "bundle" && (
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      · {selection.fileCount} items (auto-zipped)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!disabled && (
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear staged payload"
                className="h-8 px-2.5 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors shrink-0"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="rounded-md border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-[var(--status-err)]"
        >
          {validationError}
        </div>
      )}
    </div>
  );
}
