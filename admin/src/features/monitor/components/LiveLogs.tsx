import { useState } from "react";
import { useLiveLogs, type LogEntry } from "../hooks/useLiveLogs";

function getLogMessageTone(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("error") || lower.includes("failed") || lower.includes("rejected")) {
    return "text-red-400";
  }
  if (lower.includes("disconnect") || lower.includes("closed") || lower.includes("expired")) {
    return "text-amber-300";
  }
  return "text-emerald-400";
}

export default function LiveLogs() {
  const { logs } = useLiveLogs();
  const [query, setQuery] = useState("");
  const [paused, setPaused] = useState(false);
  const [frozenLogs, setFrozenLogs] = useState<LogEntry[]>([]);

  const handleTogglePause = () => {
    if (paused) {
      setPaused(false);
      setFrozenLogs([]);
    } else {
      setFrozenLogs(logs);
      setPaused(true);
    }
  };

  const activeBuffer = paused ? frozenLogs : logs;
  const normalizedQuery = query.trim().toLowerCase();
  const visibleLogs = normalizedQuery
    ? activeBuffer.filter(
        (entry) =>
          entry.message.toLowerCase().includes(normalizedQuery) ||
          entry.time.toLowerCase().includes(normalizedQuery),
      )
    : activeBuffer;

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Signaling Log Terminal
          </h2>
          <span className="text-[10px] font-mono text-[var(--text-muted)]">
            /api/logs · {visibleLogs.length}/{activeBuffer.length}
          </span>
          {paused && (
            <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded-sm border border-amber-600/30 bg-amber-500/10 text-[var(--status-warn)]">
              PAUSED
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter events..."
            aria-label="Filter signaling logs"
            className="h-8 w-full sm:w-56 px-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={handleTogglePause}
            className={`h-8 px-3 rounded-md text-xs font-mono font-medium border transition-colors shrink-0 ${
              paused
                ? "border-[var(--accent)] bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            }`}
          >
            {paused ? "Resume" : "Pause"}
          </button>
        </div>
      </div>

      <div className="p-4 h-80 overflow-y-auto font-mono text-[11.5px] leading-relaxed bg-[var(--bg-terminal)] text-zinc-200">
        {visibleLogs.length === 0 ? (
          <p className="text-zinc-500">
            {activeBuffer.length === 0
              ? "Waiting for signaling events..."
              : `No events matching "${query}".`}
          </p>
        ) : (
          visibleLogs.map((log, i) => (
            <div key={`${log.time}-${i}`} className="py-0.5 break-all">
              <span className="text-zinc-500">[{log.time}]</span>{" "}
              <span className={getLogMessageTone(log.message)}>
                {log.message}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
