import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import SenderPage from "../pages/SenderPage";
import ReceiverPage from "../pages/ReceiverPage";
import FileList from "../components/FileList";
import NodeStatus from "../components/NodeStatus";
import DashboardStats from "../components/DashboardStats";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<SenderPage />} />
        <Route path="/receive/:id" element={<ReceiverPage />} />
        <Route path="/file/:id" element={<ReceiverPage />} />
        <Route
          path="/admin-1822"
          element={
            <div className="min-h-screen bg-slate-100 p-6 font-sans">
              <h1 className="text-3xl font-extrabold mb-6 text-center text-slate-800 tracking-tight">
                AeroDrop System Dashboard
              </h1>
              <DashboardStats />
              <NodeStatus />
              <FileList />
            </div>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
