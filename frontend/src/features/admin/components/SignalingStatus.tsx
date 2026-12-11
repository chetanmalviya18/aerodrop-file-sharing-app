import { formatBytes } from "../../../shared/utils/formatBytes";

interface SignalingStatusProps {
  signalingUp: boolean | null;
  iceServers: RTCIceServer[];
  maxFileSizeBytes: number;
}

export default function SignalingStatus({
  signalingUp,
  iceServers,
  maxFileSizeBytes,
}: SignalingStatusProps) {
  const allUrls = iceServers.flatMap((entry) =>
    Array.isArray(entry.urls) ? entry.urls : [entry.urls],
  );
  const stunCount = allUrls.filter((u) => u.startsWith("stun:")).length;
  const turnCount = allUrls.filter((u) => u.startsWith("turn:") || u.startsWith("turns:")).length;

  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-lg font-bold text-slate-800">
          Signaling & NAT Traversal
        </h2>
        <span
          className={`px-3 py-1 rounded-full text-xs font-bold ${
            signalingUp === null
              ? "bg-slate-100 text-slate-600"
              : signalingUp
                ? "bg-emerald-100 text-emerald-700"
                : "bg-red-100 text-red-700"
          }`}
        >
          {signalingUp === null
            ? "Checking..."
            : signalingUp
              ? "Signaling Server: UP"
              : "Signaling Server: DOWN"}
        </span>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 text-sm">
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
          <p className="text-xs text-slate-500 font-medium">STUN Servers</p>
          <p className="font-bold text-slate-800 mt-0.5">{stunCount} active</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
          <p className="text-xs text-slate-500 font-medium">TURN Relays</p>
          <p className="font-bold text-slate-800 mt-0.5">
            {turnCount > 0 ? `${turnCount} configured` : "Direct STUN only"}
          </p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
          <p className="text-xs text-slate-500 font-medium">Max P2P File Size</p>
          <p className="font-bold text-slate-800 mt-0.5">
            {formatBytes(maxFileSizeBytes)}
          </p>
        </div>
      </div>

      {allUrls.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {allUrls.map((url) => (
            <span
              key={url}
              className="text-xs font-mono bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md"
            >
              {url}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
