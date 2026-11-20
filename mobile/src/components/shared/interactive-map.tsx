import { Image } from 'expo-image';
import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui/text';
import { env } from '@/config/env';
import {
  CAMERA_ZOOM,
  cameraToView,
  clampZoom,
  projectToMap,
  TILE_SIZE,
  tileLevel,
  tileRange,
  tileUrl,
  viewToCamera,
  zoomAround,
  type MapView,
  type WorldCamera,
} from '@/lib/map';
import { cn } from '@/lib/utils';
import type { LatLng } from '@/types/transit';

export type MapLayerProps = {
  /** The settled view `project` uses; wrap projected content in <MapFollow> so it tracks gestures. */
  view: MapView;
  size: { width: number; height: number };
  project: (coord: LatLng) => { x: number; y: number };
  /** Camera as of the latest UI frame, for per-frame renderers (the 3D layer) that sit outside <MapFollow>. */
  liveView: () => MapView;
};

type InteractiveMapProps = {
  view: MapView;
  /** Called once the camera settles (gesture end, fling end, wheel pause), not on every frame. */
  onViewChange: (view: MapView) => void;
  renderLayers?: (layer: MapLayerProps) => ReactNode;
  /** Fixed overlays (search pill, FABs, cards). */
  children?: ReactNode;
  className?: string;
  accessibilityLabel?: string;
};

const DRAG_SLOP_PX = 6;
const WHEEL_ZOOM_PER_PX = 0.0025;
const WHEEL_SETTLE_MS = 180;
const TILE_UPDATE_MS = 90;
/** Tiles are prefetched this far past each screen edge, so a drag never reveals blank map. */
const TILE_MARGIN_PX = 192;
/** Svg overlays extend this fraction of the viewport past each edge so lines don't clip mid-drag. */
export const LAYER_OVERSCAN = 0.25;
const FLING_MIN_SPEED = 120;
const FLING_MAX_SPEED = 4000;
const FLING_SECONDS = 0.22;
const FLING_MS = 650;
const CAMERA_ANIMATION_MS = 280;

type Camera = { camX: SharedValue<number>; camY: SharedValue<number>; camZ: SharedValue<number> };

type MapTile = { key: string; left: number; top: number; uri: string };
type TileLevel = { z: number; originX: number; originY: number; tiles: MapTile[] };
type TileState = { current: TileLevel | null; fallback: TileLevel | null; loaded: ReadonlySet<string> };
type TileAction =
  | { type: 'camera'; camera: WorldCamera; width: number; height: number; token: string }
  | { type: 'loaded'; key: string };

const EMPTY_TILES: TileState = { current: null, fallback: null, loaded: new Set() };
/** Re-anchor a level's origin after this many tiles of travel; keeps layout numbers small. */
const MAX_ORIGIN_DRIFT = 48;

const allLoaded = (level: TileLevel | null, loaded: ReadonlySet<string>) =>
  !!level && level.tiles.every((t) => loaded.has(t.key));

/**
 * Tiles at one integer level, positioned relative to a fixed origin tile so existing tiles never
 * move when the set changes. The previous level stays underneath (Google Maps style) until every
 * tile of the new level has loaded.
 */
