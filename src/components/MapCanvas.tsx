'use client';

import maplibregl, { GeoJSONSource, MapGeoJSONFeature } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Basemap, BASEMAP_LAYERS, cellPolygon, LABEL_LAYERS, MAP_STYLE, Metric, metricValue, RIYADH_CENTER, severity } from '@/lib/map';
import type { Area, SimTower, SiteCollection, SiteProperties } from '@/types';

export interface MapLayers {
  sites: boolean;
  clusters: boolean;
  cells: boolean;
  heat: boolean;
  basemap: Basemap;
}

export interface Focus {
  lon: number;
  lat: number;
  zoom: number;
  nonce: number;
}

interface Props {
  sites: SiteCollection;
  simTowers: SimTower[];
  areas: Area[];
  layers: MapLayers;
  metric: Metric;
  hour: number;
  selectedArea: number | null;
  selectedSite: number | null;
  focus: Focus | null;
  resetNonce: number;
  onSelectArea: (id: number | null) => void;
  onSelectSite: (props: SiteProperties | null) => void;
}

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

function normalizeProps(p: Record<string, unknown>): SiteProperties {
  return {
    ...(p as unknown as SiteProperties),
    mobileEligible: p.mobileEligible === true || p.mobileEligible === 'true',
    simulated: p.simulated === true || p.simulated === 'true',
    simAlert: p.simAlert === true || p.simAlert === 'true',
  };
}

