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

const ZONES_SOURCE = 'manit-zones';
const GPS_ITEMS_SOURCE = 'manit-gps-items';
const USER_SOURCE = 'manit-user-gps';

export const CampusRadarMap: React.FC<CampusRadarMapProps> = ({
  items,
  selectedLocation,
  onSelectLocation,
  onSelectItem,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const itemsRef = useRef<LostFoundItem[]>(items);
  const selectedRef = useRef<CampusLocation | 'All'>(selectedLocation);
  itemsRef.current = items;
  selectedRef.current = selectedLocation;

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

  const buildZonesGeoJson = (currentItems: LostFoundItem[], sel: CampusLocation | 'All') => ({
    type: 'FeatureCollection' as const,
    features: CAMPUS_LOCATIONS.map((loc) => {
      const active = currentItems.filter((i) => i.location === loc.name && i.status !== 'returned');
      const lost = active.filter((i) => i.status === 'lost').length;
      const found = active.filter((i) => i.status === 'found').length;
      const total = active.length;
      const color =
        sel === loc.name
          ? '#09090b'
          : lost > 0 && found === 0
            ? '#ef4444'
            : found > 0 && lost === 0
              ? '#10b981'
              : total > 0
                ? '#f59e0b'
                : '#71717a';
      const label = total > 0 ? `${loc.short} (${total})` : loc.short;
      return {
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [loc.lng, loc.lat] },
        properties: {
          name: loc.name,
          short: loc.short,
          label,
          color,
          selected: sel === loc.name ? 1 : 0,
          total,
        },
      };
    }),
  });

  const buildGpsItemsGeoJson = (currentItems: LostFoundItem[]) => ({
    type: 'FeatureCollection' as const,
    features: currentItems
      .filter((it) => it.status !== 'returned' && it.lat !== undefined && it.lng !== undefined)
      .map((it) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [it.lng!, it.lat!] },
        properties: {
          id: it.id,
          title: it.title,
          color: it.status === 'lost' ? '#ef4444' : '#10b981',
        },
      })),
  });

  // Add rock-solid WebGL GeoJSON layers (pixel-locked — zero drift when scrolling/zooming!)
  const syncLayers = (map: maplibregl.Map, isDark: boolean) => {
    const zonesData = buildZonesGeoJson(itemsRef.current, selectedRef.current);
    const gpsData = buildGpsItemsGeoJson(itemsRef.current);

    if (!map.getSource(ZONES_SOURCE)) {
      map.addSource(ZONES_SOURCE, { type: 'geojson', data: zonesData });

      map.addLayer({
        id: 'manit-zones-halo',
        type: 'circle',
        source: ZONES_SOURCE,
        paint: {
          'circle-radius': ['case', ['==', ['get', 'selected'], 1], 18, 12],
          'circle-color': ['get', 'color'],
          'circle-opacity': ['case', ['==', ['get', 'selected'], 1], 0.24, 0.16],
        },
      });

      map.addLayer({
        id: 'manit-zones-dot',
        type: 'circle',
        source: ZONES_SOURCE,
        paint: {
          'circle-radius': ['case', ['==', ['get', 'selected'], 1], 8.5, 6.5],
          'circle-color': ['get', 'color'],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      });

      map.addLayer({
        id: 'manit-zones-label',
        type: 'symbol',
        source: ZONES_SOURCE,
        layout: {
          'text-field': ['get', 'label'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
          'text-offset': [0, 1.45],
          'text-anchor': 'top',
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: {
          'text-color': isDark ? '#fafafa' : '#0b0b0c',
          'text-halo-color': isDark ? 'rgba(9,9,11,0.92)' : 'rgba(255,255,255,0.95)',
          'text-halo-width': 2,
        },
      });

      const onZoneClick = (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
        const name = e.features?.[0]?.properties?.name as CampusLocation | undefined;
        if (!name) return;
        const loc = CAMPUS_LOCATIONS.find((l) => l.name === name);
        const next = selectedRef.current === name ? 'All' : name;
        onSelectLocation(next);
        if (loc && next !== 'All') {
          map.flyTo({ center: [loc.lng, loc.lat], zoom: 16.6, duration: 550 });
        }
      };

      map.on('click', 'manit-zones-dot', onZoneClick);
      map.on('click', 'manit-zones-label', onZoneClick);
      map.on('mouseenter', 'manit-zones-dot', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'manit-zones-dot', () => {
        map.getCanvas().style.cursor = '';
      });
      map.on('mouseenter', 'manit-zones-label', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'manit-zones-label', () => {
        map.getCanvas().style.cursor = '';
      });
    } else {
      (map.getSource(ZONES_SOURCE) as maplibregl.GeoJSONSource).setData(zonesData);
    }

    if (!map.getSource(GPS_ITEMS_SOURCE)) {
      map.addSource(GPS_ITEMS_SOURCE, { type: 'geojson', data: gpsData });
      map.addLayer({
        id: 'manit-gps-items-dot',
        type: 'circle',
        source: GPS_ITEMS_SOURCE,
        paint: {
          'circle-radius': 6,
          'circle-color': ['get', 'color'],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#38bdf8',
        },
      });
      map.on('click', 'manit-gps-items-dot', (e) => {
        const id = e.features?.[0]?.properties?.id as string | undefined;
        const found = itemsRef.current.find((i) => i.id === id);
        if (found) onSelectItem?.(found);
      });
      map.on('mouseenter', 'manit-gps-items-dot', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'manit-gps-items-dot', () => {
        map.getCanvas().style.cursor = '';
      });
    } else {
      (map.getSource(GPS_ITEMS_SOURCE) as maplibregl.GeoJSONSource).setData(gpsData);
    }
  };

  // Initialize crisp flat 2D map (pixel-locked WebGL labels)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: darkMap ? STYLE_DARK : STYLE_LIGHT,
      center: MANIT_CENTER,
      zoom: 15.6,
      minZoom: 13.5,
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
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    map.on('load', () => {
      syncLayers(map, darkMap);
      setMapReady(true);
    });

    map.on('style.load', () => {
      syncLayers(map, darkMap);
    });

    mapRef.current = map;

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Re-sync GeoJSON source when items or selectedLocation change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncLayers(map, darkMap);
  }, [items, selectedLocation, mapReady]);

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
    const t = window.setTimeout(() => map.resize(), 120);
    return () => window.clearTimeout(t);
  }, [expanded]);

  // Lock body scroll & Escape to collapse when expanded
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

  const activeInfo =
    selectedLocation !== 'All'
      ? CAMPUS_LOCATIONS.find((l) => l.name === selectedLocation) ?? null
      : null;
  const activeItems = activeInfo ? getLocItems(activeInfo.name) : [];

  const handleSelectZone = (locName: CampusLocation) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.name === locName);
    if (!loc) return;
    const next = selectedLocation === locName ? 'All' : locName;
    onSelectLocation(next);
    if (next !== 'All') {
      mapRef.current?.flyTo({ center: [loc.lng, loc.lat], zoom: 16.6, duration: 550 });
    }
  };

  const handleResetView = () => {
    mapRef.current?.flyTo({ center: MANIT_CENTER, zoom: 15.6, duration: 500 });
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
          const userData = {
            type: 'FeatureCollection' as const,
            features: [
              {
                type: 'Feature' as const,
                geometry: { type: 'Point' as const, coordinates: [lng, lat] },
                properties: { label: 'YOU' },
              },
            ],
          };
          if (!map.getSource(USER_SOURCE)) {
            map.addSource(USER_SOURCE, { type: 'geojson', data: userData });
            map.addLayer({
              id: 'manit-user-halo',
              type: 'circle',
              source: USER_SOURCE,
              paint: { 'circle-radius': 16, 'circle-color': '#0ea5e9', 'circle-opacity': 0.25 },
            });
            map.addLayer({
              id: 'manit-user-dot',
              type: 'circle',
              source: USER_SOURCE,
              paint: {
                'circle-radius': 7,
                'circle-color': '#0ea5e9',
                'circle-stroke-width': 2.5,
                'circle-stroke-color': '#ffffff',
              },
            });
          } else {
            (map.getSource(USER_SOURCE) as maplibregl.GeoJSONSource).setData(userData);
          }
          map.flyTo({ center: [lng, lat], zoom: 16.9, duration: 650 });
        }
      },
      (err) => {
        setGpsLoading(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Allow GPS access in browser settings.'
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
        className={`flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-3 sm:p-5 ${
          expanded ? 'h-full w-full' : ''
        }`}
      >
        {/* Clean Header Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MapIcon className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
              <h2 className="font-display text-base font-black uppercase tracking-tight sm:text-lg">
                MANIT Campus Map
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Click any dot or building row to filter reports and open walking directions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={gpsLoading}
              className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] font-bold text-sky-500 transition hover:border-sky-500/40 disabled:opacity-60"
            >
              <Crosshair className={`h-3.5 w-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>{gpsLoading ? 'Locating…' : 'Locate Me'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMap((d) => !d)}
              className="glass-pill flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Toggle map theme"
            >
              {darkMap ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{darkMap ? 'Light' : 'Dark'}</span>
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
              aria-label="Re-center on MANIT"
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

        {(userGps || gpsError) && (
          <div
            className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs ${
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
                  GPS: {userGps?.lat.toFixed(5)}°, {userGps?.lng.toFixed(5)}° (±
                  {Math.round(userGps?.accuracy || 0)}m) · Nearest: <strong>{userGps?.nearest}</strong>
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

        <div
          className={`grid gap-4 lg:grid-cols-12 ${
            expanded ? 'min-h-0 flex-1 grid-rows-[1fr_auto] lg:grid-rows-1' : ''
          }`}
        >
          {/* Crisp 2D Map Stage (pixel-locked WebGL labels) */}
          <div
            className={`relative overflow-hidden rounded-xl border border-[var(--border)] bg-zinc-200 dark:bg-zinc-900 lg:col-span-8 ${
              expanded ? 'h-full min-h-[340px] w-full' : 'h-[360px] sm:h-[420px]'
            }`}
          >
            <div ref={containerRef} className="h-full w-full" />

            {!mapReady && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[var(--bg-surface)]/85 text-center">
                <MapIcon className="h-6 w-6 animate-pulse text-[var(--text-muted)]" />
                <p className="mt-2 font-mono text-xs text-[var(--text-secondary)]">
                  Loading MANIT map…
                </p>
              </div>
            )}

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

          {/* Right Directory / Selected Zone Panel */}
          <div
            className={`flex flex-col overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/45 p-4 lg:col-span-4 ${
              expanded ? 'max-h-56 lg:max-h-none' : 'max-h-[420px]'
            }`}
          >
            <AnimatePresence mode="wait">
              {activeInfo ? (
                <motion.div
                  key={activeInfo.name}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="flex flex-1 flex-col"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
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
                    <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-2.5">
                      <div className="font-mono text-[10px] text-red-400">LOST</div>
                      <div className="font-display text-2xl font-black text-red-400">
                        {countByLoc(activeInfo.name).lost}
                      </div>
                    </div>
                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2.5">
                      <div className="font-mono text-[10px] text-emerald-400">FOUND</div>
                      <div className="font-display text-2xl font-black text-emerald-400">
                        {countByLoc(activeInfo.name).found}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex-1 space-y-1.5">
                    {activeItems.length === 0 ? (
                      <p className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs text-[var(--text-muted)]">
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
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-left text-xs transition hover:border-[var(--border-strong)]"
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

                  <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-500">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Safe Handover Desk
                    </div>
                    <p className="mt-0.5 text-xs font-medium">{activeInfo.safeDesk}</p>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${activeInfo.lat},${activeInfo.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold text-sky-500 hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Walking Directions</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={handleJumpToFeed}
                    className="btn-bevel mt-3 flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold"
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
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-left transition hover:border-[var(--border-strong)]"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold">{loc.name}</div>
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
