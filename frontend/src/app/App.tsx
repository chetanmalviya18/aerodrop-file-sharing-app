import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import AdminPage from "../pages/AdminPage";
import ReceiverPage from "../pages/ReceiverPage";
import SenderPage from "../pages/SenderPage";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<SenderPage />} />
        <Route path="/receive/:id" element={<ReceiverPage />} />
        <Route path="/file/:id" element={<ReceiverPage />} />
        <Route path="/admin-1822" element={<AdminPage />} />
      </Routes>
    </Router>
  );
}

export default App;