function tileReducer(state: TileState, action: TileAction): TileState {
  if (action.type === 'loaded') {
    if (state.loaded.has(action.key)) return state;
    const loaded = new Set(state.loaded).add(action.key);
    return { ...state, loaded, fallback: allLoaded(state.current, loaded) ? null : state.fallback };
  }

  const { camera, width, height, token } = action;
  const z = tileLevel(camera.zoom);
  const range = tileRange(camera, z, width, height, TILE_MARGIN_PX);
  const prev = state.current;
  const keepOrigin =
    prev?.z === z &&
    Math.abs(prev.originX - range.x0) < MAX_ORIGIN_DRIFT &&
    Math.abs(prev.originY - range.y0) < MAX_ORIGIN_DRIFT;
  const originX = keepOrigin ? prev.originX : range.x0;
  const originY = keepOrigin ? prev.originY : range.y0;
  const count = 2 ** z;

  const tiles: MapTile[] = [];
  for (let ty = range.y0; ty <= range.y1; ty++) {
    for (let tx = range.x0; tx <= range.x1; tx++) {
      tiles.push({
        key: `${z}/${tx}/${ty}`,
        left: (tx - originX) * TILE_SIZE,
        top: (ty - originY) * TILE_SIZE,
        uri: tileUrl(token, z, ((tx % count) + count) % count, ty),
      });
    }
  }
  if (keepOrigin && prev.tiles.length === tiles.length && prev.tiles.every((t, i) => t.key === tiles[i].key)) {
    return state;
  }

  const current = { z, originX, originY, tiles };
  let fallback = state.fallback;
  if (prev && prev.z !== z && (!fallback || fallback.z === z || allLoaded(prev, state.loaded))) fallback = prev;
  if (allLoaded(current, state.loaded)) fallback = null;
  const live = new Set([...tiles, ...(fallback?.tiles ?? [])].map((t) => t.key));
  return { current, fallback, loaded: new Set([...state.loaded].filter((k) => live.has(k))) };
}

