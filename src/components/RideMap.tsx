import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { osrmApi, type RoadRoute } from '../services/api';
import type { LocationPoint } from '../types/cab';

interface RideMapProps {
  pickup: LocationPoint | null;
  drop: LocationPoint | null;
  activePinMode: 'pickup' | 'drop' | null;
  onMapSelect?: (lat: number, lng: number) => void;
  className?: string;
}

type TileSource = 'esri' | 'osm';

const DEFAULT_CENTER: [number, number] = [28.6139, 77.209];
const WORLD_BOUNDS: L.LatLngBoundsExpression = [
  [-85, -180],
  [85, 180],
];

function makePinIcon(label: 'A' | 'B', bgHex: string, textHex: string) {
  return L.divIcon({
    className: 'bookeasy-pin-icon',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${bgHex};color:${textHex};border:2px solid #0B0B0D;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;font-family:'Plus Jakarta Sans',sans-serif;box-shadow:0 4px 12px rgba(0,0,0,0.45);">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function enforceTileDimensions(tile?: HTMLElement | null) {
  if (!tile) return;
  tile.style.setProperty('width', '256px', 'important');
  tile.style.setProperty('height', '256px', 'important');
  tile.style.setProperty('min-width', '256px', 'important');
  tile.style.setProperty('min-height', '256px', 'important');
  tile.style.setProperty('max-width', 'none', 'important');
  tile.style.setProperty('max-height', 'none', 'important');
  tile.style.setProperty('display', 'block', 'important');
  tile.style.setProperty('mix-blend-mode', 'normal', 'important');
}

function createTileLayer(source: TileSource): L.TileLayer {
  if (source === 'osm') {
    return L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      minZoom: 3,
      maxZoom: 18,
      noWrap: true,
      bounds: WORLD_BOUNDS,
    });
  }
  return L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    {
      attribution: 'Tiles &copy; Esri',
      minZoom: 3,
      maxZoom: 18,
      noWrap: true,
      bounds: WORLD_BOUNDS,
    }
  );
}

