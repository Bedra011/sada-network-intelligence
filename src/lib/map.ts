import type { StyleSpecification } from 'maplibre-gl';
import type { Area } from '@/types';

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const list = (v: string) => v.split(',').map((t) => t.trim()).filter(Boolean);

const tiles = list(process.env.NEXT_PUBLIC_MAP_TILES ?? `${ESRI}/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`);
const labels = list(process.env.NEXT_PUBLIC_MAP_LABELS ?? `${ESRI}/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`);
const satellite = list(process.env.NEXT_PUBLIC_MAP_SATELLITE ?? `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`);
const satelliteLabels = list(process.env.NEXT_PUBLIC_MAP_SATELLITE_LABELS ?? `${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`);

export const MAP_ATTRIBUTION = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ?? 'Esri, HERE, Garmin, © OpenStreetMap contributors';
const SATELLITE_ATTRIBUTION = 'Esri, Maxar, Earthstar Geographics, GIS User Community';

export type Basemap = 'dark' | 'satellite';
export const HAS_SATELLITE = satellite.length > 0;

const raster = (t: string[], maxzoom: number, attribution?: string) => ({ type: 'raster' as const, tiles: t, tileSize: 256, maxzoom, ...(attribution ? { attribution } : {}) });

export const MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    base: raster(tiles, 16, MAP_ATTRIBUTION),
    ...(labels.length ? { labels: raster(labels, 16) } : {}),
    ...(HAS_SATELLITE ? { satellite: raster(satellite, 19, SATELLITE_ATTRIBUTION) } : {}),
    ...(satelliteLabels.length ? { 'satellite-labels': raster(satelliteLabels, 19) } : {}),
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#0a0f18' } },
    { id: 'base', type: 'raster', source: 'base', paint: { 'raster-opacity': 0.9 } },
    ...(HAS_SATELLITE ? [{ id: 'satellite', type: 'raster' as const, source: 'satellite', layout: { visibility: 'none' as const }, paint: { 'raster-saturation': -0.15, 'raster-brightness-max': 0.85 } }] : []),
  ],
};

export const LABEL_LAYERS = [
  ...(labels.length ? [{ id: 'labels', type: 'raster' as const, source: 'labels', paint: { 'raster-opacity': 0.75 } }] : []),
  ...(satelliteLabels.length ? [{ id: 'satellite-labels', type: 'raster' as const, source: 'satellite-labels', layout: { visibility: 'none' as const }, paint: { 'raster-opacity': 0.9 } }] : []),
];

export const BASEMAP_LAYERS: Record<Basemap, string[]> = {
  dark: ['base', 'labels'],
  satellite: ['satellite', 'satellite-labels'],
};

export const RIYADH_CENTER: [number, number] = [46.7, 24.74];

export type Metric = 'priority' | 'score' | 'silentShare' | 'churn';

export const METRICS: { key: Metric; label: string; hint: string }[] = [
  { key: 'priority', label: 'أولوية المراجعة', hint: 'الأعلى أحمر' },
  { key: 'score', label: 'تجربة العملاء (حسب الساعة)', hint: 'الأدنى أحمر' },
  { key: 'silentShare', label: 'نسبة الصامتين', hint: 'الأعلى أحمر' },
  { key: 'churn', label: 'احتمال المغادرة', hint: 'الأعلى أحمر' },
];

export function metricValue(area: Area, metric: Metric, hour: number): number {
  switch (metric) {
    case 'priority':
      return area.priority ?? 0;
    case 'score':
      return area.series ? area.series[hour] : area.avgScore ?? 0;
    case 'silentShare':
      return area.silentShare ?? 0;
    case 'churn':
      return area.avgChurn ?? 0;
  }
}

export function severity(values: number[], value: number, metric: Metric): number {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max - min < 1e-9) return 0;
  const t = (value - min) / (max - min);
  return metric === 'score' ? 1 - t : t;
}

const KM_PER_LAT = 110.57;
const kmPerLon = (lat: number) => 111.32 * Math.cos((lat * Math.PI) / 180);

export function cellPolygon(area: Area): [number, number][] {
  const h = area.cellDeg / 2;
  return [
    [area.lon - h, area.lat - h],
    [area.lon + h, area.lat - h],
    [area.lon + h, area.lat + h],
    [area.lon - h, area.lat + h],
    [area.lon - h, area.lat - h],
  ];
}

export const cellSizeKm = (area: Area) => ({ w: area.cellDeg * kmPerLon(area.lat), h: area.cellDeg * KM_PER_LAT });
