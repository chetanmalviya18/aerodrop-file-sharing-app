import { useEffect, useState } from "react";
import axios from "axios";

const nodes = [
  { name: "Node1", url: import.meta.env.VITE_NODE1_URL },
  { name: "Node2", url: import.meta.env.VITE_NODE2_URL },
  { name: "Node3", url: import.meta.env.VITE_NODE3_URL },
];

export default function NodeStatus() {
  const [status, setStatus] = useState<any>({});

  useEffect(() => {
    checkNodes();
  }, []);

  const checkNodes = async () => {
    const result: any = {};

    for (const node of nodes) {
      try {
        await axios.get(`${node.url}/health`);
        result[node.name] = "UP";
      } catch {
        result[node.name] = "DOWN";
      }
    }

    setStatus(result);
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow mb-6">
      <h2 className="text-xl font-semibold mb-2">Node Status</h2>

      <div className="flex gap-4">
        {nodes.map((node) => (
          <div
            key={node.name}
            className={`p-3 rounded-lg text-white ${
              status[node.name] === "UP" ? "bg-green-500" : "bg-red-500"
            }`}
          >
            {node.name}: {status[node.name] || "Checking..."}
          </div>
        ))}
      </div>
    </div>
  );
}
