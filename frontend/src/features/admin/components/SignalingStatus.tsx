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
  const turnCount = allUrls.filter(
    (u) => u.startsWith("turn:") || u.startsWith("turns:"),
  ).length;

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 mb-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Signaling & NAT Traversal
        </h2>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono font-medium ${
            signalingUp === null
              ? "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              : signalingUp
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                : "border-red-500/30 bg-red-500/10 text-red-500"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              signalingUp === null
                ? "bg-[var(--text-muted)]"
                : signalingUp
                  ? "bg-emerald-500"
                  : "bg-red-500"
            }`}
          />
          {signalingUp === null
            ? "CHECKING"
            : signalingUp
              ? "SIGNALING UP"
              : "SIGNALING DOWN"}
        </span>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            STUN Servers
          </p>
          <p className="text-sm font-mono font-semibold text-[var(--text-primary)] mt-1">
            {stunCount} active
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            TURN Relays
          </p>
          <p className="text-sm font-mono font-semibold text-[var(--text-primary)] mt-1">
            {turnCount > 0 ? `${turnCount} configured` : "STUN only"}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Max P2P Size
          </p>
          <p className="text-sm font-mono font-semibold text-[var(--text-primary)] mt-1 tabular-nums">
            {formatBytes(maxFileSizeBytes)}
          </p>
        </div>
      </div>

      {allUrls.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {allUrls.map((url) => (
            <span
              key={url}
              className="text-[11px] font-mono border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] px-2 py-0.5 rounded-md"
            >
              {url}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
