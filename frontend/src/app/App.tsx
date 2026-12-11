import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { SessionHistoryProvider } from "../features/transfer/hooks/SessionHistoryProvider";
import ReceiverPage from "../pages/ReceiverPage";
import SenderPage from "../pages/SenderPage";
import { ThemeProvider } from "../shared/theme/ThemeProvider";

function App() {
  return (
    <ThemeProvider>
      <SessionHistoryProvider>
        <Router>
          <Routes>
            <Route path="/" element={<SenderPage />} />
            <Route path="/receive/:id" element={<ReceiverPage />} />
            <Route path="/file/:id" element={<ReceiverPage />} />
          </Routes>
        </Router>
      </SessionHistoryProvider>
    </ThemeProvider>
  );
}

export default App;
