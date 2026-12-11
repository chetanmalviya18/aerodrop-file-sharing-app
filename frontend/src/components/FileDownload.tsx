import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion"; // 🔥 Imported Framer Motion
import { API_BASE_URL } from "../config/api";

export default function FileDownload() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<"expired" | "not-found" | null>(null);

  const [fileInfo, setFileInfo] = useState<{
    originalName: string;
    size: number;
  } | null>(null);

  useEffect(() => {
    const checkFileStatus = async () => {
      try {
        const res = await axios.get(
          `${API_BASE_URL}/files/metadata/${id}`,
        );

        setFileInfo({
          originalName: res.data.originalName,
          size: Number(res.data.size),
        });

        setLoading(false);
      } catch (err: any) {
        if (err.response?.status === 410) {
          setError("expired");
          toast.error("This link has expired.");
        } else {
          setError("not-found");
        }
        setLoading(false);
      }
    };

    if (id) checkFileStatus();
  }, [id]);

  const download = () => {
    if (!id) return;
    try {
      setDownloading(true);
      window.open(`${API_BASE_URL}/files/download/${id}`);
      toast.success("Download started securely!");
    } catch (err) {
      toast.error("Download failed to initialize.");
    } finally {
      setTimeout(() => setDownloading(false), 2000);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getFileStyle = (filename: string) => {
    const ext = filename.split(".").pop()?.toLowerCase();
    if (["pdf"].includes(ext || ""))
      return "bg-red-50 text-red-500 border-red-100";
    if (["mp4", "mov", "avi"].includes(ext || ""))
      return "bg-purple-50 text-purple-500 border-purple-100";
    if (["png", "jpg", "jpeg", "svg"].includes(ext || ""))
      return "bg-emerald-50 text-emerald-500 border-emerald-100";
    if (["zip", "rar"].includes(ext || ""))
      return "bg-amber-50 text-amber-500 border-amber-100";
    return "bg-blue-50 text-blue-500 border-blue-100";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-teal-50 flex items-center justify-center p-4 sm:p-6 font-sans overflow-hidden">
      <Toaster position="top-center" />

      {/* 🔥 MAIN CARD ANIMATION: Smooth fade and slide up on page load */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[420px] bg-white/80 backdrop-blur-xl p-8 sm:p-10 rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] border border-white text-center"
      >
        {/* Header */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <motion.div
            whileHover={{ rotate: 15, scale: 1.1 }} // 🔥 Logo hover effect
            className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-md shadow-blue-500/30"
          >
            <svg
              className="w-5 h-5 text-white transform -rotate-45"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </motion.div>
          <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
            AeroDrop
          </h2>
        </div>

        {/* 🔥 AnimatePresence ensures smooth transitions between Loading -> Error -> Success */}
        <AnimatePresence mode="wait">
          {/* 1️⃣ LOADING STATE */}
          {loading && (
            <motion.div
              key="loading-state"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="py-10 animate-pulse"
            >
              <div className="w-24 h-32 bg-gray-200 rounded-2xl mx-auto mb-6"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto mb-2"></div>
              <div className="h-3 bg-gray-100 rounded w-1/3 mx-auto"></div>
            </motion.div>
          )}

          {/* 2️⃣ EXPIRED / ERROR STATE */}
          {!loading && error && (
            <motion.div
              key="error-state"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="py-2"
            >
              <div className="relative w-28 h-32 mx-auto mb-6">
                <motion.div
                  initial={{ rotate: 0 }}
                  animate={{ rotate: -6 }}
                  transition={{ duration: 0.5, type: "spring" }}
                  className="absolute inset-0 bg-gray-50 border-2 border-dashed border-gray-300 rounded-2xl flex items-center justify-center opacity-70"
                >
                  <svg
                    className="w-10 h-10 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </motion.div>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    delay: 0.2,
                    type: "spring",
                    stiffness: 400,
                    damping: 15,
                  }}
                  className="absolute -bottom-2 -right-2 w-12 h-12 bg-red-50 border-4 border-white rounded-full flex items-center justify-center shadow-sm z-10"
                >
                  <svg
                    className="w-5 h-5 text-red-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </motion.div>
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {error === "expired" ? "Transfer Expired" : "File Not Found"}
              </h3>
              <p className="text-sm text-gray-500 mb-8 leading-relaxed px-2">
                {error === "expired"
                  ? "This file has exceeded its 24-hour time limit and has been permanently purged from our storage nodes."
                  : "This link is invalid, incomplete, or the file never existed."}
              </p>

              <Link to="/">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  className="w-full py-4 rounded-2xl font-bold text-[15px] bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all duration-200"
                >
                  Send a new file
                </motion.button>
              </Link>
            </motion.div>
          )}

          {/* 3️⃣ VALID FILE READY STATE */}
          {!loading && !error && fileInfo && (
            <motion.div
              key="success-state"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <h3 className="text-xl font-bold text-gray-900 mb-1">
                Ready to download
              </h3>
              <p className="text-sm text-gray-500 mb-8">
                This file was shared securely via AeroDrop.
              </p>

              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className={`relative border-2 rounded-[2rem] p-6 mb-8 transition-transform hover:-translate-y-1 ${getFileStyle(
                  fileInfo.originalName,
                )} bg-opacity-50 shadow-sm`}
              >
                <div className="absolute -top-4 -right-4 w-14 h-14 bg-white rounded-2xl shadow-md flex items-center justify-center border border-gray-100 transform rotate-12">
                  <span className="font-black uppercase tracking-wider text-sm text-gray-800">
                    {fileInfo.originalName.split(".").pop()?.substring(0, 4)}
                  </span>
                </div>

                <div className="w-16 h-16 bg-white/60 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-sm border border-white/40">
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
                      d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <p className="text-base font-bold text-gray-900 truncate px-2">
                  {fileInfo.originalName}
                </p>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <p className="text-xs font-bold text-gray-600 bg-white/60 px-3 py-1 rounded-full backdrop-blur-sm">
                    {formatSize(fileInfo.size)}
                  </p>
                </div>
              </motion.div>

              <motion.button
                whileTap={{ scale: 0.95 }} // 🔥 Button press effect
                onClick={download}
                disabled={downloading}
                className={`w-full py-4 rounded-2xl font-bold text-[15px] flex justify-center items-center shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)] transition-colors
                  ${
                    downloading
                      ? "bg-blue-400 text-white cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                  }`}
              >
                {downloading ? (
                  <div className="flex items-center gap-2">
                    <svg
                      className="animate-spin h-5 w-5 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    <span>Connecting to Nodes...</span>
                  </div>
                ) : (
                  "Download File"
                )}
              </motion.button>

              <p className="text-[11px] text-gray-400 mt-6 font-medium">
                Link will automatically expire 24 hours after upload.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
