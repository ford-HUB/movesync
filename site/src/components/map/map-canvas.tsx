"use client";

import "mapbox-gl/dist/mapbox-gl.css";

import mapboxgl, { type GeoJSONSource } from "mapbox-gl";
import { MapPinOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "cn";

import { env } from "@/config/env";
import type { LatLng } from "@/lib/transit/transit-schemas";

export type MapLine = { id: string; path: LatLng[]; color: string; width?: number; dashed?: boolean };

export type MapPoint = {
  id: string;
  position: LatLng;
  color: string;
  kind: "vehicle" | "stop" | "vertex";
  label?: string;
  selected?: boolean;
};

type Props = {
  lines?: MapLine[];
  points?: MapPoint[];
  fitKey?: string;
  onMapClick?: (position: LatLng) => void;
  onPointClick?: (id: string) => void;
  className?: string;
  cursor?: "pointer" | "crosshair";
};

const CEBU: LatLng = { lat: 10.3157, lng: 123.9154 };
const toLngLat = ({ lat, lng }: LatLng): [number, number] => [lng, lat];

type Feature = {
  type: "Feature";
  properties: Record<string, string | number | boolean>;
  geometry: { type: "LineString"; coordinates: [number, number][] } | { type: "Point"; coordinates: [number, number] };
};

type FeatureCollection = { type: "FeatureCollection"; features: Feature[] };

type SourceData = Parameters<GeoJSONSource["setData"]>[0];

function linesData(lines: MapLine[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: lines
      .filter((line) => line.path.length > 1)
      .map((line): Feature => ({
        type: "Feature",
        properties: { id: line.id, color: line.color, width: line.width ?? 4, dashed: Boolean(line.dashed) },
        geometry: { type: "LineString", coordinates: line.path.map(toLngLat) },
      })),
  };
}

function pointsData(points: MapPoint[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: points.map((point): Feature => ({
      type: "Feature",
      properties: {
        id: point.id,
        color: point.color,
        kind: point.kind,
        label: point.label ?? "",
        selected: Boolean(point.selected),
      },
      geometry: { type: "Point", coordinates: toLngLat(point.position) },
    })),
  };
}

export function MapCanvas({ lines = [], points = [], fitKey, onMapClick, onPointClick, className, cursor }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const clickRef = useRef({ onMapClick, onPointClick });

  useEffect(() => {
    clickRef.current = { onMapClick, onPointClick };
  });

  useEffect(() => {
    if (!env.mapboxPublicKey || !container.current) return;
    mapboxgl.accessToken = env.mapboxPublicKey;
    const instance = new mapboxgl.Map({
      container: container.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: toLngLat(CEBU),
      zoom: 12,
    });
    instance.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    instance.on("load", () => {
      instance.addSource("lines", { type: "geojson", data: linesData([]) as SourceData });
      instance.addSource("points", { type: "geojson", data: pointsData([]) as SourceData });
      const linePaint = {
        "line-color": ["get", "color"],
        "line-width": ["get", "width"],
      } as mapboxgl.LinePaint;
      instance.addLayer({
        id: "lines-solid",
        type: "line",
        source: "lines",
        filter: ["==", ["get", "dashed"], false],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: linePaint,
      });
      instance.addLayer({
        id: "lines-dashed",
        type: "line",
        source: "lines",
        filter: ["==", ["get", "dashed"], true],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { ...linePaint, "line-dasharray": [1.5, 1.5] },
      });
      instance.addLayer({
        id: "points",
        type: "circle",
        source: "points",
        paint: {
          "circle-radius": ["match", ["get", "kind"], "vehicle", ["case", ["get", "selected"], 11, 8], "stop", 5, 4],
          "circle-color": ["match", ["get", "kind"], "stop", "#ffffff", ["get", "color"]],
          "circle-stroke-color": ["match", ["get", "kind"], "stop", ["get", "color"], "#ffffff"],
          "circle-stroke-width": ["case", ["get", "selected"], 4, 2],
        },
      });
      instance.addLayer({
        id: "point-labels",
        type: "symbol",
        source: "points",
        filter: ["!=", ["get", "label"], ""],
        layout: {
          "text-field": ["get", "label"],
          "text-size": 11,
          "text-offset": [0, 1.4],
          "text-anchor": "top",
          "text-optional": true,
        },
        paint: { "text-color": "#14171c", "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
      });
      instance.on("click", "points", (event) => {
        const id = (event.features?.[0] as { properties?: Record<string, unknown> } | undefined)?.properties?.id;
        if (typeof id === "string") clickRef.current.onPointClick?.(id);
      });
      instance.on("click", (event) => {
        const hits = instance.queryRenderedFeatures(event.point, { layers: ["points"] });
        if (hits.length === 0) clickRef.current.onMapClick?.({ lat: event.lngLat.lat, lng: event.lngLat.lng });
      });
      instance.on("mouseenter", "points", () => (instance.getCanvas().style.cursor = "pointer"));
      instance.on("mouseleave", "points", () => (instance.getCanvas().style.cursor = ""));
      setReady(true);
    });
    map.current = instance;
    return () => {
      instance.remove();
      map.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    if (!ready || !map.current) return;
    (map.current.getSource("lines") as GeoJSONSource).setData(linesData(lines) as SourceData);
    (map.current.getSource("points") as GeoJSONSource).setData(pointsData(points) as SourceData);
  }, [ready, lines, points]);

  useEffect(() => {
    if (!ready || !map.current) return;
    map.current.getCanvas().style.cursor = cursor === "crosshair" ? "crosshair" : "";
  }, [ready, cursor]);

  useEffect(() => {
    if (!ready || !map.current || fitKey === undefined) return;
    const coordinates = [...lines.flatMap((line) => line.path), ...points.map((point) => point.position)];
    if (coordinates.length === 0) return;
    const bounds = new mapboxgl.LngLatBounds();
    for (const coordinate of coordinates) bounds.extend(toLngLat(coordinate));
    map.current.fitBounds(bounds, { padding: 56, maxZoom: 16, duration: 600 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refit only when the caller changes fitKey
  }, [ready, fitKey]);

  if (!env.mapboxPublicKey) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-muted/40 p-6 text-center", className)}>
        <MapPinOff aria-hidden className="size-6 text-muted-foreground" />
        <p className="text-sm font-medium">Map unavailable</p>
        <p className="max-w-xs text-xs text-muted-foreground">Add NEXT_PUBLIC_MAPBOX_PUBLIC_KEY to the admin environment to show the map.</p>
      </div>
    );
  }

  return <div ref={container} className={cn("overflow-hidden rounded-2xl border", className)} />;
}
