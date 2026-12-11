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
    <div className="space-y-4 mb-5">
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center">
        <p className="text-[11px] uppercase tracking-wider font-semibold text-gray-500 mb-1">
          6-Digit Pairing Code
        </p>
        <div className="flex items-center justify-center gap-3">
          <span className="text-2xl font-black tracking-[0.22em] text-gray-900 font-mono">
            {formattedCode}
          </span>
          <button
            type="button"
            onClick={() => void copyCode()}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              copiedCode
                ? "bg-green-600 text-white"
                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-100"
            }`}
          >
            {copiedCode ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      <div className="p-2 bg-gray-50 border border-gray-200 rounded-2xl flex items-center gap-2">
        <input
          value={shareUrl}
          readOnly
          aria-label="Shareable P2P transfer link"
          className="flex-1 bg-transparent px-3 py-2 text-xs text-gray-600 outline-none truncate"
        />
        <button
          type="button"
          onClick={() => void copyLink()}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
            copiedLink
              ? "bg-green-600 text-white"
              : "bg-blue-600 hover:bg-blue-700 text-white"
          }`}
        >
          {copiedLink ? "Copied!" : "Copy Link"}
        </button>
      </div>

      <p className="text-[11px] text-gray-500 text-center leading-relaxed">
        Keep this tab open until the receiver connects and finishes downloading.
      </p>
    </div>
  );
}
