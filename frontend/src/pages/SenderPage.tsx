import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import BrandHeader from "../shared/components/BrandHeader";
import { formatBytes } from "../shared/utils/formatBytes";
import {
  CHUNK_SIZE,
  computeTotalChunks,
} from "../features/transfer/domain/protocol";
import ConnectionBadge from "../features/transfer/components/ConnectionBadge";
import FileDropzone from "../features/transfer/components/FileDropzone";
import PairingCard from "../features/transfer/components/PairingCard";
import TransferProgress from "../features/transfer/components/TransferProgress";
import { usePeerSender } from "../features/transfer/hooks/usePeerSender";

type HomeMode = "send" | "receive";

export default function SenderPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<HomeMode>("send");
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

  const handleJoinByCode = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.replace(/\s+/g, "").trim().toUpperCase();
    if (cleaned.length < 4) {
      setCodeError("Enter the 6-character pairing code shared by the sender.");
      return;
    }
    setCodeError(null);
    navigate(`/receive/${encodeURIComponent(cleaned)}`);
  };

  const isSessionActive = status !== "idle" || isPackaging;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-teal-50 flex items-center justify-center p-4 sm:p-6 font-sans overflow-hidden">
      <div className="relative w-full max-w-[440px]">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="absolute inset-0 bg-white/85 backdrop-blur-xl rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] border border-white"
        />

        <div className="relative z-10 p-8 sm:p-10">
          <BrandHeader />

          {!isSessionActive && (
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl mb-6">
              <button
                type="button"
                onClick={() => setMode("send")}
                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                  mode === "send"
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Send Files / Folder
              </button>
              <button
                type="button"
                onClick={() => setMode("receive")}
                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                  mode === "receive"
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Receive with Code
              </button>
            </div>
          )}

          {mode === "receive" && !isSessionActive ? (
            <motion.form
              key="receive-code-form"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              onSubmit={handleJoinByCode}
              className="space-y-4"
            >
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center">
                <label
                  htmlFor="pairing-code-input"
                  className="block text-xs font-semibold text-gray-600 mb-2"
                >
                  Enter 6-Character Pairing Code
                </label>
                <input
                  id="pairing-code-input"
                  type="text"
                  maxLength={8}
                  value={codeInput}
                  onChange={(e) =>
                    setCodeInput(e.target.value.toUpperCase())
                  }
                  placeholder="ABC234"
                  className="w-full text-center text-2xl font-black tracking-[0.25em] font-mono bg-white border border-gray-200 rounded-xl py-3 px-4 text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {codeError && (
                <p className="text-xs font-medium text-red-600 text-center">
                  {codeError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-4 rounded-2xl font-bold text-[15px] bg-blue-600 hover:bg-blue-700 text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)] transition-colors"
              >
                Connect to Sender
              </button>
            </motion.form>
          ) : isPackaging ? (
            <motion.div
              key="sender-packaging"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-purple-700">
                    Packaging archive in browser...
                  </span>
                  <span className="text-xs font-extrabold text-purple-700 tabular-nums">
                    {packagingProgress?.percent ?? 0}%
                  </span>
                </div>
                <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full bg-purple-600 rounded-full transition-all duration-150"
                    style={{ width: `${packagingProgress?.percent ?? 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-500 truncate">
                  {packagingProgress?.currentFile ?? "Preparing files..."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void cancelTransfer()}
                className="w-full py-3.5 rounded-2xl font-bold text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Cancel Packaging
              </button>
            </motion.div>
          ) : status === "idle" ? (
            <motion.div
              key="sender-select"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15 }}
            >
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
                className={`w-full py-4 rounded-2xl font-bold text-[15px] transition-colors ${
                  !selection
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700 text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)]"
                }`}
              >
                {selection?.kind === "bundle"
                  ? "Package & Create Direct Link"
                  : "Create Direct Transfer Link"}
              </button>
              <p className="text-[11px] text-center text-gray-400 mt-5 font-medium">
                End-to-end DTLS encrypted via WebRTC • Max 1 GB
              </p>
            </motion.div>
          ) : status === "waiting-for-peer" ||
            status === "connecting" ||
            status === "awaiting-acceptance" ? (
            <motion.div
              key="sender-waiting"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <ConnectionBadge mode={connectionMode} detail={statusDetail} />

              {activeFile && (
                <p className="text-xs font-semibold text-gray-700 text-center mb-4 truncate">
                  {activeFile.name} ({formatBytes(activeFile.size)})
                </p>
              )}

              {roomInfo && (
                <PairingCard roomId={roomInfo.roomId} code={roomInfo.code} />
              )}

              <button
                type="button"
                onClick={() => void cancelTransfer()}
                className="w-full py-3.5 rounded-2xl font-bold text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Cancel Session
              </button>
            </motion.div>
          ) : status === "transferring" ? (
            <motion.div
              key="sender-transferring"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.12 }}
            >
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
            </motion.div>
          ) : status === "completed" ? (
            <motion.div
              key="sender-completed"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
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
                Transfer Complete!
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                {activeFile?.name} was delivered directly to your peer without
                server storage.
              </p>
              <button
                type="button"
                onClick={reset}
                className="w-full py-4 rounded-2xl font-bold text-[15px] bg-blue-600 hover:bg-blue-700 text-white transition-colors"
              >
                Send Another File or Folder
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="sender-ended"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <div className="w-16 h-16 bg-amber-50 border border-amber-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-amber-600">!</span>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {status === "declined"
                  ? "Transfer Declined"
                  : status === "cancelled"
                    ? "Transfer Cancelled"
                    : "Transfer Interrupted"}
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                {errorMessage || statusDetail || "The transfer session ended."}
              </p>
              <button
                type="button"
                onClick={reset}
                className="w-full py-4 rounded-2xl font-bold text-[15px] bg-gray-100 hover:bg-gray-200 text-gray-800 transition-colors"
              >
                Start Over
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
