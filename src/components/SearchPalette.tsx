import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, MapPin, ShieldCheck, ArrowRight } from 'lucide-react';
import { ItemStatus, LostFoundItem } from '../types';

interface SearchPaletteProps {
  open: boolean;
  items: LostFoundItem[];
  onClose: () => void;
  onSelectItem: (item: LostFoundItem) => void;
}

const QUICK_CHIPS = [
  'ID Card',
  'Earbuds',
  'Calculator',
  'Keys',
  'LRC',
  'Hostel',
  'Wallet',
  'Notes',
];

export const SearchPalette: React.FC<SearchPaletteProps> = ({
  open,
  items,
  onClose,
  onSelectItem,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ItemStatus | 'all'>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setFilter('all');
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const matches = items.filter((item) => {
    if (filter !== 'all' && item.status !== filter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.specificSpot.toLowerCase().includes(q)
    );
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-14 backdrop-blur-md sm:pt-20"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search campus items"
            initial={{ opacity: 0, scale: 0.95, y: -16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
          >
            {/* Top Search Bar */}
            <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
              <Search className="h-5 w-5 shrink-0 text-violet-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID cards, chargers, keys, LRC, hostel blocks…"
                className="w-full bg-transparent text-base font-medium outline-none placeholder:text-[var(--text-muted)] sm:text-lg"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={onClose}
                className="rounded-lg border border-[var(--border)] px-2 py-1 font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                ESC
              </button>
            </div>

            {/* Quick Query Chips */}
            <div className="flex items-center gap-2 overflow-x-auto border-b border-[var(--border)] px-5 py-3 no-scrollbar">
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Quick:
              </span>
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  onClick={() => setQuery(chip)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    query.toLowerCase() === chip.toLowerCase()
                      ? 'border-violet-400 bg-violet-500/20 text-violet-300'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Split body: filter rail + thumbnail results */}
            <div className="grid max-h-[60vh] overflow-hidden sm:grid-cols-12">
              <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--border)] p-3 sm:col-span-3 sm:flex-col sm:border-b-0 sm:border-r sm:p-4">
                {(['all', 'lost', 'found', 'returned'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`flex shrink-0 items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold capitalize transition ${
                      filter === status
                        ? 'bg-violet-500/15 text-violet-400'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/70'
                    }`}
                  >
                    <span>{status === 'all' ? 'All Items' : status}</span>
                    <span className="ml-2 font-mono text-[10px] opacity-70">
                      {status === 'all'
                        ? items.length
                        : items.filter((i) => i.status === status).length}
                    </span>
                  </button>
                ))}
              </div>

              <div className="max-h-[52vh] overflow-y-auto p-4 sm:col-span-9">
                {matches.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Search className="h-8 w-8 text-[var(--text-muted)]" />
                    <p className="mt-3 text-sm font-medium">No matching items found</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Try another keyword like &quot;LRC&quot;, &quot;ID&quot;, or &quot;Keys&quot;.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {matches.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          onSelectItem(item);
                          onClose();
                        }}
                        className="group flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/40 p-2.5 text-left transition hover:border-violet-400/50 hover:bg-[var(--bg-elevated)]"
                      >
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className={`h-full w-full object-cover ${
                                item.sensitive ? 'scale-125 blur-md' : ''
                              }`}
                            />
                          )}
                          <span
                            className={`absolute bottom-1 left-1 h-2 w-2 rounded-full ${
                              item.status === 'lost'
                                ? 'bg-red-500'
                                : item.status === 'found'
                                  ? 'bg-emerald-500'
                                  : 'bg-violet-400'
                            }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-display text-sm font-bold">
                              {item.title}
                            </span>
                            {item.posterVerified && (
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                            <span className="flex items-center gap-0.5 truncate">
                              <MapPin className="h-2.5 w-2.5" />
                              {item.location}
                            </span>
                            <span>·</span>
                            <span>{item.category}</span>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-violet-400" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
