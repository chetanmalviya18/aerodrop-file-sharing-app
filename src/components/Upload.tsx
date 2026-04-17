/* eslint-disable @typescript-eslint/no-unused-vars */
import axios from "axios";
import { useState } from "react";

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
        "http://localhost:2000/api/files/upload",
        form,
        {
          onUploadProgress: (e) => {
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

  // Helper to format file size
  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    // 🌟 Beautiful, Soft Pastel Gradient Background
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-teal-50 flex items-center justify-center p-4 sm:p-6 font-sans">
      {/* 🌟 The Main Glassmorphic Clean Card */}
      <div className="w-full max-w-[420px] bg-white/80 backdrop-blur-xl p-8 sm:p-10 rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] border border-white">
        {/* 🔥 AeroDrop Brand Header (Restored!) */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              {/* The Paper Plane Logo */}
              <svg
                className="w-6 h-6 text-white transform -rotate-45"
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
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              AeroDrop
            </h1>
          </div>
          <p className="text-sm text-gray-500">
            Fast, secure, and temporary file sharing.
          </p>
        </div>

        {!link ? (
          <>
            {/* The Dropzone - Soft, Friendly, Round */}
            <div
              className={`relative border-2 border-dashed rounded-[2rem] p-8 text-center transition-all duration-300 mb-6
              ${file ? "border-blue-400 bg-blue-50/50" : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"}`}
            >
              <input
                type="file"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                disabled={loading}
              />

              {!file ? (
                <div className="flex flex-col items-center pointer-events-none">
                  <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mb-4">
                    {/* Add File Icon */}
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
                <div className="flex flex-col items-center pointer-events-none">
                  <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-4">
                    {/* File Selected Icon */}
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
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <p className="text-sm font-bold text-gray-800 truncate w-full px-2">
                    {file.name}
                  </p>
                  <p className="text-xs font-medium text-gray-500 mt-1">
                    {formatSize(file.size)}
                  </p>
                </div>
              )}
            </div>

            {/* Upload Action Button */}
            <button
              onClick={handleUpload}
              disabled={!file || loading}
              className={`w-full py-4 rounded-2xl font-bold text-[15px] transition-all duration-300 flex justify-center items-center
                ${
                  !file || loading
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700 text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)] active:scale-[0.98]"
                }`}
            >
              {loading ? (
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
                  <span className="text-white">Transferring {progress}%</span>
                </div>
              ) : (
                "Get Link"
              )}
            </button>

            <p className="text-[11px] text-center text-gray-400 mt-6 font-medium">
              Files are securely encrypted during transfer.
            </p>
          </>
        ) : (
          /* 🌟 Success State - The Link Generation */
          <div className="animate-fade-in">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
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
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
              You're done!
            </h3>
            <p className="text-sm text-gray-500 text-center mb-8">
              Copy your link and share it anywhere.
            </p>

            <div className="p-2 bg-gray-50 border border-gray-200 rounded-2xl flex items-center gap-2 mb-4 hover:border-blue-300 transition-colors">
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
                className={`px-5 py-3 rounded-xl text-sm font-bold transition-all duration-200
                  ${
                    copied
                      ? "bg-green-600 text-white"
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                  }`}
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
              className="w-full py-4 rounded-2xl font-bold text-[15px] text-gray-600 hover:bg-gray-50 transition-all duration-200"
            >
              Send another file
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