const TileLevelLayer = memo(function TileLevelLayer({
  level,
  camera: { camX, camY, camZ },
  size: { width, height },
  onTileLoad,
}: {
  level: TileLevel;
  camera: Camera;
  size: { width: number; height: number };
  onTileLoad: (key: string) => void;
}) {
  const { z, originX, originY } = level;
  const style = useAnimatedStyle(() => {
    const s = 2 ** (camZ.get() - z);
    const k = 2 ** (z - CAMERA_ZOOM);
    const cx = camX.get() * k - originX * TILE_SIZE;
    const cy = camY.get() * k - originY * TILE_SIZE;
    return { transform: [{ translateX: s * (width / 2 - cx) }, { translateY: s * (height / 2 - cy) }, { scale: s }] };
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      {level.tiles.map((t) => (
        <Image
          key={t.key}
          source={{ uri: t.uri }}
          // +1px overlap hides hairline seams between scaled tiles.
          style={{ position: 'absolute', left: t.left, top: t.top, width: TILE_SIZE + 1, height: TILE_SIZE + 1 }}
          cachePolicy="memory-disk"
          transition={150}
          onLoad={() => onTileLoad(t.key)}
          onError={() => onTileLoad(t.key)}
          accessible={false}
        />
      ))}
    </Animated.View>
  );
});

const MapFollowContext = createContext<(Camera & { base: WorldCamera; anchor: WorldCamera }) | null>(null);

function useMapFollowContext() {
  const ctx = useContext(MapFollowContext);
  if (!ctx) throw new Error('MapFollow must be rendered from InteractiveMap renderLayers');
  return ctx;
}

/** Transform (about the viewport centre) that maps content drawn for `drawn` onto camera `cam`. */
function followTransform(cam: WorldCamera, drawn: WorldCamera) {
  'worklet';
  const s = 2 ** (cam.zoom - drawn.zoom);
  const k = 2 ** (drawn.zoom - CAMERA_ZOOM);
  return [{ translateX: -s * k * (cam.x - drawn.x) }, { translateY: -s * k * (cam.y - drawn.y) }, { scale: s }];
}

/**
 * Moves content projected with the settled view along with the live camera on the UI thread,
 * so drags and pinches never wait for a React render.
 */
export function MapFollow({ children }: { children: ReactNode }) {
  const { camX, camY, camZ, base, anchor } = useMapFollowContext();
  // The animated part is relative to a fixed anchor and the base offset is a plain style, so a
  // settle commits the re-projected content and its new offset in the same frame. Animating
  // relative to `base` lets the old transform stay up for a frame after a drag (lines blink).
  const style = useAnimatedStyle(() => ({
    transform: followTransform({ x: camX.get(), y: camY.get(), zoom: camZ.get() }, anchor),
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="box-none">
      <View style={[StyleSheet.absoluteFill, { transform: followTransform(anchor, base) }]} pointerEvents="box-none">
        {children}
      </View>
    </Animated.View>
  );
}

/**
 * For renderers that draw on the JS thread every frame (the 3D layer) and so show the camera a frame
 * or two late. Report the view each frame was drawn with; the style shifts that frame onto the live
 * camera on the UI thread, in step with the tiles. The styled view must be centred on the viewport.
 */
export function useDrawnFrameSync() {
  const { camX, camY, camZ } = useMapFollowContext();
  const drawn = useSharedValue<WorldCamera | null>(null);
  const style = useAnimatedStyle(() => {
    const d = drawn.get();
    return {
      transform: d
        ? followTransform({ x: camX.get(), y: camY.get(), zoom: camZ.get() }, d)
        : [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }],
    };
  });
  const markDrawn = useCallback((view: MapView) => drawn.set(viewToCamera(view)), [drawn]);
  return { style, markDrawn };
}

/** Svg in screen coordinates that extends LAYER_OVERSCAN past the viewport on every side. */
export function MapSvg({ size, children }: { size: { width: number; height: number }; children: ReactNode }) {
  const ox = Math.round(size.width * LAYER_OVERSCAN);
  const oy = Math.round(size.height * LAYER_OVERSCAN);
  const width = size.width + 2 * ox;
  const height = size.height + 2 * oy;
  return (
    <Svg
      width={width}
      height={height}
      viewBox={`${-ox} ${-oy} ${width} ${height}`}
      style={{ position: 'absolute', left: -ox, top: -oy }}
      pointerEvents="none">
      {children}
    </Svg>
  );
}

/** Whether a projected point is inside the viewport plus the overlay overscan. */
export function inOverscan(p: { x: number; y: number }, size: { width: number; height: number }) {
  const mx = size.width * LAYER_OVERSCAN;
  const my = size.height * LAYER_OVERSCAN;
  return p.x >= -mx && p.x <= size.width + mx && p.y >= -my && p.y <= size.height + my;
}

function createLiveViewStore(initial: MapView) {
  let current = initial;
  return {
    get: () => current,
    set: (next: MapView) => {
      current = next;
    },
  };
}

const near = (a: WorldCamera, b: WorldCamera) =>
  Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.zoom - b.zoom) < 1e-4;

/**
 * Explorable map: Mapbox raster tiles you can drag, fling, pinch and (on web) wheel-zoom. Gestures
 * run on the UI thread; React re-renders only when the camera settles. Only tiles covering the
 * viewport plus a small margin are mounted. Swap to @rnmapbox/maps in a dev build behind the same props.
 */
export function InteractiveMap({
  view,
  onViewChange,
  renderLayers,
  children,
  className,
  accessibilityLabel = 'Map',
}: InteractiveMapProps) {
  const token = env.mapboxPublicKey;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [initial] = useState(() => viewToCamera(view));
  const camX = useSharedValue(initial.x);
  const camY = useSharedValue(initial.y);
  const camZ = useSharedValue(initial.zoom);
  const viewport = useSharedValue({ width: 0, height: 0 });
  const flinging = useSharedValue(false);
  const live = useRef(initial);
  const [liveViewStore] = useState(() => createLiveViewStore(view));
  const emitted = useRef(initial);
  const sizeRef = useRef(size);
  const lastTileUpdate = useRef(0);
  const onViewChangeRef = useRef(onViewChange);
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const [tiles, dispatchTiles] = useReducer(tileReducer, EMPTY_TILES);

  useEffect(() => {
    onViewChangeRef.current = onViewChange;
  });

  const refreshTiles = useCallback(() => {
    const { width, height } = sizeRef.current;
    if (!token || !width || !height) return;
    lastTileUpdate.current = Date.now();
    dispatchTiles({ type: 'camera', camera: live.current, width, height, token });
  }, [token]);

  const onCameraFrame = useCallback(
    (x: number, y: number, zoom: number, force: boolean) => {
      live.current = { x, y, zoom };
      liveViewStore.set(cameraToView(live.current));
      if (force || Date.now() - lastTileUpdate.current >= TILE_UPDATE_MS) refreshTiles();
    },
    [refreshTiles, liveViewStore]
  );

  const settle = useCallback(
    (x: number, y: number, zoom: number) => {
      onCameraFrame(x, y, zoom, true);
      if (near(emitted.current, live.current)) return;
      emitted.current = live.current;
      onViewChangeRef.current(liveViewStore.get());
    },
    [onCameraFrame, liveViewStore]
  );

  useAnimatedReaction(
    () => [camX.get(), camY.get(), camZ.get()] as const,
    (cur, prev) => {
      if (prev && cur[0] === prev[0] && cur[1] === prev[1] && cur[2] === prev[2]) return;
      scheduleOnRN(onCameraFrame, cur[0], cur[1], cur[2], false);
    }
  );

  const { lat, lng } = view.center;
  const { zoom } = view;

  useEffect(() => {
    const target = viewToCamera({ center: { lat, lng }, zoom });
    emitted.current = target;
    const from = live.current;
    if (near(from, target)) return;
    cancelAnimation(camX);
    cancelAnimation(camY);
    cancelAnimation(camZ);
    const { width, height } = sizeRef.current;
    const distancePx = Math.hypot(target.x - from.x, target.y - from.y) * 2 ** (from.zoom - CAMERA_ZOOM);
    const animate = width > 0 && Math.abs(target.zoom - from.zoom) <= 2 && distancePx <= 1.5 * Math.max(width, height);
    if (!animate) {
      camX.set(target.x);
      camY.set(target.y);
      camZ.set(target.zoom);
      onCameraFrame(target.x, target.y, target.zoom, true);
      return;
    }
    const timing = { duration: CAMERA_ANIMATION_MS, easing: Easing.out(Easing.cubic) };
    camX.set(withTiming(target.x, timing));
    camY.set(withTiming(target.y, timing));
    camZ.set(
      withTiming(target.zoom, timing, (finished) => {
        if (finished) scheduleOnRN(onCameraFrame, target.x, target.y, target.zoom, true);
      })
    );
  }, [lat, lng, zoom, camX, camY, camZ, onCameraFrame]);

  const stopCamera = () => {
    'worklet';
    cancelAnimation(camX);
    cancelAnimation(camY);
    cancelAnimation(camZ);
  };

  const settleIfIdle = () => {
    'worklet';
    if (!flinging.get()) scheduleOnRN(settle, camX.get(), camY.get(), camZ.get());
  };

  const pan = usePanGesture({
    minDistance: DRAG_SLOP_PX,
    onBegin: () => {
      'worklet';
      stopCamera();
    },
    onUpdate: (e) => {
      'worklet';
      const k = 2 ** (CAMERA_ZOOM - camZ.get());
      camX.set(camX.get() - e.changeX * k);
      camY.set(camY.get() - e.changeY * k);
    },
    onDeactivate: (e) => {
      'worklet';
      const speed = Math.hypot(e.velocityX, e.velocityY);
      if (e.canceled || speed < FLING_MIN_SPEED) return;
      const cap = Math.min(1, FLING_MAX_SPEED / speed);
      const k = 2 ** (CAMERA_ZOOM - camZ.get()) * FLING_SECONDS * cap;
      const timing = { duration: FLING_MS, easing: Easing.out(Easing.cubic) };
      flinging.set(true);
      camY.set(withTiming(camY.get() - e.velocityY * k, timing));
      camX.set(
        withTiming(camX.get() - e.velocityX * k, timing, (finished) => {
          flinging.set(false);
          if (finished) scheduleOnRN(settle, camX.get(), camY.get(), camZ.get());
        })
      );
    },
    onFinalize: () => {
      'worklet';
      settleIfIdle();
    },
  });

  const pinch = usePinchGesture({
    onBegin: () => {
      'worklet';
      stopCamera();
    },
    onUpdate: (e) => {
      'worklet';
      const { width, height } = viewport.get();
      const next = zoomAround(
        { x: camX.get(), y: camY.get(), zoom: camZ.get() },
        e.focalX,
        e.focalY,
        clampZoom(camZ.get() + Math.log2(e.scaleChange)),
        width,
        height
      );
      camX.set(next.x);
      camY.set(next.y);
      camZ.set(next.zoom);
    },
    onFinalize: () => {
      'worklet';
      settleIfIdle();
    },
  });

  const gesture = useSimultaneousGestures(pan, pinch);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    // react-native-web: the View ref is the DOM element.
    const el = containerRef.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimation(camX);
      cancelAnimation(camY);
      cancelAnimation(camZ);
      const rect = el.getBoundingClientRect();
      const next = zoomAround(
        { x: camX.get(), y: camY.get(), zoom: camZ.get() },
        e.clientX - rect.left,
        e.clientY - rect.top,
        clampZoom(camZ.get() - e.deltaY * WHEEL_ZOOM_PER_PX),
        rect.width,
        rect.height
      );
      camX.set(next.x);
      camY.set(next.y);
      camZ.set(next.zoom);
      clearTimeout(timer);
      timer = setTimeout(() => settle(next.x, next.y, next.zoom), WHEEL_SETTLE_MS);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      clearTimeout(timer);
      el.removeEventListener('wheel', onWheel);
    };
  }, [camX, camY, camZ, settle]);

  const camera = useMemo(() => ({ camX, camY, camZ }), [camX, camY, camZ]);
  const base = useMemo(() => viewToCamera({ center: { lat, lng }, zoom }), [lat, lng, zoom]);
  const follow = useMemo(() => ({ ...camera, base, anchor: initial }), [camera, base, initial]);
  const layerView = useMemo(() => ({ center: { lat, lng }, zoom }), [lat, lng, zoom]);
  const project = useMemo(
    () => (coord: LatLng) => projectToMap(coord, { lat, lng }, zoom, size.width, size.height),
    [lat, lng, zoom, size.width, size.height]
  );
  const onTileLoad = useCallback((key: string) => dispatchTiles({ type: 'loaded', key }), []);

  const ready = size.width > 0 && size.height > 0;

  return (
    <View
      ref={containerRef}
      className={cn('overflow-hidden bg-muted', className)}
      onLayout={(e) => {
        const next = { width: Math.round(e.nativeEvent.layout.width), height: Math.round(e.nativeEvent.layout.height) };
        sizeRef.current = next;
        viewport.set(next);
        setSize(next);
        refreshTiles();
      }}>
      <GestureDetector gesture={gesture}>
        <View
          style={StyleSheet.absoluteFill}
          accessibilityLabel={accessibilityLabel}
          accessibilityHint="Drag to explore, pinch to zoom">
          {ready &&
            [tiles.fallback, tiles.current].map(
              (level) =>
                level && (
                  <TileLevelLayer
                    key={`z${level.z}`}
                    level={level}
                    camera={camera}
                    size={size}
                    onTileLoad={onTileLoad}
                  />
                )
            )}
          {!token && (
            <View className="absolute inset-0 items-center justify-center p-6" pointerEvents="none">
              <Text variant="muted" className="text-center text-xs">
                Map preview needs EXPO_PUBLIC_MAPBOX_PUBLIC_KEY in mobile/.env
              </Text>
            </View>
          )}
          {ready && (
            <MapFollowContext.Provider value={follow}>
              {renderLayers?.({ view: layerView, size, project, liveView: liveViewStore.get })}
            </MapFollowContext.Provider>
          )}
        </View>
      </GestureDetector>
      {children}
    </View>
  );
}
