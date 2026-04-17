import { useParams } from "react-router-dom";
import { useState } from "react";

export default function FileDownload() {
  const { id } = useParams();
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    if (!id) return;

    try {
      setDownloading(true);
      // window.open triggers the browser's native download behavior
      window.open(`http://localhost:2000/api/files/download/${id}`);
    } catch (err) {
      alert("Download failed");
    } finally {
      // Small timeout to reset the button state after click
      setTimeout(() => setDownloading(false), 2000);
    }
  };

  return (
    // Matched background with Upload.tsx for seamless routing feel
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 font-sans">
      {/* Main Card matched with Upload.tsx */}
      <div className="w-full max-w-md bg-white p-8 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 text-center">
        {/* AeroDrop Branding Header */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-md shadow-blue-500/30">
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
          </div>
          <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">
            AeroDrop
          </h2>
        </div>

        {/* File Ready Icon & Text */}
        <div className="mb-8">
          <div className="mx-auto w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-4 border border-blue-100">
            <svg
              className="w-10 h-10 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">
            File is Ready
          </h2>
          <p className="text-slate-500 text-sm px-4">
            Someone shared a file with you via AeroDrop secure network.
          </p>
        </div>

        {/* Download Button */}
        <button
          onClick={download}
          disabled={downloading}
          className={`w-full py-4 rounded-xl font-semibold text-sm transition-all duration-200 shadow-sm flex justify-center items-center gap-2
            ${
              downloading
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 hover:shadow-md text-white active:scale-[0.98]"
            }`}
        >
          {downloading ? (
            <>
              <svg
                className="animate-spin h-5 w-5 text-slate-400"
                xmlns="http://www.w3.org/2000/svg"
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
              Starting Download...
            </>
          ) : (
            "Download File"
          )}
        </button>

        {/* File ID Display */}
        <div className="mt-8 pt-6 border-t border-slate-100 text-left">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Secure Tracking ID
          </p>
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <p className="text-xs font-mono text-slate-600 truncate">{id}</p>
          </div>
        </div>

        {/* Footer Updated */}
        <p className="text-[10px] font-medium text-slate-400 mt-6 uppercase tracking-widest">
          Powered by AeroDrop Infrastructure
        </p>
      </div>
    </div>
  );
}
