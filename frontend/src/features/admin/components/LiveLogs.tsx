import { useLiveLogs } from "../hooks/useLiveLogs";

export default function LiveLogs() {
  const { logs } = useLiveLogs();

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 flex items-center justify-between">
        <h2 className="text-xs font-semibold text-[var(--text-primary)]">
          Signaling Log Stream
        </h2>
        <span className="text-[10px] font-mono text-[var(--text-muted)]">
          /api/logs · latest 100
        </span>
      </div>

      <div className="p-4 h-64 overflow-y-auto font-mono text-[11px] leading-relaxed bg-[#09090B] text-zinc-200">
        {logs.length === 0 ? (
          <p className="text-zinc-500">Waiting for signaling events...</p>
        ) : (
          logs.map((log, i) => (
            <div key={`${log.time}-${i}`} className="py-0.5 break-all">
              <span className="text-zinc-500">[{log.time}]</span>{" "}
              <span className="text-emerald-400">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
