import { router } from 'expo-router';
import {
  ArrowLeftIcon,
  LocateFixedIcon,
  MinusIcon,
  NavigationIcon,
  PlusIcon,
  SearchIcon,
} from 'lucide-react-native';
import { memo, useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Polyline } from 'react-native-svg';

import {
  InteractiveMap,
  inOverscan,
  MapFollow,
  MapSvg,
  type MapLayerProps,
} from '@/components/shared/interactive-map';
import { LiveVehicleMarker } from '@/components/transit/live-vehicle-marker';
import { MapFab } from '@/components/transit/map-fab';
import { PathLegendItem } from '@/components/transit/path-legend';
import { StopMarker } from '@/components/transit/stop-marker';
import { VehicleInfoSheet } from '@/components/transit/vehicle-info-sheet';
import { VehicleListItem } from '@/components/transit/vehicle-list-item';
import { VehicleModelsLayer, type ModelVehicle } from '@/components/transit/vehicle-models-layer';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';
import { nearestStop, useFleetSimulation, type LiveVehicle } from '@/hooks/use-fleet-simulation';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { useLiveFleet, useUserLocation } from '@/hooks/use-transit';
import { projectOntoLine, sliceLine } from '@/lib/fleet-sim';
import { distanceKm } from '@/lib/geo';
import { clampZoom, fitBounds, panZoomView, type MapView } from '@/lib/map';
import type { LatLng, LiveFleet, LiveLine, LiveStop, VehicleType } from '@/types/transit';

const START_ZOOM = 14.7;
const FOCUS_ZOOM = 15.8;
const TAB_BAR_HEIGHT = 64;
const TRAVELED_TAIL_KM = 1.2;
/** Farther than this from every route line counts as off the road, so we show the walk to the stop. */
const OFF_ROAD_KM = 0.02;
const WALK_MIN_PER_KM = 12;
/** Straight-line distance understates a walk through side streets. */
const WALK_DETOUR = 1.3;

type WalkToStop = { from: LatLng; to: LatLng; minutes: number };

function walkToStop(me: LatLng | undefined, fleet: LiveFleet | undefined, stop: LiveStop | undefined): WalkToStop | null {
  if (!me || !fleet || !stop || fleet.lines.length === 0) return null;
  const offRoadKm = Math.min(...fleet.lines.map((line) => projectOntoLine(line, me).offKm));
  if (offRoadKm < OFF_ROAD_KM) return null;
  const minutes = Math.max(1, Math.round(distanceKm(me, stop.coord) * WALK_DETOUR * WALK_MIN_PER_KM));
  return { from: me, to: stop.coord, minutes };
}

const drawsIn3D = (vehicle: { type: VehicleType; modelId: string | null }) =>
  vehicle.type === 'bus' || vehicle.type === 'uv_express' || vehicle.modelId !== null;

const hasModel = (v: LiveVehicle) => drawsIn3D(v.vehicle);

type Project = MapLayerProps['project'];
type Size = MapLayerProps['size'];

const toPoints = (coords: LatLng[], project: Project) =>
  coords
    .map(project)
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

function toModelVehicles(fleet: LiveFleet | undefined): ModelVehicle[] {
  if (!fleet) return [];
  return fleet.seeds.flatMap((seed) => {
    const vehicle = fleet.vehicles.find((v) => v.id === seed.vehicleId);
    const line = fleet.lines.find((l) => l.routeId === seed.routeId);
    if (!vehicle || !line || !drawsIn3D(vehicle)) return [];
    return [{ id: vehicle.id, type: vehicle.type, modelId: vehicle.modelId, occupancy: vehicle.occupancy, seed, line }];
  });
}

