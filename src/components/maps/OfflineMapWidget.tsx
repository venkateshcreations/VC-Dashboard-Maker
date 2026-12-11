import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, FeatureCollection, GeoJsonObject } from 'geojson';
import countriesAtlas from './countries-110m.json';
import type { AggregationType, DashboardTheme, WidgetConfig } from '@/types';

export interface OfflineMapWidgetProps {
  widget: WidgetConfig;
  rows: Record<string, unknown>[];
  theme: DashboardTheme;
  geoJson?: unknown;
  onRegionClick?: (name: string) => void;
}

function toNum(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[$,%\s,]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function aggregate(values: number[], agg: AggregationType): number {
  if (values.length === 0) return 0;
  switch (agg) {
    case 'count':
      return values.length;
    case 'avg':
      return values.reduce((a, b) => a + b, 0) / values.length;
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
    case 'median': {
      const s = [...values].sort((a, b) => a - b);
      const m = Math.floor(s.length / 2);
      return s.length % 2 !== 0 ? s[m] : (s[m - 1] + s[m]) / 2;
    }
    case 'none':
      return values[0] ?? 0;
    case 'sum':
    default:
      return values.reduce((a, b) => a + b, 0);
  }
}

function extractFeatureName(feat: Feature): string {
  const props = (feat.properties || {}) as Record<string, unknown>;
  const candidate =
    props.name ?? props.NAME ?? props.admin ?? props.ADMIN ?? props.region ?? props.Region ?? feat.id;
  return candidate ? String(candidate) : 'Unknown';
}

function computeFeatureCentroid(feat: Feature): [number, number] | null {
  const geom = feat.geometry;
  if (!geom) return null;
  const coords: number[][] = [];

  const collect = (arr: unknown): void => {
    if (!Array.isArray(arr) || arr.length === 0) return;
    if (typeof arr[0] === 'number' && typeof arr[1] === 'number') {
      coords.push([arr[0], arr[1]]);
    } else {
      for (const item of arr) collect(item);
    }
  };

  if ('coordinates' in geom) {
    collect(geom.coordinates);
  }
  if (coords.length === 0) return null;

  let sumLon = 0;
  let sumLat = 0;
  for (const [lon, lat] of coords) {
    sumLon += lon;
    sumLat += lat;
  }
  return [sumLat / coords.length, sumLon / coords.length];
}

function interpolateHexColor(hexA: string, hexB: string, t: number): string {
  const clampT = Math.max(0, Math.min(1, t));
  const parse = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    if (clean.length === 3) {
      return [
        parseInt(clean[0] + clean[0], 16),
        parseInt(clean[1] + clean[1], 16),
        parseInt(clean[2] + clean[2], 16),
      ];
    }
    const n = parseInt(clean.slice(0, 6), 16);
    if (Number.isNaN(n)) return [99, 102, 241];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const r = Math.round(r1 + (r2 - r1) * clampT);
  const g = Math.round(g1 + (g2 - g1) * clampT);
  const b = Math.round(b1 + (b2 - b1) * clampT);
  return `rgb(${r}, ${g}, ${b})`;
}

interface GeoPointItem {
  label: string;
  lat: number;
  lon: number;
  value: number;
}

export const OfflineMapWidget: React.FC<OfflineMapWidgetProps> = ({
  widget,
  rows,
  theme,
  geoJson,
  onRegionClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onRegionClickRef = useRef(onRegionClick);
  onRegionClickRef.current = onRegionClick;

  // Convert locally bundled TopoJSON to GeoJSON once
  const worldGeoJson = useMemo<FeatureCollection>(() => {
    const topology = countriesAtlas as unknown as Topology;
    const countriesObj = topology.objects.countries as GeometryCollection<{ name?: string }>;
    return feature(topology, countriesObj) as FeatureCollection;
  }, []);

  // Build centroid lookup for country/region fallback when lat/lon columns are not present
  const regionCentroids = useMemo(() => {
    const map = new Map<string, [number, number]>();
    for (const feat of worldGeoJson.features) {
      const name = extractFeatureName(feat).toLowerCase();
      const center = computeFeatureCentroid(feat);
      if (center) map.set(name, center);
    }
    return map;
  }, [worldGeoJson]);

  const activeGeoJson = useMemo<GeoJsonObject>(() => {
    if (geoJson && typeof geoJson === 'object') {
      return geoJson as GeoJsonObject;
    }
    return worldGeoJson;
  }, [geoJson, worldGeoJson]);

  // Aggregate region values & extract coordinate points
  const { regionValues, minRegionVal, maxRegionVal, points, primaryMeasure } = useMemo(() => {
    const sample = rows[0] ?? {};
    const keys = Object.keys(sample);
    const geoCol =
      widget.geoField ||
      widget.dimension ||
      keys.find((k) => /country|region|state|city|location|name/i.test(k)) ||
      keys[0] ||
      'Region';
    const latCol = widget.latField || keys.find((k) => /^lat(itude)?$/i.test(k));
    const lonCol = widget.lonField || keys.find((k) => /^(lon|lng|longitude)$/i.test(k));
    const measure =
      widget.measures?.[0] ||
      keys.find((k) => rows.some((r) => toNum(r[k]) !== null)) ||
      'Value';
    const agg = widget.aggregation || 'sum';

    const buckets = new Map<string, number[]>();
    const pts: GeoPointItem[] = [];

    for (const r of rows) {
      const regName = String(r[geoCol] ?? 'Unknown');
      const regKey = regName.trim().toLowerCase();
      const val = toNum(r[measure]);
      const arr = buckets.get(regKey) ?? [];
      if (val !== null) arr.push(val);
      else if (agg === 'count') arr.push(1);
      buckets.set(regKey, arr);

      let lat = latCol ? toNum(r[latCol]) : null;
      let lon = lonCol ? toNum(r[lonCol]) : null;
      if ((lat === null || lon === null) && regionCentroids.has(regKey)) {
        const [cLat, cLon] = regionCentroids.get(regKey)!;
        lat = cLat;
        lon = cLon;
      }
      if (lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
        pts.push({
          label: regName,
          lat,
          lon,
          value: val ?? 1,
        });
      }
    }

    const regionMap = new Map<string, number>();
    let minV = Infinity;
    let maxV = -Infinity;
    for (const [k, arr] of buckets.entries()) {
      const v = aggregate(arr, agg);
      regionMap.set(k, v);
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    if (!Number.isFinite(minV)) minV = 0;
    if (!Number.isFinite(maxV) || maxV === minV) maxV = minV + 1;

    return {
      regionValues: regionMap,
      minRegionVal: minV,
      maxRegionVal: maxV,
      points: pts,
      primaryMeasure: measure,
    };
  }, [rows, widget, regionCentroids]);

  // Initialize Leaflet map instance (100% offline, zero tileLayer)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: [20, 0],
      zoom: 2,
      minZoom: 1,
      maxZoom: 12,
      worldCopyJump: true,
      attributionControl: false,
      zoomControl: true,
    });

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Render GeoJSON polygons + data overlays
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const palette =
      widget.palette && widget.palette.length > 0 ? widget.palette : theme.chartPalette;
    const accent = palette[0] || theme.accentColor;
    const baseFill = theme.isDark ? '#1e293b' : '#e2e8f0';
    const strokeColor = theme.isDark ? '#334155' : '#94a3b8';

    // 1. Base / Choropleth GeoJSON layer (also renders custom GeoJSON overlays)
    const geoLayer = L.geoJSON(activeGeoJson, {
      style: (feat) => {
        if (!feat) return { fillColor: baseFill, color: strokeColor, weight: 0.8, fillOpacity: 0.8 };
        const name = extractFeatureName(feat).toLowerCase();
        const val = regionValues.get(name);
        if (widget.type === 'map-choropleth' && val !== undefined) {
          const t = (val - minRegionVal) / (maxRegionVal - minRegionVal || 1);
          return {
            fillColor: interpolateHexColor(baseFill, accent, 0.25 + t * 0.75),
            color: strokeColor,
            weight: 1,
            fillOpacity: 0.88,
          };
        }
        return {
          fillColor: baseFill,
          color: strokeColor,
          weight: 0.8,
          fillOpacity: widget.type === 'map-choropleth' ? 0.45 : 0.75,
        };
      },
      onEachFeature: (feat, layer) => {
        const name = extractFeatureName(feat);
        const val = regionValues.get(name.toLowerCase());
        const tip =
          val !== undefined
            ? `<b>${name}</b><br/>${primaryMeasure}: ${val.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
            : `<b>${name}</b>`;
        layer.bindTooltip(tip, { sticky: true });
        layer.on('click', () => {
          if (onRegionClickRef.current) onRegionClickRef.current(name);
        });
      },
    }).addTo(group);

    // If custom GeoJSON was provided, fit bounds to it
    if (geoJson) {
      const bounds = geoLayer.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [16, 16] });
      }
    }

    // 2. Point / Route / Cluster / Heat overlays
    if (points.length > 0 && widget.type !== 'map-choropleth') {
      const maxPtVal = Math.max(1, ...points.map((p) => Math.abs(p.value)));

      if (widget.type === 'map-bubble') {
        points.slice(0, 400).forEach((pt, idx) => {
          const r = 5 + (Math.abs(pt.value) / maxPtVal) * 18;
          const color = palette[idx % palette.length] || accent;
          L.circleMarker([pt.lat, pt.lon], {
            radius: r,
            color,
            weight: 1.5,
            fillColor: color,
            fillOpacity: 0.55,
          })
            .bindTooltip(`<b>${pt.label}</b><br/>${primaryMeasure}: ${pt.value.toLocaleString()}`)
            .on('click', () => onRegionClickRef.current?.(pt.label))
            .addTo(group);
        });
      } else if (widget.type === 'map-heat') {
        points.slice(0, 400).forEach((pt) => {
          const intensity = Math.max(0.2, Math.abs(pt.value) / maxPtVal);
          const color = intensity > 0.66 ? '#ef4444' : intensity > 0.33 ? '#f59e0b' : '#22d3ee';
          [22, 14, 7].forEach((rad, i) => {
            L.circleMarker([pt.lat, pt.lon], {
              radius: rad * (0.6 + intensity * 0.6),
              stroke: false,
              fillColor: color,
              fillOpacity: 0.14 + i * 0.12,
            }).addTo(group);
          });
        });
      } else if (widget.type === 'map-marker') {
        points.slice(0, 300).forEach((pt) => {
          L.circleMarker([pt.lat, pt.lon], {
            radius: 6,
            color: '#ffffff',
            weight: 1.5,
            fillColor: accent,
            fillOpacity: 0.95,
          })
            .bindTooltip(`<b>${pt.label}</b><br/>${primaryMeasure}: ${pt.value.toLocaleString()}`)
            .on('click', () => onRegionClickRef.current?.(pt.label))
            .addTo(group);
        });
      } else if (widget.type === 'map-cluster') {
        // Simple spatial grid clustering
        const cellDeg = 12;
        const clusters = new Map<string, { lat: number; lon: number; count: number; sum: number; labels: string[] }>();
        for (const pt of points) {
          const gx = Math.round(pt.lat / cellDeg) * cellDeg;
          const gy = Math.round(pt.lon / cellDeg) * cellDeg;
          const k = `${gx}:${gy}`;
          const c = clusters.get(k) ?? { lat: 0, lon: 0, count: 0, sum: 0, labels: [] };
          c.lat += pt.lat;
          c.lon += pt.lon;
          c.count += 1;
          c.sum += pt.value;
          c.labels.push(pt.label);
          clusters.set(k, c);
        }
        clusters.forEach((c) => {
          const avgLat = c.lat / c.count;
          const avgLon = c.lon / c.count;
          const icon = L.divIcon({
            className: 'offline-cluster-badge',
            html: `<div style="width:28px;height:28px;border-radius:9999px;background:${accent};color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);">${c.count}</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          });
          L.marker([avgLat, avgLon], { icon })
            .bindTooltip(`<b>${c.count} locations</b><br/>Total ${primaryMeasure}: ${c.sum.toLocaleString()}`)
            .on('click', () => {
              map.setView([avgLat, avgLon], Math.min(8, map.getZoom() + 2));
              if (c.labels[0]) onRegionClickRef.current?.(c.labels[0]);
            })
            .addTo(group);
        });
      } else if (widget.type === 'map-route') {
        const latLngs: [number, number][] = points.slice(0, 200).map((p) => [p.lat, p.lon]);
        if (latLngs.length >= 2) {
          L.polyline(latLngs, {
            color: accent,
            weight: 2.5,
            opacity: 0.85,
            dashArray: '6 4',
          }).addTo(group);
        }
        points.slice(0, 200).forEach((pt, idx) => {
          const isEndpoint = idx === 0 || idx === points.length - 1;
          L.circleMarker([pt.lat, pt.lon], {
            radius: isEndpoint ? 6 : 4,
            color: '#ffffff',
            weight: 1.5,
            fillColor: idx === 0 ? '#10b981' : idx === points.length - 1 ? '#ef4444' : accent,
            fillOpacity: 1,
          })
            .bindTooltip(`<b>#${idx + 1} ${pt.label}</b>`)
            .addTo(group);
        });
      }
    }
  }, [activeGeoJson, geoJson, regionValues, minRegionVal, maxRegionVal, points, primaryMeasure, theme, widget]);

  return (
    <div
      className="relative w-full h-full min-h-[160px] rounded-md overflow-hidden"
      style={{ backgroundColor: theme.isDark ? '#0b1120' : '#f1f5f9' }}
    >
      <div ref={containerRef} className="w-full h-full" />
      <div
        className="pointer-events-none absolute bottom-2 right-2 z-[400] px-2 py-0.5 rounded text-[10px] font-medium"
        style={{
          backgroundColor: theme.isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.88)',
          color: theme.mutedColor,
          border: `1px solid ${theme.widgetBorder}`,
        }}
      >
        Offline Vector Map
      </div>
    </div>
  );
};
