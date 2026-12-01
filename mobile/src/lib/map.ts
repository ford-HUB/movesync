import type { LatLng } from '@/types/transit';

/** Mapbox static tiles are 512px; world size in px at a zoom level. */
const worldSize = (zoom: number) => 512 * 2 ** zoom;

function mercator({ lat, lng }: LatLng, zoom: number) {
  const size = worldSize(zoom);
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

/** Pixel position of `coord` inside a width×height map image centered on `center`. */
export function projectToMap(
  coord: LatLng,
  center: LatLng,
  zoom: number,
  width: number,
  height: number
) {
  const p = mercator(coord, zoom);
  const c = mercator(center, zoom);
  return { x: p.x - c.x + width / 2, y: p.y - c.y + height / 2 };
}

export type MapCamera = { bearing?: number; pitch?: number };

/** Mapbox GL's default vertical field of view (radians); the camera sits 0.5·height / tan(fov/2) from the center. */
const MAPBOX_FOV = 0.6435011087932844;

/**
 * `projectToMap` for a rotated / tilted Mapbox camera (matches Static Images API bearing + pitch).
 * Returns null for points behind the camera.
 */
export function projectWithCamera(
  coord: LatLng,
  center: LatLng,
  zoom: number,
  width: number,
  height: number,
  { bearing = 0, pitch = 0 }: MapCamera
) {
  const flat = projectToMap(coord, center, zoom, width, height);
  if (!bearing && !pitch) return flat;

  const dx = flat.x - width / 2;
  const dy = flat.y - height / 2;
  const b = (bearing * Math.PI) / 180;
  const t = (pitch * Math.PI) / 180;
  const rx = dx * Math.cos(b) + dy * Math.sin(b);
  const forward = dx * Math.sin(b) - dy * Math.cos(b);
  const distance = (0.5 * height) / Math.tan(MAPBOX_FOV / 2);
  const depth = distance + forward * Math.sin(t);
  if (depth <= distance * 0.1) return null;
  const scale = distance / depth;
  return { x: width / 2 + rx * scale, y: height / 2 - forward * Math.cos(t) * scale };
}

/** Inverse of `projectToMap`: the coordinate under pixel (x, y). */
export function unprojectFromMap(
  x: number,
  y: number,
  center: LatLng,
  zoom: number,
  width: number,
  height: number
): LatLng {
  const size = worldSize(zoom);
  const c = mercator(center, zoom);
  const wx = c.x + x - width / 2;
  const wy = c.y + y - height / 2;
  const lng = (wx / size) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * wy) / size;
  const lat = (180 / Math.PI) * Math.atan(Math.sinh(n));
  return { lat, lng };
}

/** Mapbox Static Images API URL. Coordinates go in as lng,lat; pitch is capped at 60 by the API. */
export function staticMapUrl(opts: {
  token: string;
  center: LatLng;
  zoom: number;
  width: number;
  height: number;
  style?: string;
  bearing?: number;
  pitch?: number;
}) {
  const { token, center, zoom, style = 'mapbox/streets-v12', bearing = 0, pitch = 0 } = opts;
  const width = Math.max(1, Math.min(1280, Math.round(opts.width)));
  const height = Math.max(1, Math.min(1280, Math.round(opts.height)));
  return (
    `https://api.mapbox.com/styles/v1/${style}/static/` +
    `${center.lng.toFixed(5)},${center.lat.toFixed(5)},${zoom},${bearing},${Math.min(60, pitch)}/${width}x${height}@2x` +
    `?access_token=${token}`
  );
}

/** Center + zoom that fits all coordinates into a width×height box with padding. */
export type FitPadding = number | { top: number; right: number; bottom: number; left: number };

