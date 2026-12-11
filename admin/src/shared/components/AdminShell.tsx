import type { ReactNode } from "react";
import ThemeToggle from "./ThemeToggle";

interface AdminShellProps {
  children: ReactNode;
  signalingUp: boolean | null;
}

export default function AdminShell({ children, signalingUp }: AdminShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-tech-grid text-[var(--text-primary)] transition-colors duration-150">
      <header className="h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5">
            <span className="h-7 w-7 rounded-lg bg-[var(--accent)] text-white inline-flex items-center justify-center shadow-xs">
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
            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border border-blue-500/30 bg-blue-500/10 text-[var(--accent)]">
              ADMIN
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[11px] font-mono ${
                signalingUp === null
                  ? "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                  : signalingUp
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                    : "border-red-500/30 bg-red-500/10 text-red-500"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  signalingUp === null
                    ? "bg-[var(--text-muted)]"
                    : signalingUp
                      ? "bg-emerald-500 animate-pulse"
                      : "bg-red-500"
                }`}
              />
              {signalingUp === null
                ? "Checking..."
                : signalingUp
                  ? "Signaling Live"
                  : "Signaling Offline"}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="py-4 px-4 text-center border-t border-[var(--border-subtle)]/60">
        <p className="text-[11px] font-mono text-[var(--text-muted)] tracking-tight">
          AeroDrop Admin Console · Anonymized Signaling Telemetry · Zero File Persistence
        </p>
      </footer>
    </div>
  );
}
