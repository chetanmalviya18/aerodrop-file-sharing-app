import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  MAX_FILE_SIZE_BYTES,
  formatLimitLabel,
} from "../../features/transfer/domain/protocol";
import { useSessionHistory } from "../../features/transfer/hooks/sessionHistoryContext";
import ThemeToggle from "./ThemeToggle";

interface AppShellProps {
  children: ReactNode;
  pageTitle?: string;
  statusSlot?: ReactNode;
  maxFileSizeBytes?: number;
}

type ActiveNav = "send" | "receive" | "activity";

export default function AppShell({
  children,
  pageTitle,
  statusSlot,
  maxFileSizeBytes = MAX_FILE_SIZE_BYTES,
}: AppShellProps) {
  const location = useLocation();
  const { records } = useSessionHistory();

  const searchMode = new URLSearchParams(location.search).get("mode");
  const isReceiveRoute =
    location.pathname.startsWith("/receive/") ||
    location.pathname.startsWith("/file/") ||
    searchMode === "receive";
  const isActivityRoute = searchMode === "activity";

  const activeNav: ActiveNav = isReceiveRoute
    ? "receive"
    : isActivityRoute
      ? "activity"
      : "send";

  const resolvedTitle =
    pageTitle ??
    (activeNav === "receive"
      ? "Receive Workspace"
      : activeNav === "activity"
        ? "Session Activity"
        : "Send Transfer");

  const navItems: {
    key: ActiveNav;
    label: string;
    to: string;
    badge?: number;
  }[] = [
    { key: "send", label: "Send Files", to: "/" },
    { key: "receive", label: "Receive", to: "/?mode=receive" },
    {
      key: "activity",
      label: "Activity",
      to: "/?mode=activity",
      badge: records.length > 0 ? records.length : undefined,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-150">
      {/* Desktop Split Rail */}
      <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 h-screen">
        <div className="h-12 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm"
          >
            <span className="h-6 w-6 rounded-sm bg-[var(--accent)] text-white inline-flex items-center justify-center group-hover:bg-[var(--accent-hover)] transition-colors">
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
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              AeroDrop
            </span>
          </Link>
          <span className="text-[10px] font-mono font-medium uppercase tracking-wider px-1.5 py-0.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
            P2P
          </span>
        </div>

        <nav
          aria-label="Workstation navigation"
          className="px-3 py-5 flex-1 space-y-1"
        >
          <p className="px-3 mb-2 text-[10px] font-mono font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Workstation
          </p>
          {navItems.map((item) => {
            const active = activeNav === item.key;
            return (
              <Link
                key={item.key}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between px-3 py-2 text-xs font-medium border-l-2 transition-colors rounded-r-md ${
                  active
                    ? "border-[var(--accent)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]"
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border-subtle)] space-y-3">
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 space-y-1">
            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Transport Spec
            </p>
            <p className="text-[11px] font-mono text-[var(--text-secondary)]">
              RTCDataChannel · DTLS 1.2+
            </p>
            <p className="text-[11px] font-mono text-[var(--text-muted)]">
              {formatLimitLabel(maxFileSizeBytes)} Max · Zero Storage
            </p>
          </div>
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile Topbar + Tabs */}
      <header className="md:hidden border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 z-30">
        <div className="h-12 px-4 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2">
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
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              P2P
            </span>
          </Link>
          <ThemeToggle compact />
        </div>
        <nav
          aria-label="Mobile workstation navigation"
          className="grid grid-cols-3 border-t border-[var(--border-subtle)]"
        >
          {navItems.map((item) => {
            const active = activeNav === item.key;
            return (
              <Link
                key={item.key}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={`h-10 inline-flex items-center justify-center gap-1.5 text-xs font-medium border-b-2 transition-colors ${
                  active
                    ? "border-[var(--accent)] text-[var(--text-primary)] bg-[var(--bg-canvas)]/60 font-semibold"
                    : "border-transparent text-[var(--text-secondary)]"
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                    ({item.badge})
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Fluid Right Stage */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="h-12 px-5 md:px-10 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-mono min-w-0">
            <span className="text-[var(--text-muted)] hidden sm:inline">
              aerodrop.p2p
            </span>
            <span className="text-[var(--text-muted)] hidden sm:inline">/</span>
            <span className="font-medium text-[var(--text-primary)] truncate">
              {resolvedTitle}
            </span>
          </div>
          <div className="shrink-0">
            {statusSlot ?? (
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                E2E DTLS · NO CLOUD
              </span>
            )}
          </div>
        </div>

        <main className="flex-1 w-full max-w-5xl px-5 py-6 md:px-10 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
