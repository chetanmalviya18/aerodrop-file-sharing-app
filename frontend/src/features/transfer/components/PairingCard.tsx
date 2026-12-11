import { useState } from "react";

interface PairingCardProps {
  roomId: string;
  code: string;
}

export default function PairingCard({ roomId, code }: PairingCardProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const shareUrl = `${window.location.origin}/receive/${roomId}`;
  const formattedCode =
    code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyCode = async () => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="space-y-3 mb-4">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3.5 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Pairing Code
          </p>
          <p className="text-2xl font-mono font-semibold tracking-[0.2em] text-[var(--text-primary)] mt-0.5 tabular-nums">
            {formattedCode}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void copyCode()}
          className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
            copiedCode
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          }`}
        >
          {copiedCode ? "Copied" : "Copy"}
        </button>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-1.5 flex items-center gap-2">
        <input
          value={shareUrl}
          readOnly
          aria-label="Shareable P2P transfer link"
          className="flex-1 bg-transparent px-2.5 py-1.5 text-xs font-mono text-[var(--text-secondary)] outline-none truncate"
        />
        <button
          type="button"
          onClick={() => void copyLink()}
          className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors shrink-0 ${
            copiedLink
              ? "bg-emerald-600 text-white"
              : "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
          }`}
        >
          {copiedLink ? "Copied" : "Copy Link"}
        </button>
      </div>

      <p className="text-[11px] text-[var(--text-muted)] text-center">
        Keep this tab open until the receiver completes the download.
      </p>
    </div>
  );
}
