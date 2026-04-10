import { useParams } from "react-router-dom";
import { useState } from "react";
import { API_BASE_URL } from "../config/api";

export default function FileDownload() {
  const { id } = useParams();
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    if (!id) return;

    try {
      setDownloading(true);
      window.open(`${API_BASE_URL}/files/download/${id}`);
    } catch (err) {
      alert("Download failed");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white p-8 rounded-2xl shadow-lg text-center max-w-md">
        {/* Icon */}
        <div className="mb-6">
          <svg
            className="w-16 h-16 mx-auto text-blue-600 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 19l9 2-9-18-9 18 9-2m0 0v-8m0 8l-6-4m6 4l6-4"
            />
          </svg>
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">
            Download File
          </h2>
          <p className="text-gray-600 text-sm">
            Your file is ready to download
          </p>
        </div>

        {/* Download Button */}
        <button
          onClick={download}
          disabled={downloading}
          className={`w-full px-6 py-3 rounded-lg font-semibold text-white transition ${
            downloading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700 active:scale-95"
          }`}
        >
          {downloading ? "Downloading..." : "Download File"}
        </button>

        {/* File ID */}
        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <p className="text-xs text-gray-500 mb-1">File ID</p>
          <p className="text-sm font-mono text-gray-700 break-all">{id}</p>
        </div>

        {/* Footer */}
        <p className="text-xs text-gray-400 mt-6">
          Powered by Mini S3 Distributed Storage
        </p>
      </div>
    </div>
  );
}
