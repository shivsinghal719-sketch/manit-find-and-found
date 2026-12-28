import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  MapPin,
  ShieldCheck,
  X,
  ArrowDown,
  Maximize2,
  Minimize2,
  Crosshair,
  RotateCcw,
  Navigation,
  Map as MapIcon,
  Sun,
  Moon,
  ExternalLink,
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  CampusLocation,
  LostFoundItem,
  findNearestCampusLocation,
} from '../types';

// Bind MapLibre worker URL cleanly for both Vite dev and production builds
if (typeof (maplibregl as { setWorkerUrl?: (url: string) => void }).setWorkerUrl === 'function') {
  (maplibregl as { setWorkerUrl: (url: string) => void }).setWorkerUrl(maplibreWorkerUrl);
}

interface CampusRadarMapProps {
  items: LostFoundItem[];
  selectedLocation: CampusLocation | 'All';
  onSelectLocation: (loc: CampusLocation | 'All') => void;
  onSelectItem?: (item: LostFoundItem) => void;
  onClose: () => void;
}

const MANIT_CENTER: [number, number] = [77.4083, 23.2134];
const STYLE_LIGHT = 'https://tiles.openfreemap.org/styles/positron';
const STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';

export const CampusRadarMap: React.FC<CampusRadarMapProps> = ({
  items,
  selectedLocation,
  onSelectLocation,
  onSelectItem,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [expanded, setExpanded] = useState(false);
  const [darkMap, setDarkMap] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [userGps, setUserGps] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
    nearest: CampusLocation;
  } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');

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

  const activeInfo =
    selectedLocation !== 'All'
      ? CAMPUS_LOCATIONS.find((l) => l.name === selectedLocation) ?? null
      : null;
  const activeItems = activeInfo ? getLocItems(activeInfo.name) : [];

  // Initialize crisp, flat 2D top-down map of MANIT Bhopal
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: darkMap ? STYLE_DARK : STYLE_LIGHT,
      center: MANIT_CENTER,
      zoom: 15.6,
      minZoom: 13,
      maxZoom: 19,
      pitch: 0,
      bearing: 0,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false, showZoom: true }),
      'top-right',
    );
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right',
    );

    map.on('load', () => {
      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch light / dark flat map style
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.setStyle(darkMap ? STYLE_DARK : STYLE_LIGHT);
  }, [darkMap]);

  // Resize map smoothly on expand / collapse
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t = window.setTimeout(() => {
      map.resize();
    }, 120);
    return () => window.clearTimeout(t);
  }, [expanded]);

  // Lock body scroll & Escape to collapse when fullscreen
  useEffect(() => {
    if (!expanded) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded]);

  // Render crisp, readable 2D building zone markers + exact GPS pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    CAMPUS_LOCATIONS.forEach((loc) => {
      const counts = countByLoc(loc.name);
      const isSelected = selectedLocation === loc.name;
      const dotColor =
        counts.lost > 0 && counts.found === 0
          ? '#ef4444'
          : counts.found > 0 && counts.lost === 0
            ? '#10b981'
            : counts.total > 0
              ? '#f59e0b'
              : '#71717a';

      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute(
        'aria-label',
        `${loc.name}: ${counts.lost} lost, ${counts.found} found`,
      );
      el.style.cssText = `
        display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;
        background:${isSelected ? '#7c3aed' : darkMap ? '#18181b' : '#ffffff'};
        color:${isSelected ? '#ffffff' : darkMap ? '#f4f4f5' : '#09090b'};
        border:2px solid ${isSelected ? '#ffffff' : counts.total > 0 ? dotColor : darkMap ? '#3f3f46' : '#d4d4d8'};
        font-family:'Inter',system-ui,sans-serif;font-size:11px;font-weight:700;
        box-shadow:0 6px 18px rgba(0,0,0,${darkMap ? '0.5' : '0.18'});
        cursor:pointer;white-space:nowrap;transition:transform 140ms ease;
      `;
      el.innerHTML = `
        <span style="width:8px;height:8px;border-radius:50%;background:${dotColor};flex-shrink:0;"></span>
        <span>${loc.short}</span>
        ${
          counts.total > 0
            ? `<span style="padding:1px 6px;border-radius:999px;background:${isSelected ? 'rgba(255,255,255,0.22)' : dotColor + '22'};color:${isSelected ? '#fff' : dotColor};font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:800;">${counts.total}</span>`
            : ''
        }
      `;
      el.addEventListener('mouseenter', () => {
        el.style.transform = 'scale(1.06)';
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = 'scale(1)';
      });
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectLocation(isSelected ? 'All' : loc.name);
        map.flyTo({ center: [loc.lng, loc.lat], zoom: 16.8, duration: 650 });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([loc.lng, loc.lat])
        .addTo(map);
      markersRef.current.push(marker);
    });

    // Exact GPS-pinned item dots
    items
      .filter((it) => it.status !== 'returned' && it.lat !== undefined && it.lng !== undefined)
      .forEach((it) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.title = `GPS Pin: ${it.title}`;
        el.style.cssText = `
          width:18px;height:18px;border-radius:50%;border:2px solid #fff;
          background:${it.status === 'lost' ? '#ef4444' : '#10b981'};
          box-shadow:0 0 0 4px rgba(14,165,233,0.4),0 4px 12px rgba(0,0,0,0.35);
          cursor:pointer;
        `;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectItem?.(it);
        });
        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([it.lng!, it.lat!])
          .addTo(map);
        markersRef.current.push(marker);
      });
  }, [items, selectedLocation, mapReady, darkMap]);

  const handleSelectZone = (locName: CampusLocation) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.name === locName);
    if (!loc) return;
    onSelectLocation(selectedLocation === locName ? 'All' : locName);
    mapRef.current?.flyTo({
      center: [loc.lng, loc.lat],
      zoom: 16.8,
      duration: 650,
    });
  };

  const handleResetView = () => {
    mapRef.current?.flyTo({
      center: MANIT_CENTER,
      zoom: 15.6,
      duration: 600,
    });
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsError('GPS is not supported on this device.');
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

        const map = mapRef.current;
        if (map) {
          userMarkerRef.current?.remove();
          const el = document.createElement('div');
          el.style.cssText = 'display:flex;flex-direction:column;align-items:center;';
          el.innerHTML = `
            <span style="padding:2px 7px;border-radius:999px;background:#0ea5e9;color:#fff;font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:700;margin-bottom:3px;box-shadow:0 3px 10px rgba(14,165,233,0.5);">YOU</span>
            <span style="width:14px;height:14px;border-radius:50%;background:#0ea5e9;border:2.5px solid #fff;box-shadow:0 0 0 6px rgba(14,165,233,0.28);"></span>
          `;
          userMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat([lng, lat])
            .addTo(map);
          map.flyTo({ center: [lng, lat], zoom: 17, duration: 700 });
        }
      },
      (err) => {
        setGpsLoading(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Allow GPS access in your browser settings.'
            : 'Could not determine your GPS location right now.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const handleJumpToFeed = () => {
    if (expanded) setExpanded(false);
    window.setTimeout(() => {
      document
        .getElementById('campus-feed')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  return (
    <section
      style={
        expanded
          ? {
              position: 'fixed',
              inset: 0,
              zIndex: 70,
              height: '100dvh',
              width: '100vw',
              margin: 0,
            }
          : undefined
      }
      className={
        expanded
          ? 'flex flex-col bg-[var(--bg)] p-2 sm:p-4'
          : 'relative z-10 mx-auto max-w-7xl px-4 pb-6 sm:px-6'
      }
    >
      <div
        className={`flex flex-col rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)]/95 p-3 backdrop-blur-xl sm:p-5 ${
          expanded ? 'h-full w-full' : ''
        }`}
      >
        {/* Clean Header Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MapIcon className="h-4 w-4 shrink-0 text-violet-400" />
              <h2 className="font-display text-base font-black uppercase tracking-tight sm:text-lg">
                MANIT Campus Map
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Tap a building on the map or directory list to filter items &amp; get directions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={gpsLoading}
              className="flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 font-mono text-[10px] font-bold text-sky-500 transition hover:bg-sky-500/25 disabled:opacity-60"
            >
              <Crosshair className={`h-3.5 w-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>{gpsLoading ? 'Locating…' : 'Locate Me'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMap((d) => !d)}
              className="glass-pill flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              title="Toggle light or dark map style"
              aria-label="Toggle map theme"
            >
              {darkMap ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{darkMap ? 'Light Map' : 'Dark Map'}</span>
            </button>

            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="btn-bevel flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] font-bold"
            >
              {expanded ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Collapse</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Expand</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetView}
              className="glass-pill rounded-full p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Center on MANIT"
              title="Re-center map"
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

        {/* GPS Banner */}
        {(userGps || gpsError) && (
          <div
            className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs ${
              gpsError
                ? 'border-red-500/30 bg-red-500/10 text-red-400'
                : 'border-sky-500/30 bg-sky-500/10 text-sky-400'
            }`}
          >
            {gpsError ? (
              <span>{gpsError}</span>
            ) : (
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <Navigation className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Your GPS: {userGps?.lat.toFixed(5)}°, {userGps?.lng.toFixed(5)}° (±
                  {Math.round(userGps?.accuracy || 0)}m) · Nearest:{' '}
                  <strong>{userGps?.nearest}</strong>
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

        {/* Map + Clean Directory Sidebar */}
        <div
          className={`grid gap-4 lg:grid-cols-12 ${
            expanded ? 'min-h-0 flex-1 grid-rows-[1fr_auto] lg:grid-rows-1' : ''
          }`}
        >
          {/* Crisp 2D Map Stage */}
          <div
            className={`relative overflow-hidden rounded-2xl border border-[var(--border)] bg-zinc-200 dark:bg-zinc-900 lg:col-span-8 ${
              expanded ? 'h-full min-h-[340px] w-full' : 'h-[360px] sm:h-[420px]'
            }`}
          >
            <div ref={containerRef} className="h-full w-full" />

            {!mapReady && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[var(--bg-surface)]/85 text-center">
                <MapIcon className="h-7 w-7 animate-pulse text-violet-400" />
                <p className="mt-2 font-mono text-xs text-[var(--text-secondary)]">
                  Loading MANIT Bhopal map…
                </p>
              </div>
            )}

            {/* Simple Legend */}
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-3 rounded-full border border-black/10 bg-white/90 px-3 py-1 font-mono text-[10px] font-medium text-zinc-800 shadow backdrop-blur-md dark:border-white/15 dark:bg-black/80 dark:text-zinc-200">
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

          {/* Right Navigation Directory / Selected Zone Panel */}
          <div
            className={`flex flex-col overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-4 lg:col-span-4 ${
              expanded ? 'max-h-56 lg:max-h-none' : 'max-h-[420px]'
            }`}
          >
            <AnimatePresence mode="wait">
              {activeInfo ? (
                <motion.div
                  key={activeInfo.name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-1 flex-col"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-violet-400">
                      <MapPin className="h-3.5 w-3.5" />
                      Selected Zone
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLocation('All');
                        handleResetView();
                      }}
                      className="font-mono text-[10px] text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
                    >
                      All Zones
                    </button>
                  </div>

                  <h3 className="mt-1 font-display text-lg font-black">{activeInfo.name}</h3>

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

                  {/* Active Items in Zone */}
                  <div className="mt-3 flex-1 space-y-1.5">
                    {activeItems.length === 0 ? (
                      <p className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs text-[var(--text-muted)]">
                        No active lost or found reports here right now.
                      </p>
                    ) : (
                      activeItems.map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => {
                            if (expanded) setExpanded(false);
                            onSelectItem?.(it);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-left text-xs transition hover:border-violet-400/60"
                        >
                          <span className="truncate font-medium">{it.title}</span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                              it.status === 'lost'
                                ? 'bg-red-500/15 text-red-400'
                                : 'bg-emerald-500/15 text-emerald-400'
                            }`}
                          >
                            {it.status}
                          </span>
                        </button>
                      ))
                    )}
                  </div>

                  {/* Safe Desk & Google Maps Directions */}
                  <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Safe Handover Desk
                    </div>
                    <p className="mt-0.5 text-xs font-medium">{activeInfo.safeDesk}</p>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${activeInfo.lat},${activeInfo.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] font-bold text-sky-500 hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Walking Directions in Google Maps</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={handleJumpToFeed}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-violet-600 py-2 text-xs font-bold text-white transition hover:bg-violet-500"
                  >
                    <span>Show {activeItems.length} in Feed</span>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="directory"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-1 flex-col"
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Campus Directory
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {CAMPUS_LOCATIONS.length} zones
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {CAMPUS_LOCATIONS.map((loc) => {
                      const counts = countByLoc(loc.name);
                      return (
                        <button
                          key={loc.name}
                          type="button"
                          onClick={() => handleSelectZone(loc.name)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-left transition hover:border-violet-400/60"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold">{loc.name}</div>
                            <div className="truncate text-[10px] text-[var(--text-muted)]">
                              {loc.safeDesk}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 font-mono text-[10px] font-bold">
                            {counts.lost > 0 && (
                              <span className="rounded-full bg-red-500/15 px-1.5 py-0.5 text-red-400">
                                {counts.lost}L
                              </span>
                            )}
                            {counts.found > 0 && (
                              <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-emerald-400">
                                {counts.found}F
                              </span>
                            )}
                            {counts.total === 0 && (
                              <span className="text-[var(--text-muted)]">—</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
