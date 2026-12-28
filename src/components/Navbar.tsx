import React from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  ShieldCheck,
  Sun,
  Moon,
  Plus,
  Inbox,
  LogOut,
} from 'lucide-react';
import { CampusUser } from '../types';

interface NavbarProps {
  dark: boolean;
  onToggleTheme: () => void;
  user: CampusUser | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenSearch: () => void;
  onOpenPost: (initialType?: 'lost' | 'found') => void;
  onOpenDashboard: () => void;
  pendingClaimsCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  dark,
  onToggleTheme,
  user,
  onOpenAuth,
  onLogout,
  onOpenSearch,
  onOpenPost,
  onOpenDashboard,
  pendingClaimsCount,
}) => {
  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-30 w-full border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        {/* Brand */}
        <a
          href="#top"
          className="group flex shrink-0 items-center gap-2 focus:outline-none sm:gap-2.5"
        >
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)]">
            <span className="font-mono text-xs font-bold text-violet-400">M</span>
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-sm font-black tracking-tight sm:text-lg">
              MANIT<span className="text-violet-400">/</span>L&amp;F
            </span>
            <span className="hidden font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)] sm:block">
              Safe Campus Board
            </span>
          </div>
        </a>

        {/* Desktop Command Search Pill (min-w-0 prevents flex overflow) */}
        <button
          onClick={onOpenSearch}
          className="glass-pill group hidden min-w-0 max-w-md flex-1 items-center justify-between gap-3 rounded-full px-3.5 py-2 text-left text-sm text-[var(--text-secondary)] transition hover:border-violet-400/50 hover:text-[var(--text-primary)] sm:flex"
          aria-label="Open search palette"
        >
          <span className="flex min-w-0 items-center gap-2.5 truncate">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition group-hover:text-violet-400" />
            <span className="truncate">Search IDs, earbuds, LRC, keys…</span>
          </span>
          <kbd className="hidden shrink-0 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)] md:inline-block">
            ⌘K
          </kbd>
        </button>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Mobile Search Icon */}
          <button
            onClick={onOpenSearch}
            className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:border-violet-400/50 hover:text-[var(--text-primary)] sm:hidden"
            aria-label="Search campus items"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            onClick={onToggleTheme}
            className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <>
              <button
                onClick={onOpenDashboard}
                className="glass-pill relative flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-violet-400/50 sm:px-3"
                title="My posts & claim requests"
                aria-label="Open My Hub"
              >
                <Inbox className="h-3.5 w-3.5 text-violet-400" />
                <span className="hidden sm:inline">My Hub</span>
                {pendingClaimsCount > 0 && (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-500 px-1 font-mono text-[10px] font-bold text-white">
                    {pendingClaimsCount}
                  </span>
                )}
              </button>

              <div className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 lg:flex">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  {user.rollNo}
                </span>
                <button
                  onClick={onLogout}
                  className="ml-1 rounded-full p-0.5 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-3 w-3" />
                </button>
              </div>
            </>
          ) : (
            <button
              onClick={onOpenAuth}
              className="glass-pill flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-violet-400/50 sm:px-3.5"
              aria-label="Verify MANIT ID"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Verify ID</span>
            </button>
          )}

          <button
            onClick={() => onOpenPost('lost')}
            className="btn-bevel flex h-9 items-center gap-1 rounded-full px-3 text-xs font-bold tracking-tight sm:px-4 sm:text-sm"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Report Item</span>
            <span className="sm:hidden">Post</span>
          </button>
        </div>
      </div>
    </motion.header>
  );
};