export default function MapCanvas({
  sites, simTowers, areas, layers, metric, hour, selectedArea, selectedSite, focus, resetNonce, onSelectArea, onSelectSite,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const handlers = useRef({ onSelectArea, onSelectSite });
  handlers.current = { onSelectArea, onSelectSite };

  const siteData = useMemo(() => {
    const bySite = new Map(simTowers.filter((t) => t.siteId !== null).map((t) => [t.siteId as number, t]));
    return {
      type: 'FeatureCollection' as const,
      features: sites.features.map((f) => {
        const sim = bySite.get(f.properties.siteId);
        return {
          ...f,
          properties: {
            ...f.properties,
            simAlert: sim?.alert === true,
            simulated: Boolean(sim),
            lon: f.geometry.coordinates[0],
            lat: f.geometry.coordinates[1],
          },
        };
      }),
    };
  }, [sites, simTowers]);

  const visibleAreas = useMemo(() => areas.filter((a) => !a.suppressed), [areas]);

  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      style: MAP_STYLE,
      center: RIYADH_CENTER,
      zoom: 9.6,
      minZoom: 6,
      maxZoom: 18.5,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-left');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
    mapRef.current = map;

    map.on('load', () => {
      map.addSource('cells', { type: 'geojson', data: EMPTY });
      map.addSource('heat', { type: 'geojson', data: EMPTY });
      map.addSource('sites', { type: 'geojson', data: EMPTY, cluster: true, clusterRadius: 42, clusterMaxZoom: 12 });
      map.addSource('sites-flat', { type: 'geojson', data: EMPTY });

      map.addLayer({
        id: 'cells-fill', type: 'fill', source: 'cells',
        paint: {
          'fill-color': ['interpolate', ['linear'], ['get', 'sev'], 0, 'rgba(61,220,151,0.14)', 0.5, 'rgba(255,200,87,0.36)', 1, 'rgba(255,93,108,0.66)'],
        },
      });
      map.addLayer({ id: 'cells-line', type: 'line', source: 'cells', paint: { 'line-color': 'rgba(255,255,255,0.16)', 'line-width': 1 } });
      map.addLayer({
        id: 'cells-selected', type: 'line', source: 'cells', filter: ['==', ['get', 'id'], -1],
        paint: { 'line-color': '#ffffff', 'line-width': 2.6 },
      });
      map.addLayer({
        id: 'heat', type: 'heatmap', source: 'heat',
        paint: {
          'heatmap-weight': ['get', 'sev'],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 8, 0.9, 13, 1.6],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 8, 34, 11, 70, 14, 130],
          'heatmap-opacity': 0.8,
          'heatmap-color': [
            'interpolate', ['linear'], ['heatmap-density'],
            0, 'rgba(0,0,0,0)', 0.2, 'rgba(139,108,255,0.35)', 0.5, 'rgba(255,138,61,0.6)', 1, 'rgba(255,93,108,0.9)',
          ],
        },
      });

      LABEL_LAYERS.forEach((l) => map.addLayer(l));

      const pointPaint = {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 3.5, 13, 6.5],
        'circle-color': ['match', ['get', 'structure'], 'Tower', '#4fd1e8', 'Mast', '#ffc857', '#8a98ad'],
        'circle-stroke-color': ['case', ['==', ['get', 'simAlert'], true], '#ff5d6c', '#0a0f18'],
        'circle-stroke-width': ['case', ['==', ['get', 'simAlert'], true], 2.6, 1.2],
      } as const;
      map.addLayer({ id: 'sites-point', type: 'circle', source: 'sites', filter: ['!', ['has', 'point_count']], paint: pointPaint as never });
      map.addLayer({ id: 'sites-flat', type: 'circle', source: 'sites-flat', paint: pointPaint as never });
      map.addLayer({
        id: 'sites-clusters', type: 'circle', source: 'sites', filter: ['has', 'point_count'],
        paint: {
          'circle-color': 'rgba(79,209,232,0.28)',
          'circle-stroke-color': '#4fd1e8',
          'circle-stroke-width': 2,
          'circle-radius': ['step', ['get', 'point_count'], 9, 5, 13, 15, 17, 40, 22],
        },
      });
      map.addLayer({
        id: 'site-selected', type: 'circle', source: 'sites-flat', filter: ['==', ['get', 'siteId'], -1],
        paint: { 'circle-radius': 12, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.2 },
      });

      const hit = (e: maplibregl.MapMouseEvent, ids: string[]) => map.queryRenderedFeatures(e.point, { layers: ids.filter((id) => map.getLayer(id)) });

      map.on('click', (e) => {
        const cluster = hit(e, ['sites-clusters'])[0];
        if (cluster) {
          const source = map.getSource('sites') as GeoJSONSource;
          source.getClusterExpansionZoom(cluster.properties?.cluster_id).then((zoom) => {
            map.easeTo({ center: (cluster.geometry as GeoJSON.Point).coordinates as [number, number], zoom: zoom + 0.5 });
          });
          return;
        }
        const site = hit(e, ['sites-point', 'sites-flat'])[0] as MapGeoJSONFeature | undefined;
        if (site) {
          handlers.current.onSelectSite(normalizeProps(site.properties));
          return;
        }
        const cell = hit(e, ['cells-fill'])[0];
        if (cell) {
          handlers.current.onSelectArea(Number(cell.properties?.id));
          return;
        }
        handlers.current.onSelectArea(null);
        handlers.current.onSelectSite(null);
      });
      map.on('mousemove', (e) => {
        const over = hit(e, ['sites-clusters', 'sites-point', 'sites-flat', 'cells-fill']).length > 0;
        map.getCanvas().style.cursor = over ? 'pointer' : '';
      });
      setReady(true);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource('sites') as GeoJSONSource).setData(siteData as never);
    (map.getSource('sites-flat') as GeoJSONSource).setData(siteData as never);
  }, [ready, siteData]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const values = visibleAreas.map((a) => metricValue(a, metric, hour));
    const features = visibleAreas.map((a, i) => ({
      type: 'Feature' as const,
      properties: { id: a.id, sev: Number(severity(values, values[i], metric).toFixed(3)) },
      geometry: { type: 'Polygon' as const, coordinates: [cellPolygon(a)] },
    }));
    const centroids = visibleAreas.map((a, i) => ({
      type: 'Feature' as const,
      properties: { id: a.id, sev: Number(severity(values, values[i], metric).toFixed(3)) },
      geometry: { type: 'Point' as const, coordinates: [a.lon, a.lat] },
    }));
    (map.getSource('cells') as GeoJSONSource).setData({ type: 'FeatureCollection', features } as never);
    (map.getSource('heat') as GeoJSONSource).setData({ type: 'FeatureCollection', features: centroids } as never);
  }, [ready, visibleAreas, metric, hour]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const vis = (on: boolean) => (on ? 'visible' : 'none');
    map.setLayoutProperty('cells-fill', 'visibility', vis(layers.cells));
    map.setLayoutProperty('cells-line', 'visibility', vis(layers.cells));
    map.setLayoutProperty('heat', 'visibility', vis(layers.heat));
    map.setLayoutProperty('sites-point', 'visibility', vis(layers.sites && layers.clusters));
    map.setLayoutProperty('sites-clusters', 'visibility', vis(layers.sites && layers.clusters));
    map.setLayoutProperty('sites-flat', 'visibility', vis(layers.sites && !layers.clusters));
    map.setLayoutProperty('site-selected', 'visibility', vis(layers.sites));
    (Object.keys(BASEMAP_LAYERS) as Basemap[]).forEach((b) =>
      BASEMAP_LAYERS[b].forEach((id) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', vis(b === layers.basemap))),
    );
    const sat = layers.basemap === 'satellite';
    map.setPaintProperty('cells-line', 'line-color', sat ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.16)');
    map.setPaintProperty('cells-line', 'line-width', sat ? 1.4 : 1);
    map.setPaintProperty('cells-fill', 'fill-opacity', sat ? 0.8 : 1);
  }, [ready, layers]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setFilter('cells-selected', ['==', ['get', 'id'], selectedArea ?? -1]);
    map.setFilter('site-selected', ['==', ['get', 'siteId'], selectedSite ?? -1]);
  }, [ready, selectedArea, selectedSite]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !focus) return;
    map.flyTo({ center: [focus.lon, focus.lat], zoom: focus.zoom, speed: 1.4 });
  }, [ready, focus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || sites.features.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    sites.features.forEach((f) => bounds.extend(f.geometry.coordinates));
    map.fitBounds(bounds, { padding: 50, duration: resetNonce === 0 ? 0 : 700, maxZoom: 11 });
  }, [ready, sites, resetNonce]);

  return <div ref={container} className="map-canvas" role="application" aria-label="خريطة جغرافية تفاعلية لمواقع الأبراج ومناطق التحليل" />;
}
