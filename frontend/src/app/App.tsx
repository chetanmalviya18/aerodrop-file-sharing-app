import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import AdminPage from "../pages/AdminPage";
import ReceiverPage from "../pages/ReceiverPage";
import SenderPage from "../pages/SenderPage";
import { ThemeProvider } from "../shared/theme/ThemeProvider";

function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/" element={<SenderPage />} />
          <Route path="/receive/:id" element={<ReceiverPage />} />
          <Route path="/file/:id" element={<ReceiverPage />} />
          <Route path="/admin-1822" element={<AdminPage />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
