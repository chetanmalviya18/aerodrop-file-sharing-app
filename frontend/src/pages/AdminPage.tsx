import AppShell from "../shared/components/AppShell";
import ActiveRoomsList from "../features/admin/components/ActiveRoomsList";
import DashboardStats from "../features/admin/components/DashboardStats";
import LiveLogs from "../features/admin/components/LiveLogs";
import SignalingStatus from "../features/admin/components/SignalingStatus";
import { useRoomStats } from "../features/admin/hooks/useRoomStats";

export default function AdminPage() {
  const { stats, signalingUp, iceServers, maxFileSizeBytes } = useRoomStats();

  return (
    <AppShell
      maxWidth="lg"
      navAction={{ label: "Back to Transfer", to: "/" }}
    >
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          System Monitor
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          Live WebRTC signaling telemetry with zero file persistence.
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
    </AppShell>
  );
}
