import { useState, type DragEvent } from "react";
import { motion } from "framer-motion";
import { formatBytes } from "../../../shared/utils/formatBytes";

interface FileDropzoneProps {
  file: File | null;
  disabled?: boolean;
  validationError: string | null;
  onSelectFile: (file: File | null) => void;
}

function getFileStyle(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (["pdf"].includes(ext)) return "bg-red-50 text-red-600 border-red-100";
  if (["mp4", "mov", "avi", "mkv"].includes(ext))
    return "bg-purple-50 text-purple-600 border-purple-100";
  if (["png", "jpg", "jpeg", "svg", "webp"].includes(ext))
    return "bg-emerald-50 text-emerald-600 border-emerald-100";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext))
    return "bg-amber-50 text-amber-600 border-amber-100";
  return "bg-blue-50 text-blue-600 border-blue-100";
}

export default function FileDropzone({
  file,
  disabled = false,
  validationError,
  onSelectFile,
}: FileDropzoneProps) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0] ?? null;
    onSelectFile(dropped);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-[2rem] p-6 sm:p-8 text-center transition-all duration-200 mb-4 ${
          dragging
            ? "border-blue-500 bg-blue-50/60"
            : file
              ? "border-transparent"
              : "border-gray-200 hover:border-blue-300 hover:bg-gray-50/70"
        }`}
      >
        <input
          type="file"
          aria-label="Choose file to send peer-to-peer"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          onChange={(e) => onSelectFile(e.target.files?.[0] ?? null)}
          disabled={disabled}
        />

        {!file ? (
          <div className="flex flex-col items-center pointer-events-none py-4">
            <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8"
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
              Drop a file or click to select
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Up to 1 GB • Direct P2P (Zero Server Storage)
            </p>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className="flex flex-col items-center pointer-events-none"
          >
            <div
              className={`relative w-full max-w-[260px] mx-auto border-2 rounded-[1.5rem] p-5 ${getFileStyle(file.name)} shadow-sm`}
            >
              <div className="absolute -top-3 -right-3 w-12 h-12 bg-white rounded-xl shadow-md flex items-center justify-center border border-gray-100 transform rotate-12">
                <span className="font-black uppercase tracking-wider text-[10px] text-gray-800">
                  {file.name.split(".").pop()?.slice(0, 4) || "FILE"}
                </span>
              </div>

              <div className="w-14 h-14 bg-white/70 rounded-xl flex items-center justify-center mx-auto mb-3 border border-white/50">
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
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <p className="text-sm font-bold text-gray-900 truncate px-2">
                {file.name}
              </p>
              <div className="flex items-center justify-center mt-2">
                <span className="text-[11px] font-bold text-gray-600 bg-white/75 px-3 py-1 rounded-full">
                  {formatBytes(file.size)} • Ready to Stream
                </span>
              </div>
            </div>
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
