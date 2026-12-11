import { createContext, useContext } from "react";
import type { ConnectionRouteMode } from "../infrastructure/PeerTransferEngine";

export type SessionTransferStatus =
  | "completed"
  | "cancelled"
  | "declined"
  | "error";

export interface SessionTransferRecord {
  id: string;
  direction: "sent" | "received";
  fileName: string;
  fileSize: number;
  status: SessionTransferStatus;
  routeMode: ConnectionRouteMode;
  timestamp: number;
}

export interface SessionHistoryContextValue {
  records: SessionTransferRecord[];
  addRecord: (entry: Omit<SessionTransferRecord, "id" | "timestamp">) => void;
  clearRecords: () => void;
}

export const SessionHistoryContext =
  createContext<SessionHistoryContextValue | null>(null);

export function useSessionHistory(): SessionHistoryContextValue {
  const ctx = useContext(SessionHistoryContext);
  if (!ctx) {
    throw new Error(
      "useSessionHistory must be used within a SessionHistoryProvider.",
    );
  }
  return ctx;
}
