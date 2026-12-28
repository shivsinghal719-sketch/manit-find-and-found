import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, ShieldCheck, X, ArrowDown, Radar } from 'lucide-react';
import { CAMPUS_LOCATIONS, CampusLocation, LostFoundItem } from '../types';

interface CampusRadarMapProps {
  items: LostFoundItem[];
  selectedLocation: CampusLocation | 'All';
  onSelectLocation: (loc: CampusLocation | 'All') => void;
  onSelectItem?: (item: LostFoundItem) => void;
  onClose: () => void;
}

// Well-spaced pin coordinates inside a padded frame so pins never clip or overlap on mobile/desktop
const MAP_COORDS: Record<CampusLocation, { x: number; y: number }> = {
  'Main Gate': { x: 16, y: 26 },
  'Auditorium': { x: 46, y: 20 },
  'Academic Block': { x: 30, y: 48 },
  'Library (LRC)': { x: 56, y: 38 },
  'Canteen / SAC': { x: 64, y: 60 },
  'Sports Complex': { x: 24, y: 74 },
  'Hostel Block': { x: 80, y: 72 },
  'Other': { x: 82, y: 26 },
};

export const CampusRadarMap: React.FC<CampusRadarMapProps> = ({
  items,
  selectedLocation,
  onSelectLocation,
  onSelectItem,
  onClose,
}) => {
  const [hoveredLoc, setHoveredLoc] = useState<CampusLocation | null>(null);

  const getLocItems = (loc: CampusLocation) =>
    items.filter((i) => i.location === loc && i.status !== 'returned');

  const countByLoc = (loc: CampusLocation) => {
    const active = getLocItems(loc);
    return {
      total: active.length,
      lost: active.filter((i) => i.status === 'lost').length,
      found: active.filter((i) => i.status === 'found').length,
    };
  };

  const activeLocName = hoveredLoc ?? (selectedLocation !== 'All' ? selectedLocation : null);
  const activeInfo = activeLocName
    ? CAMPUS_LOCATIONS.find((l) => l.name === activeLocName) ?? null
    : null;
  const activeItems = activeLocName ? getLocItems(activeLocName) : [];

  const handleJumpToFeed = () => {
    document.getElementById('campus-feed')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 mx-auto max-w-7xl px-4 pb-6 sm:px-6"
    >
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)]/95 p-4 backdrop-blur-xl sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Radar className="h-4 w-4 shrink-0 text-violet-400" />
              <h2 className="font-display text-base font-black uppercase tracking-tight sm:text-lg">
                MANIT Campus Radar
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Tap any building pin to filter active reports &amp; inspect the nearest safe handover desk.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {selectedLocation !== 'All' && (
              <button
                type="button"
                onClick={() => onSelectLocation('All')}
                className="rounded-full border border-violet-500/40 bg-violet-500/15 px-3 py-1 font-mono text-[11px] font-medium text-violet-300 transition hover:bg-violet-500/25"
              >
                Clear: {selectedLocation}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="glass-pill rounded-full p-1.5 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
              aria-label="Close campus radar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Properly Proportioned Campus Radar Stage */}
          <div className="relative h-[300px] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0b0b10] sm:h-[340px] lg:col-span-8">
            {/* Subtle square grid inside radar */}
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            />

            {/* Perfect CSS Concentric Radar Rings (never distorted!) */}
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[140px] w-[140px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/15" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[390px] w-[390px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/10" />

            {/* Ambient center glow */}
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
              style={{ background: 'rgba(167,139,250,0.16)' }}
            />

            {/* Rotating conic radar sweep */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(167,139,250,0.45) 0deg, rgba(167,139,250,0.06) 45deg, transparent 70deg, transparent 360deg)',
              }}
            />

            {/* Campus path lines matching exact pin coordinates */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
            >
              <line x1="16" y1="26" x2="46" y2="20" stroke="rgba(167,139,250,0.45)" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
              <line x1="16" y1="26" x2="30" y2="48" stroke="rgba(255,255,255,0.2)" strokeWidth="0.4" />
              <line x1="30" y1="48" x2="56" y2="38" stroke="rgba(167,139,250,0.45)" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
              <line x1="56" y1="38" x2="64" y2="60" stroke="rgba(255,255,255,0.22)" strokeWidth="0.4" />
              <line x1="64" y1="60" x2="80" y2="72" stroke="rgba(167,139,250,0.45)" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
              <line x1="30" y1="48" x2="24" y2="74" stroke="rgba(255,255,255,0.18)" strokeWidth="0.4" />
              <line x1="46" y1="20" x2="56" y2="38" stroke="rgba(255,255,255,0.18)" strokeWidth="0.4" />
              <line x1="56" y1="38" x2="82" y2="26" stroke="rgba(255,255,255,0.15)" strokeWidth="0.35" strokeDasharray="1 1.5" />
            </svg>

            {/* Interactive Hotspot Pins */}
            {CAMPUS_LOCATIONS.map((loc) => {
              const coord = MAP_COORDS[loc.name];
              const counts = countByLoc(loc.name);
              const isSelected = selectedLocation === loc.name;
              const isHovered = hoveredLoc === loc.name;
              const pinColor =
                counts.lost > 0 && counts.found === 0
                  ? 'bg-red-500'
                  : counts.found > 0 && counts.lost === 0
                    ? 'bg-emerald-500'
                    : counts.total > 0
                      ? 'bg-amber-400'
                      : 'bg-zinc-500';

              return (
                <button
                  key={loc.name}
                  type="button"
                  onClick={() => onSelectLocation(isSelected ? 'All' : loc.name)}
                  onMouseEnter={() => setHoveredLoc(loc.name)}
                  onMouseLeave={() => setHoveredLoc(null)}
                  onFocus={() => setHoveredLoc(loc.name)}
                  onBlur={() => setHoveredLoc(null)}
                  style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
                  aria-label={`${loc.name}: ${counts.lost} lost, ${counts.found} found`}
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 hover:scale-110 active:scale-95 focus:outline-none"
                >
                  <div className="relative flex flex-col items-center">
                    {counts.total > 0 && (
                      <span
                        className={`pointer-events-none absolute -top-1 h-9 w-9 animate-ping rounded-full opacity-25 ${pinColor}`}
                      />
                    )}
                    <div
                      className={`relative flex h-7 min-w-[34px] items-center justify-center rounded-full border-2 px-2 font-mono text-[10px] font-bold text-white shadow-lg transition ${
                        isSelected
                          ? 'scale-110 border-white bg-violet-600 shadow-violet-500/40'
                          : isHovered
                            ? 'border-white/90 bg-zinc-800'
                            : 'border-white/30 bg-zinc-900/95'
                      }`}
                    >
                      <span className={`mr-1 h-1.5 w-1.5 rounded-full ${pinColor}`} />
                      {counts.total}
                    </div>
                    <span
                      className={`mt-1 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold backdrop-blur-sm transition ${
                        isSelected
                          ? 'bg-violet-600/90 text-white'
                          : 'bg-black/80 text-zinc-200'
                      }`}
                    >
                      {loc.short}
                    </span>
                  </div>
                </button>
              );
            })}

            {/* Radar legend */}
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-3 rounded-full border border-white/10 bg-black/80 px-3 py-1 font-mono text-[10px] text-zinc-300 backdrop-blur-md">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-red-500" /> Lost
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Found
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> Both
              </span>
            </div>
          </div>

          {/* Right Info & Active Items Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-4 lg:col-span-4">
            <AnimatePresence mode="wait">
              {activeInfo ? (
                <motion.div
                  key={activeInfo.name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col"
                >
                  <div className="flex items-center gap-2 text-violet-400">
                    <MapPin className="h-4 w-4" />
                    <span className="font-mono text-[11px] uppercase tracking-wider">
                      {selectedLocation === activeInfo.name ? 'Filtered Zone' : 'Preview Zone'}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-black sm:text-xl">
                    {activeInfo.name}
                  </h3>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-2.5">
                      <div className="font-mono text-[10px] text-red-400">LOST</div>
                      <div className="font-display text-2xl font-black text-red-400">
                        {countByLoc(activeInfo.name).lost}
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2.5">
                      <div className="font-mono text-[10px] text-emerald-400">FOUND</div>
                      <div className="font-display text-2xl font-black text-emerald-400">
                        {countByLoc(activeInfo.name).found}
                      </div>
                    </div>
                  </div>

                  {/* Quick-open active items in this zone */}
                  {activeItems.length > 0 && (
                    <div className="mt-3 max-h-24 space-y-1.5 overflow-y-auto pr-1">
                      {activeItems.slice(0, 3).map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => onSelectItem?.(it)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-[11px] transition hover:border-violet-400/60"
                        >
                          <span className="truncate font-medium">{it.title}</span>
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                              it.status === 'lost'
                                ? 'bg-red-500/15 text-red-400'
                                : 'bg-emerald-500/15 text-emerald-400'
                            }`}
                          >
                            {it.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Safe Handover Desk
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                      {activeInfo.safeDesk}
                    </p>
                  </div>

                  {selectedLocation === activeInfo.name && (
                    <button
                      type="button"
                      onClick={handleJumpToFeed}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-violet-600 py-2 text-xs font-bold text-white transition hover:bg-violet-500"
                    >
                      <span>View {activeItems.length} in Feed</span>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex h-full flex-col justify-center py-2"
                >
                  <ShieldCheck className="h-7 w-7 text-emerald-400" />
                  <h3 className="mt-2.5 font-display text-lg font-bold">
                    Safe Meetup Protocol
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Never share your hostel room number or phone publicly. Tap any MANIT zone on
                    the radar to filter active items and view its CCTV-covered security desk.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Zone Chips */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {CAMPUS_LOCATIONS.map((loc) => (
                <button
                  key={loc.name}
                  type="button"
                  onClick={() =>
                    onSelectLocation(selectedLocation === loc.name ? 'All' : loc.name)
                  }
                  className={`rounded-full px-2.5 py-1 font-mono text-[10px] transition ${
                    selectedLocation === loc.name
                      ? 'bg-violet-500 text-white'
                      : 'border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-violet-400/50'
                  }`}
                >
                  {loc.short}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
