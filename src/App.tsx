import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Upload from "./components/Upload";
// import FileList from "./components/FileList";
// import NodeStatus from "./components/NodeStatus";
// import DashboardStats from "./components/DashboardStats";
// import LiveLogs from "./components/LiveLogs";
import FileDownload from "./components/FileDownload";

function App() {
  return (
    <Router>
      <Routes>
        {/* Main Dashboard */}
        <Route
          path="/"
          element={
            <div className="min-h-screen bg-gray-100 p-6">
              <h1 className="text-3xl font-bold mb-6 text-center">
                Mini S3 Distributed Storage
              </h1>
              {/* <DashboardStats />
              <NodeStatus /> */}
              <Upload />
              {/* <LiveLogs />
              <FileList /> */}
            </div>
          }
        />

        {/* Public Download Page */}
        <Route path="/file/:id" element={<FileDownload />} />
      </Routes>
    </Router>
  );
}

export default App;
