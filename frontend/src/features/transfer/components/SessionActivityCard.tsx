import { formatBytes } from "../../../shared/utils/formatBytes";
import { useSessionHistory } from "../hooks/sessionHistoryContext";

export default function SessionActivityCard() {
  const { records, clearRecords } = useSessionHistory();

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Session Activity
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Local browser memory only · never stored on server
          </p>
        </div>

        {records.length > 0 && (
          <button
            type="button"
            onClick={clearRecords}
            className="h-7 px-2.5 rounded-lg text-[11px] font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {records.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-8 px-4 text-center">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            No transfers in this session yet
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            Completed or cancelled transfers will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
          {records.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded border ${
                    item.direction === "sent"
                      ? "border-blue-500/30 bg-blue-500/10 text-[var(--accent)]"
                      : "border-purple-500/30 bg-purple-500/10 text-purple-400"
                  }`}
                >
                  {item.direction}
                </span>

                <span
                  className={`text-[10px] font-mono font-semibold uppercase ${
                    item.status === "completed"
                      ? "text-emerald-500"
                      : "text-amber-500"
                  }`}
                >
                  {item.status}
                </span>
              </div>

              <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                {item.fileName}
              </p>

              <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] mt-1 tabular-nums">
                <span>{formatBytes(item.fileSize)}</span>
                <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
