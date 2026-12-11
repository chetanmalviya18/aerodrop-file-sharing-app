import { useEffect, useRef, useState, type DragEvent } from "react";
import { motion } from "framer-motion";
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

function getFileStyle(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (["pdf"].includes(ext)) return "bg-red-50 text-red-600 border-red-100";
  if (["mp4", "mov", "avi", "mkv"].includes(ext))
    return "bg-purple-50 text-purple-600 border-purple-100";
  if (["mp3", "wav", "aac", "ogg", "flac"].includes(ext))
    return "bg-pink-50 text-pink-600 border-pink-100";
  if (["png", "jpg", "jpeg", "svg", "webp"].includes(ext))
    return "bg-emerald-50 text-emerald-600 border-emerald-100";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext))
    return "bg-amber-50 text-amber-600 border-amber-100";
  return "bg-blue-50 text-blue-600 border-blue-100";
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

  return (
    <div>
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

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => void handleDrop(e)}
        onClick={() => {
          if (!disabled && !selection) {
            fileInputRef.current?.click();
          }
        }}
        className={`relative border-2 border-dashed rounded-[2rem] p-6 sm:p-7 text-center transition-all duration-200 mb-4 ${
          dragging
            ? "border-blue-500 bg-blue-50/60"
            : selection
              ? "border-transparent"
              : "border-gray-200 hover:border-blue-300 hover:bg-gray-50/70 cursor-pointer"
        }`}
      >
        {scanningDrop ? (
          <div className="py-8 text-sm font-semibold text-blue-600 animate-pulse">
            Scanning folder contents...
          </div>
        ) : !selection ? (
          <div className="flex flex-col items-center py-2">
            <div className="w-14 h-14 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mb-3">
              <svg
                className="w-7 h-7"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
            </div>
            <p className="text-base font-semibold text-gray-700">
              Drop files or a folder here
            </p>
            <p className="text-xs text-gray-400 mt-1 mb-4">
              Files, folders, ZIP, images, MP3/MP4 • Up to 1 GB
            </p>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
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
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition-colors"
              >
                Select Folder
              </button>
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className="flex flex-col items-center"
          >
            <div
              className={`relative w-full max-w-[270px] mx-auto border-2 rounded-[1.5rem] p-5 ${getFileStyle(displayName)} shadow-sm`}
            >
              <div className="absolute -top-3 -right-3 w-12 h-12 bg-white rounded-xl shadow-md flex items-center justify-center border border-gray-100 transform rotate-12">
                <span className="font-black uppercase tracking-wider text-[10px] text-gray-800">
                  {selection.kind === "bundle"
                    ? "ZIP"
                    : displayName.split(".").pop()?.slice(0, 4) || "FILE"}
                </span>
              </div>

              <div className="w-14 h-14 bg-white/70 rounded-xl flex items-center justify-center mx-auto mb-3 border border-white/50">
                <svg
                  className="w-7 h-7"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  {selection.kind === "bundle" ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  )}
                </svg>
              </div>
              <p className="text-sm font-bold text-gray-900 truncate px-2">
                {displayName}
              </p>
              <div className="flex flex-col items-center gap-1.5 mt-2">
                <span className="text-[11px] font-bold text-gray-600 bg-white/75 px-3 py-1 rounded-full">
                  {selection.kind === "bundle"
                    ? `${selection.fileCount} files • ${formatBytes(selection.totalSize)}`
                    : `${formatBytes(selection.totalSize)} • Ready to Stream`}
                </span>
                {selection.kind === "bundle" && (
                  <span className="text-[10px] font-semibold text-gray-500">
                    Zipped directly in browser before P2P send
                  </span>
                )}
              </div>
            </div>

            {!disabled && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClear();
                }}
                className="mt-3 text-xs font-semibold text-gray-500 hover:text-gray-800 underline"
              >
                Choose different files or folder
              </button>
            )}
          </motion.div>
        )}
      </div>

      {validationError && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700 text-center"
        >
          {validationError}
        </div>
      )}
    </div>
  );
}
