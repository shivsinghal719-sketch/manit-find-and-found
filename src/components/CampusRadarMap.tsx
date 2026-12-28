import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  ShieldCheck,
  X,
  ArrowDown,
  Box,
  Crosshair,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Navigation,
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  CampusLocation,
  LostFoundItem,
  findNearestCampusLocation,
} from '../types';

interface CampusRadarMapProps {
  items: LostFoundItem[];
  selectedLocation: CampusLocation | 'All';
  onSelectLocation: (loc: CampusLocation | 'All') => void;
  onSelectItem?: (item: LostFoundItem) => void;
  onClose: () => void;
}

interface BuildingSpec {
  x: number; // % left on ground plane
  y: number; // % top on ground plane
  w: number; // px width
  d: number; // px depth
  h: number; // px extrusion height in 3D
  color: string;
}

const BUILDING_SPECS: Record<CampusLocation, BuildingSpec> = {
  'Main Gate': { x: 16, y: 24, w: 56, d: 32, h: 24, color: '#6366f1' },
  'Auditorium': { x: 46, y: 20, w: 66, d: 44, h: 32, color: '#a855f7' },
  'Academic Block': { x: 28, y: 48, w: 78, d: 46, h: 42, color: '#3b82f6' },
  'Library (LRC)': { x: 56, y: 38, w: 72, d: 48, h: 48, color: '#8b5cf6' },
  'Canteen / SAC': { x: 64, y: 62, w: 62, d: 40, h: 28, color: '#f59e0b' },
  'Sports Complex': { x: 24, y: 74, w: 76, d: 44, h: 22, color: '#10b981' },
  'Hostel Block': { x: 82, y: 72, w: 68, d: 52, h: 46, color: '#ec4899' },
  'Other': { x: 82, y: 26, w: 48, d: 38, h: 20, color: '#64748b' },
};

