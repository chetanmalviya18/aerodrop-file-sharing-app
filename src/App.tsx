import Upload from "./components/Upload";
import FileList from "./components/FileList";
import NodeStatus from "./components/NodeStatus";
import DashboardStats from "./components/DashboardStats";
import LiveLogs from "./components/LiveLogs";

function App() {
  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h1 className="text-3xl font-bold mb-6 text-center">
        Mini S3 Distributed Storage
      </h1>
      <DashboardStats />
      <NodeStatus />
      <Upload />
      <LiveLogs />
      <FileList />
    </div>
  );
}

export default App;
