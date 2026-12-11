import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";

interface AppShellProps {
  children: ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  const location = useLocation();
  const isReceiveRoute =
    location.pathname.startsWith("/receive/") ||
    location.pathname.startsWith("/file/") ||
    location.search.includes("mode=receive");

  return (
    <div className="min-h-screen flex flex-col bg-tech-grid text-[var(--text-primary)] transition-colors duration-150">
      <header className="h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
          >
            <span className="h-7 w-7 rounded-lg bg-[var(--accent)] text-white inline-flex items-center justify-center shadow-xs group-hover:bg-[var(--accent-hover)] transition-colors">
              <svg
                className="w-4 h-4 -rotate-45 translate-x-px -translate-y-px"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              AeroDrop
            </span>
            <span className="text-[10px] font-mono font-medium uppercase tracking-wider px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
              P2P
            </span>
          </Link>

          <nav
            aria-label="Primary transfer navigation"
            className="flex items-center gap-2"
          >
            <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <Link
                to="/"
                className={`h-7 px-3 inline-flex items-center rounded-md text-xs font-medium transition-colors ${
                  !isReceiveRoute
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Send
              </Link>
              <Link
                to="/?mode=receive"
                className={`h-7 px-3 inline-flex items-center rounded-md text-xs font-medium transition-colors ${
                  isReceiveRoute
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Receive
              </Link>
            </div>

            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="py-4 px-4 text-center border-t border-[var(--border-subtle)]/60">
        <p className="text-[11px] font-mono text-[var(--text-muted)] tracking-tight">
          WebRTC RTCDataChannel · DTLS Encrypted · 1 GB Max · Zero Server Storage
        </p>
      </footer>
    </div>
  );
}
