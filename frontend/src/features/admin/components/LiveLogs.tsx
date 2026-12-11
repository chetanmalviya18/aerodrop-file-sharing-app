import { useLiveLogs } from "../hooks/useLiveLogs";

export default function LiveLogs() {
  const { logs } = useLiveLogs();

  return (
    <div className="bg-slate-950 text-emerald-400 p-4 rounded-xl h-64 overflow-y-auto font-mono text-xs border border-slate-800">
      <h2 className="text-white font-semibold mb-2">Live Signaling Logs</h2>
      {logs.length === 0 ? (
        <p className="text-slate-500">Waiting for signaling events...</p>
      ) : (
        logs.map((log, i) => (
          <div key={`${log.time}-${i}`} className="py-0.5">
            <span className="text-slate-500">[{log.time}]</span> {log.message}
          </div>
        ))
      )}
    </div>
  );
}