export default function RideMap({
  pickup,
  drop,
  activePinMode,
  onMapSelect,
  className = 'h-[360px] lg:h-[520px]',
}: RideMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const lastFittedKeyRef = useRef<string>('');
  const lastSinglePinKeyRef = useRef<string>('');
  const onMapSelectRef = useRef(onMapSelect);
  const pinModeRef = useRef(activePinMode);

  const [roadRoute, setRoadRoute] = useState<RoadRoute | null>(null);
  const [tileSource, setTileSource] = useState<TileSource>('esri');
  const [tilesFailed, setTilesFailed] = useState(false);

  onMapSelectRef.current = onMapSelect;
  pinModeRef.current = activePinMode;

  const pickupLat = pickup?.lat ?? null;
  const pickupLng = pickup?.lng ?? null;
  const pickupLabel = pickup?.label ?? '';
  const dropLat = drop?.lat ?? null;
  const dropLng = drop?.lng ?? null;
  const dropLabel = drop?.label ?? '';

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const container = containerRef.current;
    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: 12,
      minZoom: 3,
      maxZoom: 18,
      maxBounds: WORLD_BOUNDS,
      maxBoundsViscosity: 1.0,
      worldCopyJump: false,
      scrollWheelZoom: false,
      zoomControl: true,
      fadeAnimation: false,
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pinModeRef.current && onMapSelectRef.current) {
        onMapSelectRef.current(e.latlng.lat, e.latlng.lng);
      }
    });

    let rafId: number | null = null;
    const scheduleInvalidate = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        map.invalidateSize({ animate: false });
      });
    };

    const resizeObserver = new ResizeObserver(scheduleInvalidate);
    resizeObserver.observe(container);
    scheduleInvalidate();

    mapRef.current = map;

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      pickupMarkerRef.current = null;
      dropMarkerRef.current = null;
      routeLineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    setTilesFailed(false);
    let errorCount = 0;
    let switched = false;
    let watchdogId: number | undefined;

    const layer = createTileLayer(tileSource);

    const checkVisibleTiles = () => {
      const root = containerRef.current;
      const allTiles = root
        ? (Array.from(root.querySelectorAll('img.leaflet-tile')) as HTMLImageElement[])
        : [];
      allTiles.forEach((img) => enforceTileDimensions(img));

      const loadedTiles = allTiles.filter((img) => img.complete && img.naturalWidth > 0).length;
      if (loadedTiles > 0) {
        setTilesFailed(false);
        return;
      }
      if (!switched) {
        switched = true;
        if (tileSource === 'esri') {
          setTileSource('osm');
        } else {
          setTilesFailed(true);
        }
      }
    };

    const scheduleCheck = () => {
      if (watchdogId !== undefined) {
        window.clearTimeout(watchdogId);
      }
      watchdogId = window.setTimeout(checkVisibleTiles, 4000);
    };

    layer.on('tileloadstart', (e: L.TileEvent) => {
      enforceTileDimensions(e.tile);
    });

    layer.on('tileload', (e: L.TileEvent) => {
      enforceTileDimensions(e.tile);
      setTilesFailed(false);
    });

    layer.on('tileerror', () => {
      errorCount += 1;
      const loadedTiles = containerRef.current?.querySelectorAll('.leaflet-tile-loaded').length ?? 0;
      if (!switched && loadedTiles === 0 && errorCount >= 2) {
        switched = true;
        if (tileSource === 'esri') {
          setTileSource('osm');
        } else {
          setTilesFailed(true);
        }
      }
    });

    map.on('moveend', scheduleCheck);
    layer.addTo(map);
    tileLayerRef.current = layer;
    scheduleCheck();

    return () => {
      map.off('moveend', scheduleCheck);
      if (watchdogId !== undefined) {
        window.clearTimeout(watchdogId);
      }
    };
  }, [tileSource]);

  useEffect(() => {
    if (pickupLat === null || pickupLng === null || dropLat === null || dropLng === null) {
      setRoadRoute(null);
      return;
    }

    let cancelled = false;
    osrmApi
      .getRoute(pickupLat, pickupLng, dropLat, dropLng)
      .then((route) => {
        if (!cancelled) setRoadRoute(route);
      })
      .catch(() => {
        if (!cancelled) setRoadRoute(null);
      });

    return () => {
      cancelled = true;
    };
  }, [pickupLat, pickupLng, dropLat, dropLng]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickupMarkerRef.current) {
      pickupMarkerRef.current.remove();
      pickupMarkerRef.current = null;
    }
    if (dropMarkerRef.current) {
      dropMarkerRef.current.remove();
      dropMarkerRef.current = null;
    }
    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }

    if (pickupLat !== null && pickupLng !== null) {
      pickupMarkerRef.current = L.marker([pickupLat, pickupLng], {
        icon: makePinIcon('A', '#09090B', '#FFFFFF'),
      })
        .bindTooltip(`Pickup: ${pickupLabel}`, { direction: 'top' })
        .addTo(map);
    }

    if (dropLat !== null && dropLng !== null) {
      dropMarkerRef.current = L.marker([dropLat, dropLng], {
        icon: makePinIcon('B', '#2563EB', '#FFFFFF'),
      })
        .bindTooltip(`Drop-off: ${dropLabel}`, { direction: 'top' })
        .addTo(map);
    }

    map.invalidateSize({ animate: false });

    if (pickupLat !== null && pickupLng !== null && dropLat !== null && dropLng !== null) {
      lastSinglePinKeyRef.current = '';
      const hasRoadCurve = Boolean(roadRoute?.routeCoords?.length);
      const pathCoords: [number, number][] = hasRoadCurve
        ? roadRoute!.routeCoords
        : [
            [pickupLat, pickupLng],
            [dropLat, dropLng],
          ];

      routeLineRef.current = L.polyline(pathCoords, {
        color: '#2563EB',
        weight: hasRoadCurve ? 5 : 3,
        dashArray: hasRoadCurve ? undefined : '6, 6',
        opacity: 0.9,
      }).addTo(map);

      const pairKey = `${pickupLat.toFixed(5)},${pickupLng.toFixed(5)}->${dropLat.toFixed(5)},${dropLng.toFixed(5)}`;
      const bounds = routeLineRef.current.getBounds();
      const shouldRefit =
        lastFittedKeyRef.current !== pairKey ||
        (hasRoadCurve && bounds.isValid() && !map.getBounds().contains(bounds));

      if (shouldRefit) {
        lastFittedKeyRef.current = pairKey;
        const samePoint =
          Math.abs(pickupLat - dropLat) < 0.0001 &&
          Math.abs(pickupLng - dropLng) < 0.0001;

        if (samePoint) {
          map.setView([pickupLat, pickupLng], 14, { animate: false });
        } else if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: false });
        }
      }
    } else if (pickupLat !== null && pickupLng !== null) {
      lastFittedKeyRef.current = '';
      const key = `A:${pickupLat.toFixed(5)},${pickupLng.toFixed(5)}`;
      if (lastSinglePinKeyRef.current !== key) {
        lastSinglePinKeyRef.current = key;
        map.setView([pickupLat, pickupLng], 14, { animate: false });
      }
    } else if (dropLat !== null && dropLng !== null) {
      lastFittedKeyRef.current = '';
      const key = `B:${dropLat.toFixed(5)},${dropLng.toFixed(5)}`;
      if (lastSinglePinKeyRef.current !== key) {
        lastSinglePinKeyRef.current = key;
        map.setView([dropLat, dropLng], 14, { animate: false });
      }
    } else {
      lastFittedKeyRef.current = '';
      lastSinglePinKeyRef.current = '';
    }
  }, [pickupLat, pickupLng, pickupLabel, dropLat, dropLng, dropLabel, roadRoute]);

  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#18181b] ${className}`}>
      <div
        ref={containerRef}
        className={`h-full w-full overflow-hidden rounded-xl ${activePinMode ? 'cursor-crosshair' : ''}`}
      />
      {activePinMode && (
        <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-lg border border-white/15 bg-[#0B0B0D]/90 px-3 py-1.5 text-xs font-medium text-zinc-100 shadow-lg">
          Click anywhere on the map to set {activePinMode === 'pickup' ? 'Pickup (A)' : 'Drop-off (B)'}
        </div>
      )}
      {tilesFailed && (
        <div className="absolute left-14 top-3 z-[400] flex items-center gap-2 rounded-lg border border-amber-400/30 bg-[#0B0B0D]/95 px-3 py-1.5 text-xs text-amber-200 shadow-lg">
          <span>Map tiles could not load on this network.</span>
          <button
            type="button"
            onClick={() => setTileSource((prev) => (prev === 'esri' ? 'osm' : 'esri'))}
            className="underline font-semibold text-white hover:text-amber-100"
          >
            Retry
          </button>
        </div>
      )}
      <div className="absolute bottom-7 right-2 z-[400] flex overflow-hidden rounded-md border border-white/15 bg-[#0B0B0D]/90 text-[11px] font-medium shadow-lg">
        <button
          type="button"
          onClick={() => setTileSource('esri')}
          className={`px-2 py-1 transition-colors ${
            tileSource === 'esri' ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
          }`}
        >
          Street
        </button>
        <button
          type="button"
          onClick={() => setTileSource('osm')}
          className={`px-2 py-1 transition-colors ${
            tileSource === 'osm' ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
          }`}
        >
          OSM
        </button>
      </div>
      {roadRoute && pickup && drop && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-lg border border-white/15 bg-[#0B0B0D]/90 px-3 py-1.5 font-mono text-xs text-zinc-100 shadow-lg tabular-nums">
          {roadRoute.distanceKm.toFixed(2)} km road · ~{roadRoute.durationMins} min
        </div>
      )}
    </div>
  );
}

