/* eslint-disable @typescript-eslint/no-unused-vars */
import axios from "axios";
import { useState } from "react";

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  const handleUpload = async () => {
    if (!file) return;

    const form = new FormData();
    form.append("file", file);

    try {
      setLoading(true);
      setProcessing(false);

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
      setProcessing(true);

      alert("Uploaded successfully!");
      setFile(null);
    } catch (err) {
      alert("Upload failed");
    } finally {
      setLoading(false);
      setProgress(0);
      setProcessing(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-md mb-6">
      <h2 className="text-xl font-semibold mb-4">Upload File</h2>

      {/* File Input */}
      <input
        type="file"
        className="mb-4 block w-full text-sm text-gray-600
                   file:mr-4 file:py-2 file:px-4
                   file:rounded-lg file:border-0
                   file:text-sm file:font-semibold
                   file:bg-blue-50 file:text-blue-600
                   hover:file:bg-blue-100"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />

      {/* Upload Button */}
      <button
        onClick={handleUpload}
        disabled={!file || loading}
        className={`px-4 py-2 rounded-lg text-white font-medium transition ${
          loading
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-blue-600 hover:bg-blue-700"
        }`}
      >
        {loading ? "Uploading..." : "Upload"}
      </button>
      {link && (
        <div className="mt-4 p-4 bg-green-100 rounded-xl">
          <p className="text-sm mb-2 font-medium text-gray-700">Share this link:</p>

          <div className="flex gap-2">
            <input
              value={link}
              readOnly
              className="flex-1 p-2 border border-gray-300 rounded-lg bg-white text-sm"
            />

            <button
              onClick={() => {
                navigator.clipboard.writeText(link);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                copied
                  ? "bg-green-600 text-white"
                  : "bg-blue-600 text-white hover:bg-blue-700"
              }`}
            >
              {copied ? "✓ Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {loading && (
        <div className="mt-4">
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <p className="text-sm mt-1 text-gray-600">{progress}% Uploading...</p>
        </div>
      )}

      {processing && (
        <p className="mt-3 text-yellow-600 text-sm">
          ⚙️ Processing chunks & distributing to nodes...
        </p>
      )}

      {/* Selected File */}
      {file && !loading && (
        <p className="mt-3 text-sm text-gray-700">
          Selected: <span className="font-medium">{file.name}</span>
        </p>
      )}
    </div>
  );
}
