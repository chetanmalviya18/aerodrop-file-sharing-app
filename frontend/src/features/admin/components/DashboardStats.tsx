import type { RoomStats } from "../hooks/useRoomStats";

interface DashboardStatsProps {
  stats: RoomStats;
}

export default function DashboardStats({ stats }: DashboardStatsProps) {
  const cards = [
    { label: "Active Rooms", value: stats.activeRooms, color: "text-slate-900" },
    { label: "Waiting for Peer", value: stats.waitingRooms, color: "text-amber-600" },
    { label: "Paired Transfers", value: stats.pairedRooms, color: "text-emerald-600" },
    { label: "Connected Peers", value: stats.connectedPeers, color: "text-blue-600" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-white p-4 rounded-xl shadow-sm border border-slate-200"
        >
          <h3 className="text-slate-500 text-xs font-semibold uppercase tracking-wide">
            {card.label}
          </h3>
          <p className={`text-2xl font-extrabold mt-1 ${card.color}`}>
            {card.value}
          </p>
        </div>
      ))}
    </div>
  );
}
