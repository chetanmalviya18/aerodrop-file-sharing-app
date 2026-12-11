import { useEffect, useRef, useState, type DragEvent } from "react";
import { formatBytes } from "../../../shared/utils/formatBytes";
import {
  collectEntriesFromDataTransfer,
  type BundleEntry,
  type SelectedTransferPayload,
} from "../domain/bundle";

interface FileDropzoneProps {
  selection: SelectedTransferPayload | null;
  disabled?: boolean;
  validationError: string | null;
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

  return (
    <div className="space-y-3 mb-4">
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
          className={`rounded-xl border border-dashed p-6 text-center transition-colors cursor-pointer ${
            dragging
              ? "border-[var(--accent)] bg-blue-500/5"
              : "border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 hover:border-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/70"
          }`}
        >
          {scanningDrop ? (
            <div className="py-6 text-xs font-mono text-[var(--accent)] animate-pulse">
              Scanning directory tree...
            </div>
          ) : (
            <div className="flex flex-col items-center py-2">
              <div className="h-10 w-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] inline-flex items-center justify-center mb-3">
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
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Drop files or a folder
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1 mb-4">
                ZIP, images, MP3/MP4, folders · Up to 1 GB
              </p>

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="h-8 px-3 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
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
                  className="h-8 px-3 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                >
                  Select Folder
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="h-10 w-10 shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] inline-flex items-center justify-center">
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
                <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                  {displayName}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                    {extBadge}
                  </span>
                  <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                    {formatBytes(selection.totalSize)}
                  </span>
                  {selection.kind === "bundle" && (
                    <span className="text-xs text-[var(--text-muted)]">
                      · {selection.fileCount} files (auto-zipped)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!disabled && (
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear selection"
                className="h-7 px-2 rounded-md text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] border border-transparent hover:border-[var(--border-subtle)] transition-colors shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500"
        >
          {validationError}
        </div>
      )}
    </div>
  );
}
