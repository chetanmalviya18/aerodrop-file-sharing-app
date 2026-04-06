/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/immutability */
import { useEffect, useState } from "react";
import axios from "axios";

export default function DashboardStats() {
  const [stats, setStats] = useState({
    totalFiles: 0,
    totalChunks: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const res = await axios.get("http://localhost:2000/api/files");

    const files = res.data;
    const totalFiles = files.length;
    const totalChunks = files.reduce(
      (sum: number, f: any) => sum + f.chunks.length,
      0,
    );

    setStats({ totalFiles, totalChunks });
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
      <div className="bg-white p-4 rounded-xl shadow">
        <h3 className="text-gray-500 text-sm">Total Files</h3>
        <p className="text-2xl font-bold">{stats.totalFiles}</p>
      </div>

      <div className="bg-white p-4 rounded-xl shadow">
        <h3 className="text-gray-500 text-sm">Total Chunks</h3>
        <p className="text-2xl font-bold">{stats.totalChunks}</p>
      </div>

      <div className="bg-white p-4 rounded-xl shadow">
        <h3 className="text-gray-500 text-sm">Replication</h3>
        <p className="text-2xl font-bold">2x</p>
      </div>
    </div>
  );
}
