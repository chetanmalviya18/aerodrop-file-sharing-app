import type { RoomSummary } from "../hooks/useRoomStats";

interface ActiveRoomsListProps {
  rooms: RoomSummary[];
}

export default function ActiveRoomsList({ rooms }: ActiveRoomsListProps) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 mb-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Active Signaling Rooms
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          Anonymized · zero filenames stored
        </span>
      </div>

      {rooms.length === 0 ? (
        <p className="text-xs font-mono text-[var(--text-muted)] py-6 text-center border border-dashed border-[var(--border-subtle)] rounded-lg">
          No active P2P rooms.
        </p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {rooms.map((room) => (
            <div
              key={room.roomIdPreview}
              className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                  #{room.roomIdPreview}
                </span>
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold uppercase ${
                    room.state === "paired"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-500"
                  }`}
                >
                  {room.state}
                </span>
              </div>
              <div className="text-[11px] font-mono text-[var(--text-secondary)] flex justify-between tabular-nums">
                <span>Peers: {room.peerCount}/2</span>
                <span>{new Date(room.createdAt).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
