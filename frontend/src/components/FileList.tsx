/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/immutability */
import { useEffect, useState } from "react";
import api, { API_BASE_URL } from "../config/api";

const getColor = (node: string) => {
  if (!node) return "bg-gray-400";

  const normalized = node.toLowerCase();

  if (normalized.includes("storage1") || normalized.includes("4001"))
    return "bg-blue-500";

  if (normalized.includes("storage2") || normalized.includes("4002"))
    return "bg-green-500";

  if (normalized.includes("storage3") || normalized.includes("4003"))
    return "bg-purple-500";

  return "bg-gray-400";
};

const formatNode = (node: string) => {
  if (node.includes("4001")) return "Node1";
  if (node.includes("4002")) return "Node2";
  if (node.includes("4003")) return "Node3";
  if (node.includes("storage1")) return "Node1";
  if (node.includes("storage2")) return "Node2";
  if (node.includes("storage3")) return "Node3";
  return "Unknown";
};

export default function FileList() {
  const [files, setFiles] = useState<any[]>([]);
  const [expanded, setExpanded] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    fetchFiles();
  }, []);

  const fetchFiles = async () => {
    const res = await api.get("/files");
    setFiles(res.data);
  };

  const download = (id: string) => {
    window.open(`${API_BASE_URL}/files/download/${id}`);
  };

  const toggle = (fileId: string) => {
    setExpanded((prev) => ({
      ...prev,
      [fileId]: !prev[fileId],
    }));
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Files</h2>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {files.map((file) => {
          const isExpanded = expanded[file.id];
          const visibleChunks = isExpanded
            ? file.chunks
            : file.chunks.slice(0, 5);

          return (
            <div
              key={file.id}
              className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition"
            >
              {/* Header */}
              <div className="flex justify-between items-center mb-2">
                <p className="font-medium">{file.originalName}</p>
                <button
                  onClick={() => download(file.id)}
                  className="bg-blue-600 text-white px-3 py-1 rounded-lg"
                >
                  Download
                </button>
              </div>

              {/* Stats */}
              <div className="flex gap-4 text-sm text-gray-600 mb-3">
                <span>
                  Size:{" "}
                  <span className="font-medium text-gray-800">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                </span>
                <span>
                  Chunks:{" "}
                  <span className="font-medium text-gray-800">
                    {file.chunks.length}
                  </span>
                </span>
              </div>

              {/* Chunk Mapping */}
              <div className="mt-3 space-y-2">
                {visibleChunks.map((chunk: any) => (
                  <div key={chunk.id} className="flex items-center gap-3">
                    {/* Chunk */}
                    <div className="bg-gray-200 px-2 py-1 rounded text-sm">
                      C{chunk.chunkIndex}
                    </div>

                    {/* Nodes */}
                    <div className="flex gap-2">
                      {(Array.isArray(chunk.node) ? chunk.node : [chunk.node]).filter(Boolean).map((node: string, i: number) => (
                        <div
                          key={i}
                          className={`${getColor(node)} text-white px-2 py-1 rounded text-xs`}
                        >
                          {formatNode(node)}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* 🔥 Show More Button */}
              {file.chunks.length > 5 && (
                <button
                  onClick={() => toggle(file.id)}
                  className="mt-2 text-blue-600 text-sm hover:underline"
                >
                  {isExpanded
                    ? "Show less ▲"
                    : `Show ${file.chunks.length - 5} more ▼`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
