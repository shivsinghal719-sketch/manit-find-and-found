import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

// Explicitly bind MapLibre worker URL so Vite dev & prod both load 3D tiles cleanly
if (typeof (maplibregl as { setWorkerUrl?: (url: string) => void }).setWorkerUrl === 'function') {
  (maplibregl as { setWorkerUrl: (url: string) => void }).setWorkerUrl(maplibreWorkerUrl);
}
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
  Box,
  Layers,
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

const MANIT_CENTER: [number, number] = [77.4083, 23.2134];

const STYLE_LIBERTY = 'https://tiles.openfreemap.org/styles/liberty';
const STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';

function ensure3DBuildingLayer(map: maplibregl.Map, darkStyle: boolean) {
  const style = map.getStyle();
  if (!style?.layers) return;

  // Check if OpenFreeMap's built-in 3d building layer already exists
  const existing3d = style.layers.find((l: maplibregl.LayerSpecification) => l.type === 'fill-extrusion');
  if (existing3d) {
    try {
      map.setPaintProperty(
        existing3d.id,
        'fill-extrusion-opacity',
        0.92,
      );
    } catch {
      // ignore if read-only expression
    }
    return;
  }

  // Otherwise add a crisp 3D extrusion layer over the openmaptiles building source
  const sourceName = style.sources?.openmaptiles
    ? 'openmaptiles'
    : Object.keys(style.sources || {}).find(
        (k) => style.sources[k]?.type === 'vector',
      );
  if (!sourceName) return;

  const firstSymbolLayer = style.layers.find(
    (l: maplibregl.LayerSpecification) =>
      l.type === 'symbol' && (l.layout as Record<string, unknown>)?.['text-field'],
  )?.id;

  if (!map.getLayer('manit-3d-buildings')) {
    map.addLayer(
      {
        id: 'manit-3d-buildings',
        source: sourceName,
        'source-layer': 'building',
        type: 'fill-extrusion',
        minzoom: 13.5,
        paint: {
          'fill-extrusion-color': darkStyle
            ? [
                'interpolate',
                ['linear'],
                ['coalesce', ['get', 'render_height'], 12],
                0,
                '#312e81',
                20,
                '#6d28d9',
                45,
                '#a78bfa',
              ]
            : [
                'interpolate',
                ['linear'],
                ['coalesce', ['get', 'render_height'], 12],
                0,
                '#d6d3d1',
                15,
                '#c4b5fd',
                35,
                '#818cf8',
              ],
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 12],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.88,
        },
      },
      firstSymbolLayer,
    );
  }
}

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
  const [is3D, setIs3D] = useState(true);
  const [darkMap, setDarkMap] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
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

  // Initialize real 3D MapLibre map centered on MANIT Bhopal
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: darkMap ? STYLE_DARK : STYLE_LIBERTY,
        center: MANIT_CENTER,
        zoom: 15.8,
        pitch: 58,
        bearing: -20,
        maxPitch: 82,
        attributionControl: false,
      });

      map.addControl(
        new maplibregl.NavigationControl({ visualizePitch: true }),
        'top-right',
      );
      map.addControl(
        new maplibregl.AttributionControl({ compact: true }),
        'bottom-right',
      );

      map.on('load', () => {
        ensure3DBuildingLayer(map, darkMap);
        setMapReady(true);
      });

      map.on('style.load', () => {
        ensure3DBuildingLayer(map, darkMap);
      });

      map.on('error', (ev: { error?: unknown }) => {
        if (ev?.error && String(ev.error).toLowerCase().includes('webgl')) {
          setMapError(
            'WebGL is unavailable in this browser environment. Try enabling hardware acceleration to view real 3D buildings.',
          );
        }
      });

      mapRef.current = map;
    } catch (err) {
      setMapError(
        err instanceof Error
          ? err.message
          : 'Unable to initialize 3D map viewer.',
      );
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch map style (Liberty detailed 3D vs Dark 3D)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.setStyle(darkMap ? STYLE_DARK : STYLE_LIBERTY);
  }, [darkMap]);

  // Resize map smoothly & tilt camera on Expand / Collapse
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t = window.setTimeout(() => {
      map.resize();
      if (expanded && is3D) {
        map.easeTo({ pitch: 64, zoom: Math.max(map.getZoom(), 16.2), duration: 700 });
      }
    }, 180);
    return () => window.clearTimeout(t);
  }, [expanded]);

  // Toggle 3D / 2D camera pitch
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.easeTo({
      pitch: is3D ? (expanded ? 64 : 58) : 0,
      bearing: is3D ? -20 : 0,
      duration: 600,
    });
  }, [is3D]);

  // Lock body scroll when fullscreen expanded & support Escape to collapse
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

  // Render live building zone markers + exact GPS item pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Campus Zone Markers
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
        display:flex;flex-direction:column;align-items:center;cursor:pointer;
        border:none;background:transparent;padding:0;transform-origin:bottom center;
        transition:transform 150ms ease;
      `;
      el.innerHTML = `
        <div style="
          display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;
          background:${isSelected ? '#7c3aed' : 'rgba(15,15,22,0.9)'};
          border:2px solid ${isSelected ? '#ffffff' : 'rgba(255,255,255,0.45)'};
          color:#fff;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;
          box-shadow:0 8px 22px rgba(0,0,0,0.45);white-space:nowrap;
        ">
          <span style="width:7px;height:7px;border-radius:50%;background:${dotColor};display:inline-block;"></span>
          <span>${loc.short}</span>
          <span style="opacity:.85;">${counts.total}</span>
        </div>
        <div style="width:2px;height:14px;background:${isSelected ? '#a78bfa' : 'rgba(255,255,255,0.6)'};"></div>
        <div style="width:7px;height:7px;border-radius:50%;background:${dotColor};border:1.5px solid #fff;box-shadow:0 0 10px ${dotColor};"></div>
      `;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectLocation(isSelected ? 'All' : loc.name);
        map.flyTo({
          center: [loc.lng, loc.lat],
          zoom: 17.1,
          pitch: is3D ? 66 : 0,
          duration: 900,
        });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([loc.lng, loc.lat])
        .addTo(map);
      markersRef.current.push(marker);
    });

    // Exact GPS-pinned item markers
    items
      .filter((it) => it.status !== 'returned' && it.lat !== undefined && it.lng !== undefined)
      .forEach((it) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.title = `GPS Pin: ${it.title}`;
        el.style.cssText = `
          width:22px;height:22px;border-radius:50%;border:2px solid #fff;
          background:${it.status === 'lost' ? '#ef4444' : '#10b981'};
          box-shadow:0 0 0 4px rgba(56,189,248,0.45),0 6px 16px rgba(0,0,0,0.5);
          cursor:pointer;display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:900;
        `;
        el.textContent = it.status === 'lost' ? '!' : '✓';
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectItem?.(it);
        });
        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([it.lng!, it.lat!])
          .addTo(map);
        markersRef.current.push(marker);
      });
  }, [items, selectedLocation, mapReady, is3D]);

  const handleFlyToZone = (locName: CampusLocation) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.name === locName);
    if (!loc) return;
    onSelectLocation(selectedLocation === locName ? 'All' : locName);
    mapRef.current?.flyTo({
      center: [loc.lng, loc.lat],
      zoom: 17,
      pitch: is3D ? 66 : 0,
      duration: 850,
    });
  };

  const handleResetView = () => {
    mapRef.current?.flyTo({
      center: MANIT_CENTER,
      zoom: expanded ? 16.2 : 15.8,
      pitch: is3D ? (expanded ? 64 : 58) : 0,
      bearing: is3D ? -20 : 0,
      duration: 750,
    });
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

        const map = mapRef.current;
        if (map) {
          userMarkerRef.current?.remove();
          const el = document.createElement('div');
          el.style.cssText = `
            display:flex;flex-direction:column;align-items:center;
          `;
          el.innerHTML = `
            <span style="padding:2px 6px;border-radius:999px;background:#0ea5e9;color:#fff;font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:700;margin-bottom:2px;box-shadow:0 4px 12px rgba(14,165,233,0.6);">YOU</span>
            <span style="width:14px;height:14px;border-radius:50%;background:#0ea5e9;border:2.5px solid #fff;box-shadow:0 0 0 6px rgba(14,165,233,0.3);"></span>
          `;
          userMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat([lng, lat])
            .addTo(map);
          map.flyTo({ center: [lng, lat], zoom: 17.3, pitch: is3D ? 64 : 0, duration: 900 });
        }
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
      style={expanded ? { position: 'fixed', inset: 0, zIndex: 70, height: '100dvh', width: '100vw', margin: 0 } : undefined}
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
        {/* Top Controls Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Box className="h-4 w-4 shrink-0 text-violet-400" />
              <h2 className="font-display text-base font-black uppercase tracking-tight sm:text-lg">
                Real 3D MANIT Bhopal Map
              </h2>
              <span className="hidden rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-400 sm:inline">
                Live OSM 3D
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {expanded
                ? 'Right-drag (or two-finger drag) to tilt & orbit real 3D buildings · Click any pin to inspect.'
                : 'Click the map or Expand 3D for full-screen real 3D buildings of MANIT Bhopal.'}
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
              {is3D ? '3D Tilt' : '2D Flat'}
            </button>

            <button
              type="button"
              onClick={() => setDarkMap((d) => !d)}
              className="glass-pill flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              title="Switch map theme"
            >
              <Layers className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{darkMap ? 'Dark' : 'Liberty'}</span>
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
                  <span>Expand 3D</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetView}
              className="glass-pill rounded-full p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Reset camera"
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
            className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs ${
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

        {/* Map + Side Panel */}
        <div
          className={`grid gap-4 lg:grid-cols-12 ${
            expanded ? 'min-h-0 flex-1 grid-rows-[1fr_auto] lg:grid-rows-1' : ''
          }`}
        >
          {/* Real 3D Map Container */}
          <div
            onClick={() => {
              if (!expanded) setExpanded(true);
            }}
            className={`relative overflow-hidden rounded-2xl border border-[var(--border)] bg-zinc-900 lg:col-span-8 ${
              expanded ? 'h-full min-h-[360px] w-full' : 'h-[340px] cursor-pointer sm:h-[400px]'
            }`}
          >
            <div ref={containerRef} className="h-full w-full" />

            {!mapReady && !mapError && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/85 text-center">
                <Box className="h-8 w-8 animate-pulse text-violet-400" />
                <p className="mt-2 font-mono text-xs text-zinc-300">
                  Loading real 3D buildings of MANIT Bhopal…
                </p>
              </div>
            )}

            {mapError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/95 p-6 text-center">
                <MapPin className="h-8 w-8 text-amber-400" />
                <p className="mt-2 text-sm font-bold text-white">3D Map Error</p>
                <p className="mt-1 max-w-sm text-xs text-zinc-400">{mapError}</p>
              </div>
            )}

            {!expanded && mapReady && (
              <div className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/20 bg-black/75 px-3 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-md">
                Click map to expand full-screen 3D ↗
              </div>
            )}
          </div>

          {/* Right Info & Active Items Panel */}
          <div
            className={`flex flex-col justify-between overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-4 lg:col-span-4 ${
              expanded ? 'max-h-48 lg:max-h-none' : ''
            }`}
          >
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
                        Selected Building
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectLocation('All')}
                      className="font-mono text-[10px] text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
                    >
                      Clear
                    </button>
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
                    <div className="mt-3 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                      {activeItems.map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => {
                            if (expanded) setExpanded(false);
                            onSelectItem?.(it);
                          }}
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

                  <button
                    type="button"
                    onClick={handleJumpToFeed}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-violet-600 py-2 text-xs font-bold text-white transition hover:bg-violet-500"
                  >
                    <span>View {activeItems.length} in Feed</span>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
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
                    Real 3D MANIT Bhopal Map
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Powered by live OpenStreetMap 3D building extrusions (zero API key needed).
                    Click any zone pill below to fly directly to that building in 3D, or tap{' '}
                    <strong>Locate Me</strong> to pinpoint your exact GPS coordinates.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Zone Pills */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {CAMPUS_LOCATIONS.map((loc) => (
                <button
                  key={loc.name}
                  type="button"
                  onClick={() => handleFlyToZone(loc.name)}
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
    </section>
  );
};
