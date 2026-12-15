import { useEffect, useState } from "react";
import { api, type IceConfigResponse } from "../../../shared/config/api";

export interface RoomSummary {
  roomIdPreview: string;
  state: "waiting" | "paired" | "closed";
  peerCount: number;
  createdAt: number;
  expiresAt: number;
}

export interface RoomStats {
  activeRooms: number;
  waitingRooms: number;
  pairedRooms: number;
  connectedPeers: number;
  rooms: RoomSummary[];
}

const EMPTY_STATS: RoomStats = {
  activeRooms: 0,
  waitingRooms: 0,
  pairedRooms: 0,
  connectedPeers: 0,
  rooms: [],
};

export function useRoomStats(pollIntervalMs = 3000) {
  const [stats, setStats] = useState<RoomStats>(EMPTY_STATS);
  const [signalingUp, setSignalingUp] = useState<boolean | null>(null);
  const [iceServers, setIceServers] = useState<RTCIceServer[]>([]);
  const [maxFileSizeBytes, setMaxFileSizeBytes] = useState<number>(
    2 * 1024 * 1024 * 1024,
  );

  useEffect(() => {
    let cancelled = false;

    const loadSystemData = async () => {
      try {
        const [healthRes, statsRes, iceRes] = await Promise.all([
          api.get<{ status: string }>("/health"),
          api.get<RoomStats>("/rooms/stats"),
          api.get<IceConfigResponse>("/ice-config"),
        ]);

        if (cancelled) return;
        setSignalingUp(healthRes.data.status === "OK");
        setStats(statsRes.data);
        setIceServers(iceRes.data.iceServers);
        setMaxFileSizeBytes(iceRes.data.maxFileSizeBytes);
      } catch {
        if (!cancelled) {
          setSignalingUp(false);
        }
      }
    };

    void loadSystemData();
    const timer = setInterval(() => {
      void loadSystemData();
    }, pollIntervalMs);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pollIntervalMs]);

  return {
    stats,
    signalingUp,
    iceServers,
    maxFileSizeBytes,
  };
}
