import type { ConnectionRouteMode } from "../infrastructure/PeerTransferEngine";

interface ConnectionBadgeProps {
  mode: ConnectionRouteMode;
  detail?: string;
}

export default function ConnectionBadge({ mode, detail }: ConnectionBadgeProps) {
  const badgeConfig =
    mode === "direct"
      ? {
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
          label: "Direct P2P • DTLS Encrypted",
        }
      : mode === "relay"
        ? {
            bg: "bg-amber-50 text-amber-700 border-amber-200",
            dot: "bg-amber-500",
            label: "TURN Relay • DTLS Encrypted",
          }
        : {
            bg: "bg-blue-50 text-blue-700 border-blue-200",
            dot: "bg-blue-500",
            label: "Peer Signaling • DTLS Ready",
          };

  return (
    <div className="flex flex-col items-center gap-1.5 mb-4">
      <div
        className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${badgeConfig.bg}`}
      >
        <span className={`w-2 h-2 rounded-full animate-pulse ${badgeConfig.dot}`} />
        <span>{badgeConfig.label}</span>
      </div>
      {detail && <p className="text-xs text-gray-500 text-center">{detail}</p>}
    </div>
  );
}
