import ActiveRoomsList from "../features/monitor/components/ActiveRoomsList";
import DashboardStats from "../features/monitor/components/DashboardStats";
import LiveLogs from "../features/monitor/components/LiveLogs";
import SignalingStatus from "../features/monitor/components/SignalingStatus";
import { useRoomStats } from "../features/monitor/hooks/useRoomStats";
import AdminShell from "../shared/components/AdminShell";

export default function MonitorPage() {
  const { stats, signalingUp, iceServers, maxFileSizeBytes } = useRoomStats();

  return (
    <AdminShell signalingUp={signalingUp}>
      <div className="space-y-6">
        <div className="pb-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Real-Time Diagnostics
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)] mt-1">
              Signaling Operations Workbench
            </h1>
          </div>
          <p className="text-xs font-mono text-[var(--text-secondary)]">
            Room coordination · ICE allocation · Event stream
          </p>
        </div>

        <section id="overview" aria-label="System overview metrics">
          <DashboardStats stats={stats} />
        </section>

        <section id="signaling" aria-label="Signaling and ICE status">
          <SignalingStatus
            signalingUp={signalingUp}
            iceServers={iceServers}
            maxFileSizeBytes={maxFileSizeBytes}
          />
        </section>

        <section id="rooms" aria-label="Active signaling rooms">
          <ActiveRoomsList rooms={stats.rooms} />
        </section>

        <section id="logs" aria-label="Signaling log stream">
          <LiveLogs />
        </section>
      </div>
    </AdminShell>
  );
}
