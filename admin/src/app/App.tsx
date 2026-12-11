import MonitorPage from "../pages/MonitorPage";
import { ThemeProvider } from "../shared/theme/ThemeProvider";

export default function App() {
  return (
    <ThemeProvider>
      <MonitorPage />
    </ThemeProvider>
  );
}
