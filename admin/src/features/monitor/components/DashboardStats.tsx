import type { RoomStats } from "../hooks/useRoomStats";

interface DashboardStatsProps {
  stats: RoomStats;
}

export default function DashboardStats({ stats }: DashboardStatsProps) {
  const cells = [
    {
      label: "Active Rooms",
      value: stats.activeRooms,
      hint: "Live signaling channels",
      accent: "text-[var(--text-primary)]",
    },
    {
      label: "Waiting Peers",
      value: stats.waitingRooms,
      hint: "Awaiting second peer",
      accent: "text-[var(--status-warn)]",
    },
    {
      label: "Paired Sessions",
      value: stats.pairedRooms,
      hint: "2/2 peers connected",
      accent: "text-[var(--status-ok)]",
    },
    {
      label: "Connected Peers",
      value: stats.connectedPeers,
      hint: "Open WebSocket clients",
      accent: "text-[var(--accent)]",
    },
  ];

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)] overflow-hidden">
      {cells.map((cell) => (
        <div key={cell.label} className="p-4 sm:p-5">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {cell.label}
          </p>
          <p
            className={`text-2xl sm:text-3xl font-mono font-semibold mt-2 tabular-nums ${cell.accent}`}
          >
            {cell.value}
          </p>
          <p className="text-[11px] font-mono text-[var(--text-secondary)] mt-1">
            {cell.hint}
          </p>
        </div>
      ))}
    </div>
  );
}
