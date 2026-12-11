import { useCallback, useState, type ReactNode } from "react";
import {
  SessionHistoryContext,
  type SessionTransferRecord,
} from "./sessionHistoryContext";

export function SessionHistoryProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<SessionTransferRecord[]>([]);

  const addRecord = useCallback(
    (entry: Omit<SessionTransferRecord, "id" | "timestamp">) => {
      const record: SessionTransferRecord = {
        ...entry,
        id:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
      };
      setRecords((prev) => [record, ...prev].slice(0, 20));
    },
    [],
  );

  const clearRecords = useCallback(() => {
    setRecords([]);
  }, []);

  return (
    <SessionHistoryContext.Provider
      value={{ records, addRecord, clearRecords }}
    >
      {children}
    </SessionHistoryContext.Provider>
  );
}
