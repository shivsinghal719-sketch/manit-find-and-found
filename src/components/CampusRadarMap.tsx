import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, ShieldCheck, X } from 'lucide-react';
import { CAMPUS_LOCATIONS, CampusLocation, LostFoundItem } from '../types';

interface CampusRadarMapProps {
  items: LostFoundItem[];
  selectedLocation: CampusLocation | 'All';
  onSelectLocation: (loc: CampusLocation | 'All') => void;
  onClose: () => void;
}

export const CampusRadarMap: React.FC<CampusRadarMapProps> = ({
  items,
  selectedLocation,
  onSelectLocation,
  onClose,
}) => {
  const [hoveredLoc, setHoveredLoc] = useState<CampusLocation | null>(null);

  const countByLoc = (loc: CampusLocation) => {
    const active = items.filter((i) => i.location === loc && i.status !== 'returned');
    return {
      total: active.length,
      lost: active.filter((i) => i.status === 'lost').length,
      found: active.filter((i) => i.status === 'found').length,
    };
  };

  const activeInfo = hoveredLoc
    ? CAMPUS_LOCATIONS.find((l) => l.name === hoveredLoc)
    : selectedLocation !== 'All'
      ? CAMPUS_LOCATIONS.find((l) => l.name === selectedLocation)
      : null;

  return (
    <motion.section
      initial={{ opacity: 0, height: 0, y: -12 }}
      animate={{ opacity: 1, height: 'auto', y: 0 }}
      exit={{ opacity: 0, height: 0, y: -12 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 mx-auto max-w-7xl overflow-hidden px-4 pb-6 sm:px-6"
    >
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)]/90 p-5 backdrop-blur-xl sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.9)]" />
              <h2 className="font-display text-lg font-black uppercase tracking-tight">
                Interactive MANIT Campus Radar
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Click any hotspot pin to filter the feed by building &amp; inspect the nearest safe handover desk.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {selectedLocation !== 'All' && (
              <button
                onClick={() => onSelectLocation('All')}
                className="rounded-full border border-violet-500/40 bg-violet-500/10 px-3 py-1 font-mono text-[11px] font-medium text-violet-300 transition hover:bg-violet-500/20"
              >
                Clear: {selectedLocation}
              </button>
            )}
            <button
              onClick={onClose}
              className="glass-pill rounded-full p-1.5 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
              aria-label="Close campus radar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Stylized SVG Radar */}
          <div className="relative h-64 overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0c0c10] lg:col-span-8 sm:h-72">
            {/* Radar Rings */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="h-full w-full opacity-45"
            >
              <defs>
                <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(167,139,250,0.22)" />
                  <stop offset="100%" stopColor="rgba(10,10,14,0)" />
                </radialGradient>
              </defs>
              <rect width="100" height="100" fill="url(#radarGlow)" />
              <circle cx="50" cy="50" r="18" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.3" strokeDasharray="1.5 1.5" />
              <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="0.3" />
              <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.3" strokeDasharray="2 2" />
              {/* Stylized campus main road lines */}
              <path
                d="M16 24 Q34 42 52 36 T76 66"
                fill="none"
                stroke="rgba(167,139,250,0.35)"
                strokeWidth="0.5"
                strokeDasharray="1 1"
              />
              <path
                d="M24 70 L58 58 L52 36 L44 24"
                fill="none"
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="0.4"
              />
            </svg>

            {/* Pulsing Campus Hotspot Pins */}
            {CAMPUS_LOCATIONS.map((loc) => {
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
                <motion.button
                  key={loc.name}
                  type="button"
                  onClick={() =>
                    onSelectLocation(isSelected ? 'All' : loc.name)
                  }
                  onMouseEnter={() => setHoveredLoc(loc.name)}
                  onMouseLeave={() => setHoveredLoc(null)}
                  whileHover={{ scale: 1.15 }}
                  whileTap={{ scale: 0.95 }}
                  style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                >
                  <div className="relative flex flex-col items-center">
                    {counts.total > 0 && (
                      <span
                        className={`absolute -inset-2 animate-ping rounded-full opacity-35 ${pinColor}`}
                      />
                    )}
                    <div
                      className={`relative flex h-7 min-w-[28px] items-center justify-center rounded-full border-2 px-1.5 font-mono text-[10px] font-bold text-white shadow-lg transition ${
                        isSelected
                          ? 'border-white bg-violet-600 scale-110'
                          : isHovered
                            ? 'border-white/90 bg-zinc-900'
                            : 'border-white/30 bg-zinc-900/90'
                      }`}
                    >
                      <span className={`mr-1 h-1.5 w-1.5 rounded-full ${pinColor}`} />
                      {counts.total}
                    </div>
                    <span className="mt-1 whitespace-nowrap rounded-full bg-black/75 px-2 py-0.5 font-mono text-[9px] font-medium text-zinc-200 backdrop-blur-sm">
                      {loc.short}
                    </span>
                  </div>
                </motion.button>
              );
            })}

            {/* Radar legend */}
            <div className="absolute bottom-3 left-3 flex items-center gap-3 rounded-full bg-black/70 px-3 py-1 font-mono text-[10px] text-zinc-300 backdrop-blur-md">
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

          {/* Right Info Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-4 lg:col-span-4">
            <AnimatePresence mode="wait">
              {activeInfo ? (
                <motion.div
                  key={activeInfo.name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center gap-2 text-violet-400">
                    <MapPin className="h-4 w-4" />
                    <span className="font-mono text-[11px] uppercase tracking-wider">
                      Selected Zone
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-xl font-black">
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
                  <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Recommended Safe Desk
                    </div>
                    <p className="mt-1 text-xs font-medium text-[var(--text-primary)]">
                      {activeInfo.safeDesk}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      CCTV-covered public meetup point for OTP handovers.
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex h-full flex-col justify-center"
                >
                  <ShieldCheck className="h-7 w-7 text-emerald-400" />
                  <h3 className="mt-3 font-display text-lg font-bold">
                    Safe Meetup Protocol
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Never share your hostel room number or phone publicly. Hover or click any
                    MANIT zone on the radar to see active items and its verified security desk.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {CAMPUS_LOCATIONS.slice(0, 6).map((loc) => (
                <button
                  key={loc.name}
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