export function fitBounds(coords: LatLng[], width: number, height: number, padding: FitPadding = 48) {
  const pad = typeof padding === 'number' ? { top: padding, right: padding, bottom: padding, left: padding } : padding;
  const innerWidth = width - pad.left - pad.right;
  const innerHeight = height - pad.top - pad.bottom;
  const lats = coords.map((c) => c.lat);
  const lngs = coords.map((c) => c.lng);
  const center = {
    lat: (Math.min(...lats) + Math.max(...lats)) / 2,
    lng: (Math.min(...lngs) + Math.max(...lngs)) / 2,
  };
  let zoom = 16;
  while (zoom > 3) {
    const pts = coords.map((c) => projectToMap(c, center, zoom, innerWidth, innerHeight));
    const fits = pts.every((p) => p.x >= 0 && p.x <= innerWidth && p.y >= 0 && p.y <= innerHeight);
    if (fits) break;
    zoom -= 0.25;
  }
  const shiftX = (pad.left - pad.right) / 2;
  const shiftY = (pad.top - pad.bottom) / 2;
  if (shiftX === 0 && shiftY === 0) return { center, zoom };
  return { center: unprojectFromMap(width / 2 - shiftX, height / 2 - shiftY, center, zoom, width, height), zoom };
}

export const TILE_SIZE = 512;
export const MIN_ZOOM = 12;
export const MAX_ZOOM = 18;

export type MapView = { center: LatLng; zoom: number };

// Camera x/y are world px at CAMERA_ZOOM so gesture math on the UI thread stays in plain numbers.
export const CAMERA_ZOOM = 20;

export type WorldCamera = { x: number; y: number; zoom: number };

export function viewToCamera(view: MapView): WorldCamera {
  const p = mercator(view.center, CAMERA_ZOOM);
  return { x: p.x, y: p.y, zoom: view.zoom };
}

export function cameraToView({ x, y, zoom }: WorldCamera): MapView {
  const size = worldSize(CAMERA_ZOOM);
  const n = Math.PI - (2 * Math.PI * y) / size;
  return { center: { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng: (x / size) * 360 - 180 }, zoom };
}

export function clampZoom(zoom: number) {
  'worklet';
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** Camera after zooming to `zoom` while keeping the map point under screen (fx, fy) fixed. */
export function zoomAround(camera: WorldCamera, fx: number, fy: number, zoom: number, width: number, height: number): WorldCamera {
  'worklet';
  const before = 2 ** (CAMERA_ZOOM - camera.zoom);
  const after = 2 ** (CAMERA_ZOOM - zoom);
  const dx = fx - width / 2;
  const dy = fy - height / 2;
  return { x: camera.x + dx * (before - after), y: camera.y + dy * (before - after), zoom };
}

/** Nearest integer tile level, so tiles are always drawn at 0.71×–1.41× their native size. */
export const tileLevel = (zoom: number) => Math.max(0, Math.min(20, Math.round(zoom)));

/** Tile index range at level `z` that covers the viewport plus `marginPx` on every side. */
export function tileRange(camera: WorldCamera, z: number, width: number, height: number, marginPx: number) {
  const scale = 2 ** (camera.zoom - z);
  const k = 2 ** (z - CAMERA_ZOOM);
  const cx = camera.x * k;
  const cy = camera.y * k;
  const halfW = (width / 2 + marginPx) / scale;
  const halfH = (height / 2 + marginPx) / scale;
  const count = 2 ** z;
  return {
    x0: Math.floor((cx - halfW) / TILE_SIZE),
    x1: Math.floor((cx + halfW) / TILE_SIZE),
    y0: Math.max(0, Math.floor((cy - halfH) / TILE_SIZE)),
    y1: Math.min(count - 1, Math.floor((cy + halfH) / TILE_SIZE)),
  };
}

export function tileUrl(token: string, z: number, x: number, y: number, style = 'mapbox/streets-v12') {
  return `https://api.mapbox.com/styles/v1/${style}/tiles/${TILE_SIZE}/${z}/${x}/${y}@2x?access_token=${token}`;
}

/** Map view after dragging the content by (dx, dy) px and scaling it by `zoomBy` levels. */
export function panZoomView(view: MapView, dx: number, dy: number, zoomBy: number, width: number, height: number, minZoom = MIN_ZOOM, maxZoom = MAX_ZOOM): MapView {
  const center = unprojectFromMap(width / 2 - dx, height / 2 - dy, view.center, view.zoom, width, height);
  return { center, zoom: Math.min(maxZoom, Math.max(minZoom, view.zoom + zoomBy)) };
}
