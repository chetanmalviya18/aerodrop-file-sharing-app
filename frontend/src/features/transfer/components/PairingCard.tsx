import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface PairingCardProps {
  roomId: string;
  code: string;
  shareSecret?: string;
}

export default function PairingCard({
  roomId,
  code,
  shareSecret,
}: PairingCardProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const shareUrl = shareSecret
    ? `${window.location.origin}/receive/${roomId}#k=${encodeURIComponent(shareSecret)}`
    : `${window.location.origin}/receive/${roomId}`;
  const formattedCode =
    code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(shareUrl, {
      width: 256,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#111214",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrDataUrl("");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [shareUrl]);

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
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 sm:p-5 mb-5">
      <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
        {/* Scannable QR Plate */}
        <div className="shrink-0 flex flex-col items-center">
          <div className="h-[144px] w-[144px] rounded-md border border-[var(--border-subtle)] bg-white p-2 flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for room ${code}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="text-[10px] font-mono text-zinc-500">
                QR READY
              </span>
            )}
          </div>
          <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] mt-2">
            Scan on Mobile
          </span>
        </div>

        {/* Pairing Code & Share URL */}
        <div className="flex-1 min-w-0 w-full space-y-3.5">
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Pairing Code
              </p>
              <p className="text-2xl font-mono font-semibold tracking-[0.22em] text-[var(--text-primary)] mt-1 tabular-nums">
                {formattedCode}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void copyCode()}
              className={`h-8 px-3 rounded-md text-xs font-medium border transition-colors shrink-0 ${
                copiedCode
                  ? "border-teal-600/40 bg-teal-500/10 text-[var(--status-ok)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {copiedCode ? "Copied" : "Copy Code"}
            </button>
          </div>

          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 flex items-center gap-2">
            <input
              value={shareUrl}
              readOnly
              aria-label="Shareable P2P transfer link"
              className="flex-1 bg-transparent px-2.5 py-1.5 text-xs font-mono text-[var(--text-secondary)] outline-none truncate"
            />
            <button
              type="button"
              onClick={() => void copyLink()}
              className={`h-8 px-3.5 rounded-sm text-xs font-semibold transition-colors shrink-0 ${
                copiedLink
                  ? "bg-[var(--status-ok)] text-white"
                  : "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
              }`}
            >
              {copiedLink ? "Copied" : "Copy Link"}
            </button>
          </div>

          <p className="text-[11px] font-mono text-[var(--text-muted)]">
            {shareSecret
              ? "The #k encryption secret stays in the URL fragment — never sent to the server."
              : "Keep this tab open until the receiver completes the stream."}
          </p>
        </div>
      </div>
    </div>
  );
}
