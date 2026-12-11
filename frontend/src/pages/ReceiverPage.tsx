import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import BrandHeader from "../shared/components/BrandHeader";
import { formatBytes } from "../shared/utils/formatBytes";
import ConnectionBadge from "../features/transfer/components/ConnectionBadge";
import TransferProgress from "../features/transfer/components/TransferProgress";
import { usePeerReceiver } from "../features/transfer/hooks/usePeerReceiver";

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-teal-50 flex items-center justify-center p-4 sm:p-6 font-sans overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[440px] bg-white/85 backdrop-blur-xl p-8 sm:p-10 rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] border border-white text-center"
      >
        <BrandHeader
          compact
          subtitle="Direct encrypted peer-to-peer receive session."
        />

          {(status === "connecting" || status === "idle") && (
            <motion.div
              key="receiver-connecting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15 }}
              className="py-6"
            >
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />
              <div className="w-20 h-24 bg-gray-100 rounded-2xl mx-auto mb-4 animate-pulse" />
              <p className="text-sm font-semibold text-gray-700">
                Connecting to sender...
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Exchanging WebRTC keys without server storage
              </p>
            </motion.div>
          )}

          {status === "awaiting-acceptance" && fileMeta && (
            <motion.div
              key="receiver-consent"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
            >
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />

              <div
                className={`relative border-2 rounded-[2rem] p-6 mb-5 ${getFileStyle(fileMeta.fileName)} shadow-sm`}
              >
                <div className="absolute -top-3.5 -right-3.5 w-14 h-14 bg-white rounded-2xl shadow-md flex items-center justify-center border border-gray-100 transform rotate-12">
                  <span className="font-black uppercase tracking-wider text-xs text-gray-800">
                    {fileMeta.fileName.split(".").pop()?.slice(0, 4) || "FILE"}
                  </span>
                </div>

                <div className="w-14 h-14 bg-white/70 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-white/50">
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
                      d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                    />
                  </svg>
                </div>

                <p className="text-base font-bold text-gray-900 truncate px-2">
                  {fileMeta.fileName}
                </p>
                <div className="flex items-center justify-center mt-2">
                  <span className="text-xs font-bold text-gray-700 bg-white/75 px-3 py-1 rounded-full">
                    {formatBytes(fileMeta.fileSize)}
                  </span>
                </div>
              </div>

              {showMemoryFallbackWarning && (
                <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-800">
                  Your browser does not support direct-to-disk streaming; files
                  over 512 MB may use significant browser RAM.
                </div>
              )}

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => void acceptDownload()}
                  disabled={startingDownload}
                  className="w-full py-4 rounded-2xl font-bold text-[15px] bg-blue-600 hover:bg-blue-700 text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)] transition-colors disabled:bg-blue-400"
                >
                  {startingDownload ? "Preparing Disk Stream..." : "Accept & Download"}
                </button>
                <button
                  type="button"
                  onClick={declineDownload}
                  className="w-full py-3 rounded-2xl font-bold text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  Decline
                </button>
              </div>
            </motion.div>
          )}

          {status === "transferring" && (
            <motion.div
              key="receiver-transferring"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.12 }}
              className="text-left"
            >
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
            </motion.div>
          )}

          {status === "completed" && (
            <motion.div
              key="receiver-completed"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <svg
                  className="w-10 h-10 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Download Complete!
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                {fileMeta?.fileName} ({formatBytes(fileMeta?.fileSize ?? 0)})
                received directly from sender.
              </p>
              <Link to="/">
                <button
                  type="button"
                  className="w-full py-4 rounded-2xl font-bold text-[15px] bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                >
                  Send a File
                </button>
              </Link>
            </motion.div>
          )}

          {(status === "error" ||
            status === "cancelled" ||
            status === "declined") && (
            <motion.div
              key="receiver-ended"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="w-16 h-16 bg-red-50 border border-red-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-red-500">!</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {status === "declined"
                  ? "Transfer Declined"
                  : status === "cancelled"
                    ? "Transfer Cancelled"
                    : "Session Unavailable"}
              </h3>
              <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                {errorMessage ||
                  statusDetail ||
                  "This transfer room expired, is full, or the sender disconnected."}
              </p>
              <Link to="/">
                <button
                  type="button"
                  className="w-full py-4 rounded-2xl font-bold text-[15px] bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
                >
                  Back to Home
                </button>
              </Link>
            </motion.div>
          )}
      </motion.div>
    </div>
  );
}
