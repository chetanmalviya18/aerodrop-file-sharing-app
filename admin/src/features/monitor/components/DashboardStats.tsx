import type { RoomStats } from "../hooks/useRoomStats";

interface DashboardStatsProps {
  stats: RoomStats;
}

export default function DashboardStats({ stats }: DashboardStatsProps) {
  const cards = [
    {
      label: "Active Rooms",
      value: stats.activeRooms,
      accent: "text-[var(--text-primary)]",
    },
    {
      label: "Waiting for Peer",
      value: stats.waitingRooms,
      accent: "text-amber-500",
    },
    {
      label: "Paired Transfers",
      value: stats.pairedRooms,
      accent: "text-emerald-500",
    },
    {
      label: "Connected Peers",
      value: stats.connectedPeers,
      accent: "text-[var(--accent)]",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
        >
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            {card.label}
          </p>
          <p
            className={`text-2xl font-mono font-semibold mt-1.5 tabular-nums ${card.accent}`}
          >
            {card.value}
          </p>
        </div>
      ))}
    </div>
  );
}
