import { useEffect, useState } from "react";
import type { RoomSummary } from "../hooks/useRoomStats";

interface ActiveRoomsListProps {
  rooms: RoomSummary[];
}

type RoomFilter = "all" | "paired" | "waiting";

function formatRemainingTtl(expiresAt: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((expiresAt - nowMs) / 1000));
  if (diffSec === 0) return "Expired";
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export default function ActiveRoomsList({ rooms }: ActiveRoomsListProps) {
  const [filter, setFilter] = useState<RoomFilter>("all");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pairedCount = rooms.filter((r) => r.state === "paired").length;
  const waitingCount = rooms.filter((r) => r.state === "waiting").length;

  const filteredRooms = rooms.filter((room) => {
    if (filter === "all") return true;
    return room.state === filter;
  });

  const filterButtons: { key: RoomFilter; label: string; count: number }[] = [
    { key: "all", label: "All", count: rooms.length },
    { key: "paired", label: "Paired", count: pairedCount },
    { key: "waiting", label: "Waiting", count: waitingCount },
  ];

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Active Signaling Rooms
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Anonymized pairing state · zero filenames stored on server
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter rooms by signaling state"
          className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
        >
          {filterButtons.map((btn) => {
            const active = filter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(btn.key)}
                className={`h-7 px-2.5 rounded-sm text-[11px] font-mono transition-colors ${
                  active
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold border border-[var(--border-subtle)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent"
                }`}
              >
                {btn.label} ({btn.count})
              </button>
            );
          })}
        </div>
      </div>

      {filteredRooms.length === 0 ? (
        <div className="py-10 px-5 text-center">
          <p className="text-xs font-mono text-[var(--text-muted)]">
            {rooms.length === 0
              ? "No active P2P signaling rooms."
              : `No rooms matching "${filter}" state.`}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
                <th className="py-2.5 px-5 font-medium">Room Hash</th>
                <th className="py-2.5 px-4 font-medium">State</th>
                <th className="py-2.5 px-4 font-medium">Peers</th>
                <th className="py-2.5 px-4 font-medium">Created</th>
                <th className="py-2.5 px-5 font-medium text-right">
                  TTL Remaining
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs font-mono tabular-nums">
              {filteredRooms.map((room) => (
                <tr
                  key={room.roomIdPreview}
                  className="hover:bg-[var(--bg-canvas)]/50 transition-colors"
                >
                  <td className="py-3 px-5 font-semibold text-[var(--text-primary)]">
                    #{room.roomIdPreview}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[10px] font-semibold uppercase ${
                        room.state === "paired"
                          ? "border-teal-600/30 bg-teal-500/10 text-[var(--status-ok)]"
                          : room.state === "waiting"
                            ? "border-amber-600/30 bg-amber-500/10 text-[var(--status-warn)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                      }`}
                    >
                      {room.state}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[var(--text-secondary)]">
                    {room.peerCount}/2
                  </td>
                  <td className="py-3 px-4 text-[var(--text-secondary)]">
                    {new Date(room.createdAt).toLocaleTimeString()}
                  </td>
                  <td className="py-3 px-5 text-right text-[var(--text-primary)]">
                    {formatRemainingTtl(room.expiresAt, nowMs)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
