import { useEffect, useState } from "react";
import { api } from "../../../shared/config/api";

export interface LogEntry {
  time: string;
  message: string;
}

export function useLiveLogs(pollIntervalMs = 1500) {
  const [logs, setLogs] = useState<LogEntry[]>([]);

  useEffect(() => {
    let cancelled = false;

    const loadLogs = async () => {
      try {
        const res = await api.get<LogEntry[]>("/logs");
        if (!cancelled && Array.isArray(res.data)) {
          setLogs([...res.data].reverse());
        }
      } catch {
        // Keep last visible log buffer if polling fails temporarily
      }
    };

    void loadLogs();
    const timer = setInterval(() => {
      void loadLogs();
    }, pollIntervalMs);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pollIntervalMs]);

  return { logs };
}
