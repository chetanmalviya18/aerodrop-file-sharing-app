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
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          System Monitor
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
          Live WebRTC signaling telemetry, ICE servers, and active rooms.
        </p>
      </div>

      <DashboardStats stats={stats} />
      <SignalingStatus
        signalingUp={signalingUp}
        iceServers={iceServers}
        maxFileSizeBytes={maxFileSizeBytes}
      />
      <ActiveRoomsList rooms={stats.rooms} />
      <LiveLogs />
    </AdminShell>
  );
}
