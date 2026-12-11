import { Link } from "react-router-dom";
import ActiveRoomsList from "../features/admin/components/ActiveRoomsList";
import DashboardStats from "../features/admin/components/DashboardStats";
import LiveLogs from "../features/admin/components/LiveLogs";
import SignalingStatus from "../features/admin/components/SignalingStatus";
import { useRoomStats } from "../features/admin/hooks/useRoomStats";

export default function AdminPage() {
  const { stats, signalingUp, iceServers, maxFileSizeBytes } = useRoomStats();

  return (
    <div className="min-h-screen bg-slate-100 p-6 font-sans">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
              AeroDrop P2P System Dashboard
            </h1>
            <p className="text-sm text-slate-500">
              Real-time signaling telemetry with zero server file storage.
            </p>
          </div>
          <Link
            to="/"
            className="px-4 py-2 rounded-xl text-sm font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Back to AeroDrop
          </Link>
        </div>

        <DashboardStats stats={stats} />
        <SignalingStatus
          signalingUp={signalingUp}
          iceServers={iceServers}
          maxFileSizeBytes={maxFileSizeBytes}
        />
        <ActiveRoomsList rooms={stats.rooms} />
        <LiveLogs />
      </div>
    </div>
  );
}
