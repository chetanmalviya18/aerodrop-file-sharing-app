import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Upload from "./components/Upload";
import FileDownload from "./components/FileDownload";
// In sab components ko delete mat karna, inko admin route par dikhayenge!
// import FileList from "./components/FileList";
// import NodeStatus from "./components/NodeStatus";
// import DashboardStats from "./components/DashboardStats";
// import LiveLogs from "./components/LiveLogs";

function App() {
  return (
    <Router>
      <Routes>
        {/* Main User Facing Route - Clean AeroDrop Upload UI */}
        {/* Maine wrapper div hata diya hai kyunki Upload.tsx khud ko center kar lega */}
        <Route path="/" element={<Upload />} />

        {/* Public Download Page */}
        <Route path="/file/:id" element={<FileDownload />} />

        {/* 🔥 VIVA PRO-TIP: Secret Admin Dashboard Route */}
        {/* Viva mein jab sir pooche "Tumhare nodes ka kya status hai?", tab /admin khol dena */}
        {/*
        <Route 
          path="/admin" 
          element={
            <div className="min-h-screen bg-slate-100 p-6 font-sans">
              <h1 className="text-3xl font-extrabold mb-6 text-center text-slate-800 tracking-tight">
                 AeroDrop System Dashboard
              </h1>
              <DashboardStats />
              <NodeStatus />
              <LiveLogs />
              <FileList />
            </div>
          } 
        />
        */}
      </Routes>
    </Router>
  );
}

export default App;
