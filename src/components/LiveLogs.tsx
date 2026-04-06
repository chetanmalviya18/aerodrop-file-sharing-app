/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/immutability */
import { useEffect, useState } from "react";
import axios from "axios";

export default function LiveLogs() {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchLogs();
    }, 1000); // every 1 sec

    return () => clearInterval(interval);
  }, []);

  const fetchLogs = async () => {
    const res = await axios.get("http://localhost:2000/api/logs");
    setLogs(res.data.reverse());
  };

  return (
    <div className="bg-black text-green-400 p-4 rounded-xl mt-6 h-64 overflow-y-auto font-mono text-sm">
      <h2 className="text-white mb-2">Live Logs</h2>

      {logs.map((log, i) => (
        <div key={i}>
          [{log.time}] {log.message}
        </div>
      ))}
    </div>
  );
}
