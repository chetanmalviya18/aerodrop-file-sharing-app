import { formatBytes } from "../../../shared/utils/formatBytes";
import { useSessionHistory } from "../hooks/sessionHistoryContext";

export default function SessionActivityCard() {
  const { records, clearRecords } = useSessionHistory();

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Session Activity Ledger
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Ephemeral in-browser history · clears automatically on tab reload
          </p>
        </div>

        {records.length > 0 && (
          <button
            type="button"
            onClick={clearRecords}
            className="h-8 px-3 rounded-md text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors shrink-0"
          >
            Clear Ledger
          </button>
        )}
      </div>

      {records.length === 0 ? (
        <div className="py-14 px-6 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No transfers recorded in this session
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Completed, declined, or cancelled P2P sessions appear here automatically.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {records.map((item) => (
            <div
              key={item.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[var(--bg-canvas)]/50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-sm border shrink-0 ${
                    item.direction === "sent"
                      ? "border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  }`}
                >
                  {item.direction === "sent" ? "OUTBOUND" : "INBOUND"}
                </span>
                <p className="text-xs sm:text-sm font-medium text-[var(--text-primary)] truncate">
                  {item.fileName}
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono tabular-nums shrink-0 pl-0 sm:pl-4">
                <span className="text-[var(--text-secondary)]">
                  {formatBytes(item.fileSize)}
                </span>
                <span className="text-[var(--text-muted)]">
                  {new Date(item.timestamp).toLocaleTimeString()}
                </span>
                <span
                  className={`text-[10px] font-semibold uppercase ${
                    item.status === "completed"
                      ? "text-[var(--status-ok)]"
                      : "text-[var(--status-warn)]"
                  }`}
                >
                  {item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
