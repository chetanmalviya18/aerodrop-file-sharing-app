/* eslint-disable @typescript-eslint/no-unused-vars */
import axios, { type AxiosProgressEvent } from "axios";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { API_BASE_URL } from "../config/api";

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  const handleUpload = async () => {
    if (!file) return;

    const form = new FormData();
    form.append("file", file);

    try {
      setLoading(true);

      const res = await axios.post(
        `${API_BASE_URL}/files/upload`,
        form,
        {
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          onUploadProgress: (e: AxiosProgressEvent) => {
            const percent = Math.round((e.loaded * 100) / (e.total || 1));
            setProgress(percent);
          },
        },
      );

      setLink(res.data.link);
    } catch (err) {
      alert("Upload failed. Please try again.");
    } finally {
      setLoading(false);
      setProgress(0);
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
      {/* 🌟 Wrapper for the Card */}
      <div className="relative w-full max-w-[420px]">
        {/* 1️⃣ THE BACKGROUND CARD (Fades in slightly faster now) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.5, ease: "easeOut" }}
          className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] border border-white"
        />

        {/* 🌟 Content Wrapper */}
        <div className="relative z-10 p-8 sm:p-10">
          <div className="text-center mb-8 flex flex-col items-center">
            <div className="flex items-center justify-center gap-3 mb-2">
              {/* 2️⃣ THE STATIC BLUE BOX (Apni jagah par fade-in hoga) */}
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4, duration: 0.4 }}
                className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30"
              >
                {/* 3️⃣ THE FLYING PLANE (Sirf plane box ke bahar se udta hua aayega) */}
                <motion.div
                  initial={{
                    x: -250,
                    y: 250,
                    opacity: 0,
                    rotate: -150,
                    scale: 0.5,
                  }}
                  animate={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 90,
                    damping: 12,
                    delay: 0.7, // Box aane ke theek baad udna shuru karega
                  }}
                  whileHover={{ rotate: 15, scale: 1.1 }}
                >
                  <svg
                    className="w-6 h-6 text-white transform -rotate-45"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                </motion.div>
              </motion.div>

              {/* 4️⃣ BRAND TEXT */}
              <motion.h1
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5, duration: 0.4 }}
                className="text-3xl font-extrabold text-gray-900 tracking-tight"
              >
                AeroDrop
              </motion.h1>
            </div>

            {/* 5️⃣ SUBTITLE */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.4 }}
              className="text-sm text-gray-500"
            >
              Fast, secure, and temporary file sharing.
            </motion.p>
          </div>

          {/* 6️⃣ THE FORM CONTENT (Unhides as the plane lands) */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0, duration: 0.5 }}
          >
            <AnimatePresence mode="wait">
              {!link ? (
                <motion.div
                  key="upload-state"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div
                    className={`relative border-2 border-dashed rounded-[2rem] p-6 sm:p-8 text-center transition-all duration-300 mb-6 ${file ? "border-transparent" : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"}`}
                  >
                    <input
                      type="file"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      disabled={loading}
                    />

                    {!file ? (
                      <div className="flex flex-col items-center pointer-events-none py-4">
                        <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mb-4 transition-transform transform group-hover:scale-110">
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
                        <p className="text-base font-medium text-gray-700">
                          Click to add file
                        </p>
                        <p className="text-xs text-gray-400 mt-1">Up to 5GB</p>
                      </div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 20,
                        }}
                        className="flex flex-col items-center pointer-events-none"
                      >
                        <div
                          className={`relative w-full max-w-[260px] mx-auto border-2 rounded-[1.5rem] p-5 ${getFileStyle(file.name)} bg-opacity-50 shadow-sm`}
                        >
                          <div className="absolute -top-3 -right-3 w-12 h-12 bg-white rounded-xl shadow-md flex items-center justify-center border border-gray-100 transform rotate-12">
                            <span className="font-black uppercase tracking-wider text-[10px] text-gray-800">
                              {file.name.split(".").pop()?.substring(0, 4)}
                            </span>
                          </div>

                          <div className="w-14 h-14 bg-white/60 rounded-xl flex items-center justify-center mx-auto mb-3 backdrop-blur-sm border border-white/40">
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
                          <div className="flex items-center justify-center gap-2 mt-2">
                            <p className="text-[10px] font-bold text-gray-600 bg-white/60 px-3 py-1 rounded-full backdrop-blur-sm">
                              {formatSize(file.size)} • Ready
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={handleUpload}
                    disabled={!file || loading}
                    className={`w-full py-4 rounded-2xl font-bold text-[15px] flex justify-center items-center ${!file || loading ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)]"}`}
                  >
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <svg
                          className="animate-spin h-5 w-5 text-black"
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
                        <span className="text-black">
                          Transferring {progress}%
                        </span>
                      </div>
                    ) : (
                      "Get Link"
                    )}
                  </motion.button>
                  <p className="text-[11px] text-center text-gray-400 mt-6 font-medium">
                    Files are securely encrypted during transfer.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="success-state"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 20,
                      delay: 0.1,
                    }}
                    className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(34,197,94,0.2)]"
                  >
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
                  </motion.div>

                  <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
                    You're done!
                  </h3>
                  <p className="text-sm text-gray-500 text-center mb-8">
                    Copy your link and share it anywhere.
                  </p>

                  <div className="p-2 bg-gray-50 border border-gray-200 rounded-2xl flex items-center gap-2 mb-4 hover:border-blue-300 transition-colors focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                    <input
                      value={link}
                      readOnly
                      className="flex-1 bg-transparent px-3 py-2 text-sm text-gray-600 outline-none truncate"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(link);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className={`px-5 py-3 rounded-xl text-sm font-bold transition-all duration-200 shadow-sm ${copied ? "bg-green-600 text-white shadow-green-500/20" : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20"}`}
                    >
                      {copied ? "Copied!" : "Copy"}
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      setLink("");
                      setFile(null);
                      setProgress(0);
                    }}
                    className="w-full py-4 rounded-2xl font-bold text-[15px] text-gray-600 hover:bg-gray-100 transition-all duration-200"
                  >
                    Send another file
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
