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
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Signaling & NAT Traversal
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            ICE server allocation and WebRTC payload ceiling
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border text-[11px] font-mono font-semibold ${
            signalingUp === null
              ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
              : signalingUp
                ? "border-teal-600/30 bg-teal-500/10 text-[var(--status-ok)]"
                : "border-red-600/30 bg-red-500/10 text-[var(--status-err)]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              signalingUp === null
                ? "bg-[var(--text-muted)]"
                : signalingUp
                  ? "bg-[var(--status-ok)]"
                  : "bg-[var(--status-err)]"
            }`}
          />
          {signalingUp === null
            ? "CHECKING"
            : signalingUp
              ? "SIGNALING UP"
              : "SIGNALING DOWN"}
        </span>
      </div>

      <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        <div className="px-5 py-3.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
            STUN Endpoints
          </p>
          <p className="text-sm font-mono font-semibold text-[var(--text-primary)] mt-1 tabular-nums">
            {stunCount} active
          </p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
            TURN Relays
          </p>
          <p className="text-sm font-mono font-semibold text-[var(--text-primary)] mt-1 tabular-nums">
            {turnCount > 0 ? `${turnCount} configured` : "STUN direct only"}
          </p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Max P2P Payload
          </p>
          <p className="text-sm font-mono font-semibold text-[var(--text-primary)] mt-1 tabular-nums">
            {formatBytes(maxFileSizeBytes)}
          </p>
        </div>
      </div>

      {allUrls.length > 0 && (
        <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 flex flex-wrap gap-2">
          {allUrls.map((url) => {
            const isTurn = url.startsWith("turn:") || url.startsWith("turns:");
            return (
              <span
                key={url}
                className="inline-flex items-center gap-1.5 text-[11px] font-mono border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] px-2.5 py-1 rounded-sm"
              >
                <span
                  className={`text-[9px] font-semibold uppercase ${
                    isTurn ? "text-[var(--status-warn)]" : "text-[var(--accent)]"
                  }`}
                >
                  {isTurn ? "TURN" : "STUN"}
                </span>
                <span>{url}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