export const CampusRadarMap: React.FC<CampusRadarMapProps> = ({
  items,
  selectedLocation,
  onSelectLocation,
  onSelectItem,
  onClose,
}) => {
  const [hoveredLoc, setHoveredLoc] = useState<CampusLocation | null>(null);
  const [is3D, setIs3D] = useState(true);
  const [rotX, setRotX] = useState(52);
  const [rotZ, setRotZ] = useState(-24);
  const [zoom, setZoom] = useState(0.95);
  const [userGps, setUserGps] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
    nearest: CampusLocation;
  } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');

  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origRotX: number;
    origRotZ: number;
    moved: boolean;
  }>({ dragging: false, startX: 0, startY: 0, origRotX: 52, origRotZ: -24, moved: false });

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

  const activeLocName =
    hoveredLoc ?? (selectedLocation !== 'All' ? selectedLocation : null);
  const activeInfo = activeLocName
    ? CAMPUS_LOCATIONS.find((l) => l.name === activeLocName) ?? null
    : null;
  const activeItems = activeLocName ? getLocItems(activeLocName) : [];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!is3D) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origRotX: rotX,
      origRotZ: rotZ,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging || !is3D) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragRef.current.moved = true;
    const nextZ = Math.max(-75, Math.min(75, dragRef.current.origRotZ - dx * 0.35));
    const nextX = Math.max(20, Math.min(68, dragRef.current.origRotX - dy * 0.25));
    setRotZ(nextZ);
    setRotX(nextX);
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsError('GPS not supported on this device.');
      return;
    }
    setGpsLoading(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const nearest = findNearestCampusLocation(lat, lng);
        setUserGps({ lat, lng, accuracy: pos.coords.accuracy, nearest });
        onSelectLocation(nearest);
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied.'
            : 'Could not determine GPS location.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const handleResetView = () => {
    setRotX(52);
    setRotZ(-24);
    setZoom(0.95);
    setIs3D(true);
  };

  const handleJumpToFeed = () => {
    document
      .getElementById('campus-feed')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
        {/* Header & 3D Controls */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Box className="h-4 w-4 shrink-0 text-violet-400" />
              <h2 className="font-display text-base font-black uppercase tracking-tight sm:text-lg">
                3D MANIT Campus Map
              </h2>
              <span className="hidden rounded-full bg-violet-500/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-violet-300 sm:inline">
                Interactive
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {is3D
                ? 'Drag to rotate the 3D campus · Click any building pin to filter · Use GPS to locate yourself.'
                : 'Flat radar view · Tap any building pin or use GPS to pinpoint your nearest zone.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={gpsLoading}
              className="flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 font-mono text-[10px] font-bold text-sky-400 transition hover:bg-sky-500/25 disabled:opacity-60"
            >
              <Crosshair className={`h-3.5 w-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>{gpsLoading ? 'Locating…' : 'Locate Me'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIs3D((v) => !v)}
              className={`rounded-full border px-3 py-1.5 font-mono text-[10px] font-bold transition ${
                is3D
                  ? 'border-violet-400/50 bg-violet-500/20 text-violet-300'
                  : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {is3D ? '3D View' : '2D View'}
            </button>

            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
              className="glass-pill rounded-full p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Zoom in"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
              className="glass-pill rounded-full p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Zoom out"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="glass-pill rounded-full p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Reset 3D camera"
              title="Reset view"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="glass-pill rounded-full p-1.5 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
              aria-label="Close campus map"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {(userGps || gpsError) && (
          <div
            className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs ${
              gpsError
                ? 'border-red-500/30 bg-red-500/10 text-red-400'
                : 'border-sky-500/30 bg-sky-500/10 text-sky-300'
            }`}
          >
            {gpsError ? (
              <span>{gpsError}</span>
            ) : (
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <Navigation className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>
                  GPS: {userGps?.lat.toFixed(5)}°, {userGps?.lng.toFixed(5)}° (±
                  {Math.round(userGps?.accuracy || 0)}m) · Nearest zone:{' '}
                  <strong className="text-white">{userGps?.nearest}</strong>
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setUserGps(null);
                setGpsError('');
              }}
              className="font-mono text-[10px] underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Interactive 3D Viewport */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ perspective: is3D ? '1100px' : 'none' }}
            className={`relative flex h-[340px] w-full select-none items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)] bg-[radial-gradient(ellipse_at_center,#171426_0%,#09090d_72%)] sm:h-[390px] lg:col-span-8 ${
              is3D ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
          >
            {/* 3D Transformed Campus Ground Plane */}
            <div
              style={{
                width: '540px',
                height: '360px',
                transformStyle: 'preserve-3d',
                transform: is3D
                  ? `scale(${zoom}) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`
                  : `scale(${Math.min(zoom, 0.92)})`,
                transition: dragRef.current.dragging
                  ? 'none'
                  : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative shrink-0 rounded-[28px] border border-violet-400/25 bg-[#101018]/95 shadow-[0_35px_90px_rgba(0,0,0,0.85)]"
            >
              {/* Thick 3D slab edge underneath ground plane */}
              {is3D && (
                <div
                  style={{
                    transform: 'translateZ(-16px)',
                  }}
                  className="pointer-events-none absolute inset-0 rounded-[28px] border border-violet-500/20 bg-[#07070b] shadow-[0_0_60px_rgba(139,92,246,0.16)]"
                />
              )}

              {/* Campus ground grid */}
              <div
                className="pointer-events-none absolute inset-0 rounded-[28px] opacity-30"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(167,139,250,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(167,139,250,0.22) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />

              {/* Circular Campus Radar Rings */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[140px] w-[140px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-violet-400/25" />
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />

              {/* Rotating radar beam on ground plane */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className="pointer-events-none absolute left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25"
                style={{
                  background:
                    'conic-gradient(from 0deg, rgba(167,139,250,0.45) 0deg, rgba(167,139,250,0.06) 45deg, transparent 70deg, transparent 360deg)',
                }}
              />

              {/* Glowing Campus Roads SVG */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
              >
                <line x1="16" y1="24" x2="46" y2="20" stroke="#8b5cf6" strokeWidth="0.6" strokeDasharray="1.8 1.5" />
                <line x1="16" y1="24" x2="28" y2="48" stroke="#64748b" strokeWidth="0.6" />
                <line x1="28" y1="48" x2="56" y2="38" stroke="#8b5cf6" strokeWidth="0.7" strokeDasharray="1.8 1.5" />
                <line x1="56" y1="38" x2="64" y2="62" stroke="#94a3b8" strokeWidth="0.6" />
                <line x1="64" y1="62" x2="82" y2="72" stroke="#8b5cf6" strokeWidth="0.7" strokeDasharray="1.8 1.5" />
                <line x1="28" y1="48" x2="24" y2="74" stroke="#64748b" strokeWidth="0.6" />
                <line x1="46" y1="20" x2="56" y2="38" stroke="#64748b" strokeWidth="0.55" />
                <line x1="56" y1="38" x2="82" y2="26" stroke="#64748b" strokeWidth="0.45" strokeDasharray="1.2 1.5" />
              </svg>

              {/* Extruded 3D Buildings + Floating Pins */}
              {CAMPUS_LOCATIONS.map((loc) => {
                const b = BUILDING_SPECS[loc.name];
                const counts = countByLoc(loc.name);
                const isSelected = selectedLocation === loc.name;
                const isHovered = hoveredLoc === loc.name;
                const isUserHere = userGps?.nearest === loc.name;
                const pinColor =
                  counts.lost > 0 && counts.found === 0
                    ? 'bg-red-500'
                    : counts.found > 0 && counts.lost === 0
                      ? 'bg-emerald-500'
                      : counts.total > 0
                        ? 'bg-amber-400'
                        : 'bg-zinc-500';
                const extrudeH = is3D ? b.h + (isSelected ? 14 : isHovered ? 6 : 0) : 0;

                return (
                  <div
                    key={loc.name}
                    style={{
                      left: `${b.x}%`,
                      top: `${b.y}%`,
                      width: `${b.w}px`,
                      height: `${b.d}px`,
                      transformStyle: 'preserve-3d',
                      transform: 'translate(-50%, -50%)',
                    }}
                    className="absolute"
                  >
                    {/* Ground shadow */}
                    <div
                      className="pointer-events-none absolute inset-0 rounded-lg blur-md transition-opacity"
                      style={{
                        background: isSelected ? b.color : 'rgba(0,0,0,0.65)',
                        opacity: isSelected ? 0.55 : 0.45,
                      }}
                    />

                    {/* Extruded 3D front wall */}
                    {is3D && (
                      <div
                        style={{
                          height: `${extrudeH}px`,
                          bottom: 0,
                          left: 0,
                          right: 0,
                          transformOrigin: 'bottom',
                          transform: 'rotateX(-90deg)',
                          background: `linear-gradient(to top, rgba(9,9,13,0.92), ${b.color}88)`,
                        }}
                        className="pointer-events-none absolute rounded-b-sm border border-white/15"
                      />
                    )}

                    {/* Extruded 3D right wall */}
                    {is3D && (
                      <div
                        style={{
                          width: `${extrudeH}px`,
                          top: 0,
                          bottom: 0,
                          right: 0,
                          transformOrigin: 'right',
                          transform: 'rotateY(90deg)',
                          background: `linear-gradient(to left, rgba(9,9,13,0.9), ${b.color}55)`,
                        }}
                        className="pointer-events-none absolute border border-white/10"
                      />
                    )}

                    {/* Extruded 3D left wall */}
                    {is3D && (
                      <div
                        style={{
                          width: `${extrudeH}px`,
                          top: 0,
                          bottom: 0,
                          left: 0,
                          transformOrigin: 'left',
                          transform: 'rotateY(-90deg)',
                          background: `linear-gradient(to right, rgba(9,9,13,0.85), ${b.color}66)`,
                        }}
                        className="pointer-events-none absolute border border-white/10"
                      />
                    )}

                    {/* Building Roof (clickable) */}
                    <button
                      type="button"
                      onClick={() => onSelectLocation(isSelected ? 'All' : loc.name)}
                      onMouseEnter={() => setHoveredLoc(loc.name)}
                      onMouseLeave={() => setHoveredLoc(null)}
                      style={{
                        transform: is3D ? `translateZ(${extrudeH}px)` : 'none',
                        background: isSelected
                          ? `linear-gradient(135deg, ${b.color}, #7c3aed)`
                          : `linear-gradient(135deg, ${b.color}cc, rgba(24,24,32,0.92))`,
                        boxShadow: isSelected
                          ? `0 0 22px ${b.color}`
                          : 'inset 0 1px 0 rgba(255,255,255,0.28)',
                      }}
                      aria-label={`${loc.name}: ${counts.lost} lost, ${counts.found} found`}
                      className={`absolute inset-0 flex flex-col items-center justify-center rounded-lg border transition-all duration-300 focus:outline-none ${
                        isSelected
                          ? 'border-white'
                          : isHovered
                            ? 'border-white/80'
                            : 'border-white/25'
                      }`}
                    >
                      <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-white drop-shadow">
                        {loc.short}
                      </span>
                    </button>

                    {/* Floating Vertical Pin Beacon */}
                    <button
                      type="button"
                      onClick={() => onSelectLocation(isSelected ? 'All' : loc.name)}
                      onMouseEnter={() => setHoveredLoc(loc.name)}
                      onMouseLeave={() => setHoveredLoc(null)}
                      style={{
                        left: '50%',
                        top: '50%',
                        transform: is3D
                          ? `translate(-50%, -50%) translateZ(${extrudeH + 26}px) rotateZ(${-rotZ}deg) rotateX(${-rotX}deg)`
                          : 'translate(-50%, -145%)',
                      }}
                      className="pointer-events-auto absolute z-20 flex flex-col items-center focus:outline-none"
                    >
                      <div className="relative flex items-center">
                        {counts.total > 0 && (
                          <span
                            className={`pointer-events-none absolute -inset-1.5 animate-ping rounded-full opacity-35 ${pinColor}`}
                          />
                        )}
                        <span
                          className={`relative flex h-6 min-w-[30px] items-center justify-center gap-1 rounded-full border-2 px-1.5 font-mono text-[10px] font-bold text-white shadow-xl ${
                            isSelected
                              ? 'scale-110 border-white bg-violet-600'
                              : 'border-white/40 bg-zinc-950/90'
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${pinColor}`} />
                          {counts.total}
                        </span>
                      </div>

                      {isUserHere && (
                        <span className="mt-1 rounded-full bg-sky-500 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase text-white shadow-lg">
                          YOU
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Bottom HUD overlay */}
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap items-center gap-2.5 rounded-full border border-white/10 bg-black/80 px-3 py-1 font-mono text-[10px] text-zinc-300 backdrop-blur-md">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-red-500" /> Lost
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Found
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> Both
              </span>
              {is3D && (
                <span className="hidden text-zinc-400 sm:inline">
                  · Drag to orbit ({Math.round(rotZ)}°)
                </span>
              )}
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
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-violet-400">
                      <MapPin className="h-4 w-4" />
                      <span className="font-mono text-[11px] uppercase tracking-wider">
                        {selectedLocation === activeInfo.name ? 'Filtered Zone' : 'Preview Zone'}
                      </span>
                    </div>
                    {selectedLocation === activeInfo.name && (
                      <button
                        type="button"
                        onClick={() => onSelectLocation('All')}
                        className="font-mono text-[10px] text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
                      >
                        Clear
                      </button>
                    )}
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

                  {activeItems.length > 0 && (
                    <div className="mt-3 max-h-28 space-y-1.5 overflow-y-auto pr-1">
                      {activeItems.slice(0, 4).map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => onSelectItem?.(it)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-[11px] transition hover:border-violet-400/60"
                        >
                          <span className="flex min-w-0 items-center gap-1.5 truncate font-medium">
                            {it.lat !== undefined && (
                              <Crosshair className="h-3 w-3 shrink-0 text-sky-400" />
                            )}
                            <span className="truncate">{it.title}</span>
                          </span>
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
                    3D Campus Safety Map
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Rotate the 3D MANIT campus to inspect building hotspots, or tap{' '}
                    <strong>Locate Me</strong> to pinpoint your exact GPS coordinates and jump to
                    the nearest building.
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