/** Map View — live fleet around the rider (commuter board #3, extended with live 3D vehicles). */
export function CommuterMapPage() {
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const colors = useThemeColors();
  const { data: me } = useUserLocation();
  const { data: fleet } = useLiveFleet(me);
  const [chosenStopId, setWaitingStopId] = useState('');
  const waitingStopId = chosenStopId || (nearestStop(fleet?.stops ?? [], me)?.id ?? '');
  const [movedView, setMovedView] = useState<MapView | null>(null);
  const [selectedId, setSelectedId] = useState<string>();
  const [sheetId, setSheetId] = useState<string>();
  const [framed, setFramed] = useState(false);
  const { vehicles, passing, waitingStop, simSecondsNow } = useFleetSimulation(fleet, waitingStopId);

  const homeView: MapView | null = me ? { center: me, zoom: START_ZOOM } : null;
  const view = movedView ?? homeView;
  const firstToCome = passing[0];
  const focus = vehicles.find((v) => v.vehicle.id === selectedId) ?? firstToCome;
  const sheetVehicle = vehicles.find((v) => v.vehicle.id === sheetId);
  // Built from the feed, not per-tick poses, so the memoized 3D layer only re-renders when the fleet changes.
  const modelVehicles = useMemo(() => toModelVehicles(fleet), [fleet]);
  const walk = walkToStop(me, fleet, waitingStop);

  if (!framed && me && firstToCome) {
    setFramed(true);
    const v = firstToCome.pose.coord;
    const mapHeight = screen.height - TAB_BAR_HEIGHT - insets.bottom;
    if (screen.width > 0 && mapHeight > 0) {
      const frame = [me, v, ...(waitingStop ? [waitingStop.coord] : [])];
      const fit = fitBounds(frame, screen.width, mapHeight, { top: insets.top + 80, right: 80, bottom: 180, left: 40 });
      setMovedView({ center: fit.center, zoom: clampZoom(Math.min(fit.zoom, START_ZOOM)) });
    } else {
      const midpoint = { center: { lat: (me.lat + v.lat) / 2, lng: (me.lng + v.lng) / 2 }, zoom: START_ZOOM };
      setMovedView(panZoomView(midpoint, -70, 0, 0, 0, 0));
    }
  }

  const openVehicle = (id: string, centerOnIt = false) => {
    setSelectedId(id);
    setSheetId(id);
    const live = vehicles.find((v) => v.vehicle.id === id);
    if (centerOnIt && live) setMovedView({ center: live.pose.coord, zoom: Math.max(view?.zoom ?? 0, FOCUS_ZOOM) });
  };

  const renderLayers = ({ project, size, liveView }: MapLayerProps) => {
    const focusTraveled = focus
      ? sliceLine(focus.line, Math.max(0, focus.pose.km - TRAVELED_TAIL_KM), focus.pose.km)
      : [];

    return (
      <>
        <MapFollow>
          <MapSvg size={size}>
            {fleet && <RouteLines lines={fleet.lines} project={project} color={colors.info} />}
            {passing.map((v) => (
              <Polyline
                key={`predicted-${v.vehicle.id}`}
                points={toPoints(sliceLine(v.line, v.pose.km, v.arrival.stopKm), project)}
                fill="none"
                stroke={colors.info}
                strokeOpacity={v === focus ? 1 : 0.55}
                strokeWidth={4}
                strokeDasharray="10 8"
                strokeLinecap="round"
              />
            ))}
            {focusTraveled.length > 1 && (
              <Polyline
                points={toPoints(focusTraveled, project)}
                fill="none"
                stroke={colors.info}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {walk &&
              [
                { stroke: colors.background, width: 9 },
                { stroke: colors.foreground, width: 6 },
              ].map(({ stroke, width }) => (
                <Polyline
                  key={width}
                  points={toPoints([walk.from, walk.to], project)}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={width}
                  strokeDasharray="0.1 11"
                  strokeLinecap="round"
                />
              ))}
          </MapSvg>
          {fleet && (
            <StopMarkers
              stops={fleet.stops}
              project={project}
              size={size}
              waitingStopId={waitingStopId}
              walkMin={walk?.minutes}
              onSelect={setWaitingStopId}
            />
          )}
          {me && <UserDot {...project(me)} />}
        </MapFollow>

        <VehicleModelsLayer
          vehicles={modelVehicles}
          liveView={liveView}
          size={size}
          simSecondsNow={simSecondsNow}
          selectedId={focus?.vehicle.id}
        />

        <MapFollow>
          {vehicles.map((v) => {
            const p = project(v.pose.coord);
            if (!inOverscan(p, size)) return null;
            return (
              <LiveVehicleMarker
                key={v.vehicle.id}
                vehicle={v.vehicle}
                x={p.x}
                y={p.y}
                flat={!hasModel(v)}
                etaMin={v.arrival ? v.vehicle.etaMin : undefined}
                onPress={() => openVehicle(v.vehicle.id)}
              />
            );
          })}
        </MapFollow>
      </>
    );
  };

  return (
    <View className="flex-1 bg-background">
      {view ? (
        <InteractiveMap
          className="flex-1"
          view={view}
          onViewChange={setMovedView}
          accessibilityLabel={`Live map of vehicles near ${waitingStop?.name ?? 'you'}`}
          renderLayers={renderLayers}>
          <View className="absolute left-0 right-0 gap-2 px-4" style={{ top: insets.top + 8 }} pointerEvents="box-none">
            <View className="w-full max-w-md flex-row items-center gap-2 self-center rounded-full bg-background px-2 shadow-md shadow-black/15">
              <Pressable
                onPress={() => router.navigate(ROUTES.commuterHome)}
                accessibilityRole="button"
                accessibilityLabel="Back to home"
                className="size-11 items-center justify-center rounded-full active:bg-muted">
                <Icon as={ArrowLeftIcon} size={22} />
              </Pressable>
              <Pressable
                onPress={() => router.push(ROUTES.commuterSearch)}
                accessibilityRole="search"
                className="h-12 flex-1 flex-row items-center gap-2">
                <Text variant="muted" className="flex-1 text-base">
                  Search here
                </Text>
                <Icon as={SearchIcon} size={20} className="mr-2 text-muted-foreground" />
              </Pressable>
            </View>
            {(focus || walk) && (
              <View
                className="w-full max-w-md flex-row flex-wrap gap-x-4 gap-y-1 self-center rounded-full bg-background/95 px-4 py-2 shadow-sm shadow-black/10"
                accessibilityLabel="Legend">
                {focus && <PathLegendItem kind="solid" label="Traveled" />}
                {focus && <PathLegendItem kind="dashed" label="Predicted to your stop" />}
                {walk && <PathLegendItem kind="dotted" label="Walk to your stop" />}
              </View>
            )}
          </View>

          <View className="absolute bottom-4 left-0 right-0 gap-3 px-4" pointerEvents="box-none">
            <View className="w-full max-w-md items-end gap-3 self-center" pointerEvents="box-none">
              <Pressable
                onPress={() => router.push(routeTo.planPlace('to', 'results'))}
                accessibilityRole="button"
                accessibilityLabel="Directions: plan a trip"
                className="size-11 items-center justify-center rounded-full bg-primary shadow-md shadow-black/15 active:bg-primary/90">
                <Icon as={NavigationIcon} size={20} className="text-primary-foreground" />
              </Pressable>
              <MapFab icon={PlusIcon} label="Zoom in" onPress={() => setMovedView(panZoomView(view, 0, 0, 1, 0, 0))} />
              <MapFab icon={MinusIcon} label="Zoom out" onPress={() => setMovedView(panZoomView(view, 0, 0, -1, 0, 0))} />
              <MapFab icon={LocateFixedIcon} label="Recenter on my location" onPress={() => setMovedView(null)} />
            </View>
            <View className="w-full max-w-md gap-2 self-center" pointerEvents="box-none">
              <View className="flex-row items-center gap-2 self-start rounded-full bg-background/95 px-3 py-1 shadow-sm shadow-black/10">
                <View className="size-2 rounded-full bg-info" />
                <Text className="text-xs font-semibold">
                  {firstToCome
                    ? `First to reach ${waitingStop?.name ?? 'your stop'}`
                    : `Nothing heading to ${waitingStop?.name ?? 'your stop'} yet`}
                  {passing.length > 1 && <Text variant="muted" className="text-xs">{` · ${passing.length - 1} more coming`}</Text>}
                </Text>
              </View>
              {firstToCome && (
                <VehicleListItem
                  vehicle={firstToCome.vehicle}
                  variant="card"
                  onPress={() => openVehicle(firstToCome.vehicle.id, true)}
                />
              )}
            </View>
          </View>
        </InteractiveMap>
      ) : (
        <View className="flex-1 bg-muted" />
      )}

      <VehicleInfoSheet
        vehicle={sheetVehicle?.vehicle ?? null}
        onClose={() => setSheetId(undefined)}
        etaLabel={sheetVehicle && !sheetVehicle.arrival ? `Not passing ${waitingStop?.name ?? 'your stop'}` : undefined}
      />
    </View>
  );
}

function UserDot({ x, y }: { x: number; y: number }) {
  return (
    <View
      pointerEvents="none"
      accessibilityLabel="Your location"
      className="absolute size-10 items-center justify-center rounded-full"
      style={{ left: x - 20, top: y - 20 }}>
      <View className="absolute inset-0 rounded-full bg-info opacity-20" />
      <View className="size-4 rounded-full border-[3px] border-white bg-info" />
    </View>
  );
}

const RouteLines = memo(function RouteLines({
  lines,
  project,
  color,
}: {
  lines: LiveLine[];
  project: Project;
  color: string;
}) {
  return lines.map((line) => (
    <Polyline
      key={line.routeId}
      points={toPoints(line.path, project)}
      fill="none"
      stroke={color}
      strokeOpacity={0.28}
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ));
});

const StopMarkers = memo(function StopMarkers({
  stops,
  project,
  size,
  waitingStopId,
  walkMin,
  onSelect,
}: {
  stops: LiveStop[];
  project: Project;
  size: Size;
  waitingStopId: string;
  walkMin?: number;
  onSelect: (id: string) => void;
}) {
  return stops.map((stop) => {
    const p = project(stop.coord);
    if (!inOverscan(p, size)) return null;
    return (
      <StopMarker
        key={stop.id}
        stop={stop}
        x={p.x}
        y={p.y}
        waiting={stop.id === waitingStopId}
        walkMin={stop.id === waitingStopId ? walkMin : undefined}
        onPress={() => onSelect(stop.id)}
      />
    );
  });
});
