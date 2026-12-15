import type { ReactNode } from "react";
import ThemeToggle from "./ThemeToggle";

interface AdminShellProps {
  children: ReactNode;
  signalingUp: boolean | null;
}

const SECTION_LINKS = [
  { href: "#overview", label: "Overview Metrics" },
  { href: "#signaling", label: "Signaling & ICE" },
  { href: "#rooms", label: "Active Rooms" },
  { href: "#logs", label: "Log Terminal" },
];

export default function AdminShell({ children, signalingUp }: AdminShellProps) {
  const statusText =
    signalingUp === null
      ? "CHECKING"
      : signalingUp
        ? "SIGNALING UP"
        : "SIGNALING DOWN";

  const statusTone =
    signalingUp === null
      ? "text-[var(--text-muted)]"
      : signalingUp
        ? "text-[var(--status-ok)]"
        : "text-[var(--status-err)]";

  const dotTone =
    signalingUp === null
      ? "bg-[var(--text-muted)]"
      : signalingUp
        ? "bg-[var(--status-ok)] animate-pulse"
        : "bg-[var(--status-err)]";

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-150">
      {/* Desktop Operations Rail */}
      <aside className="hidden md:flex md:w-56 lg:w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 h-screen">
        <div className="h-12 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 min-w-0">
            <span className="h-6 w-6 rounded-sm bg-[var(--accent)] text-white inline-flex items-center justify-center shrink-0">
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 17L17 7M17 7H8M17 7V16"
                />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-tight truncate">
              AeroDrop
            </span>
          </div>
          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-sm border border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)] shrink-0">
            OPS
          </span>
        </div>

        <nav
          aria-label="Operations sections"
          className="px-3 py-5 flex-1 space-y-1"
        >
          <p className="px-3 mb-2 text-[10px] font-mono font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Workbench
          </p>
          {SECTION_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="flex items-center px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] rounded-md transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="p-4 border-t border-[var(--border-subtle)] space-y-3">
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Control Plane
              </span>
              <span className={`h-2 w-2 rounded-full ${dotTone}`} />
            </div>
            <p className={`text-[11px] font-mono font-semibold ${statusTone}`}>
              {statusText}
            </p>
            <p className="text-[10px] font-mono text-[var(--text-muted)]">
              Stats 3s · Logs 1.5s
            </p>
          </div>

          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 z-30">
        <div className="h-12 px-4 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            <span className="h-6 w-6 rounded-sm bg-[var(--accent)] text-white inline-flex items-center justify-center">
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 17L17 7M17 7H8M17 7V16"
                />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-tight">AeroDrop</span>
            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-sm border border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]">
              OPS
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold ${statusTone}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${dotTone}`} />
              {statusText}
            </span>
            <ThemeToggle compact />
          </div>
        </div>
      </header>

      {/* Main Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="h-12 px-5 md:px-8 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-mono min-w-0">
            <span className="text-[var(--text-muted)] hidden sm:inline">
              aerodrop.ops
            </span>
            <span className="text-[var(--text-muted)] hidden sm:inline">/</span>
            <span className="font-medium text-[var(--text-primary)] truncate">
              Signaling Telemetry Console
            </span>
          </div>
          <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
            ANONYMIZED · ZERO FILE LOGGING
          </span>
        </div>

        <main className="flex-1 w-full max-w-7xl mx-auto px-5 py-6 md:px-8 md:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
