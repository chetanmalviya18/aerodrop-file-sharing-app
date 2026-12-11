import type { RoomSummary } from "../hooks/useRoomStats";

interface ActiveRoomsListProps {
  rooms: RoomSummary[];
}

export default function ActiveRoomsList({ rooms }: ActiveRoomsListProps) {
  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-800">
          Active Signaling Rooms (Anonymized)
        </h2>
        <span className="text-xs text-slate-500">
          Zero file names or payloads stored
        </span>
      </div>

      {rooms.length === 0 ? (
        <p className="text-sm text-slate-500 py-4 text-center">
          No active P2P transfer rooms right now.
        </p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {rooms.map((room) => (
            <div
              key={room.roomIdPreview}
              className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs font-bold text-slate-800">
                  Room #{room.roomIdPreview}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                    room.state === "paired"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {room.state}
                </span>
              </div>
              <div className="text-xs text-slate-600 flex justify-between">
                <span>Peers: {room.peerCount}/2</span>
                <span>
                  Created: {new Date(room.createdAt).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
