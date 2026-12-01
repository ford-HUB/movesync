import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { UserAvatar3D } from '@/components/shared/user-avatar-3d';
import { VehicleAvatar } from '@/components/shared/vehicle-avatar';
import { Text } from '@/components/ui/text';
import { env } from '@/config/env';
import type { StatusTone } from '@/constants/status';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { fitBounds, projectWithCamera, staticMapUrl, unprojectFromMap, type FitPadding } from '@/lib/map';
import { cn } from '@/lib/utils';
import type { LatLng, VehicleType } from '@/types/transit';

export type MapMarker =
  | {
      id: string;
      kind: 'vehicle';
      coord: LatLng;
      vehicleType: VehicleType;
      /** Status-colored ring for the selected / tracked vehicle. */
      ringTone?: StatusTone;
      label?: string;
      onPress?: () => void;
    }
  /** heading: degrees clockwise from north; shows a standing 3D person facing that way instead of the dot. */
  | { id: string; kind: 'user'; coord: LatLng; heading?: number }
  /** A trip's chosen starting point (not the live GPS dot). */
  | { id: string; kind: 'origin'; coord: LatLng; label?: string }
  | { id: string; kind: 'stop'; coord: LatLng; label?: string }
  | { id: string; kind: 'pin'; coord: LatLng; label?: string };

export type MapPath = {
  id: string;
  coords: LatLng[];
  /** Actual path = solid, predicted path = dashed. */
  variant?: 'solid' | 'dashed';
  /** info = rider routes (blue); primary = the driver's assigned route (yellow); muted = walking. */
  color?: 'info' | 'primary' | 'muted';
};

type StaticMapProps = {
  center?: LatLng;
  zoom?: number;
  /** Fit the view to these coordinates instead of center/zoom. */
  fitTo?: LatLng[];
  fitPadding?: FitPadding;
  markers?: MapMarker[];
  paths?: MapPath[];
  className?: string;
  /** Floating overlays (search pill, FABs, cards). */
  children?: ReactNode;
  accessibilityLabel?: string;
  /** Makes the map tappable (e.g. drop a pin) and reports the coordinate under the tap. */
  onMapPress?: (coord: LatLng) => void;
  /** satellite = aerial imagery with street labels; light = white base that shows only building blocks and roads. */
  mapStyle?: 'streets' | 'satellite' | 'light';
  /** Camera tilt in degrees (0–60). onMapPress assumes a flat map, so don't combine them. */
  pitch?: number;
  /** Degrees clockwise from north that point up on screen. */
  bearing?: number;
};

const MAP_STYLE_ID = {
  streets: 'mapbox/streets-v12',
  satellite: 'mapbox/satellite-streets-v12',
  light: 'mapbox/light-v11',
};

/** Marker footprint (px) so it can be centered on its coordinate. */
const MARKER_SIZE = { user: 40, origin: 20, stop: 16, vehicle: 40, vehicleRing: 50, pin: 32 };

/**
 * Design-phase map: a Mapbox Static Images map of the area, with routes and markers drawn
 * on top using the same Web Mercator projection. Works in Expo Go, dev builds and web.
 * Swap to @rnmapbox/maps (dev build) behind these props for live, interactive maps.
 */
export function StaticMap({
  center,
  zoom = 14,
  fitTo,
  fitPadding = 56,
  markers = [],
  paths = [],
  className,
  children,
  accessibilityLabel = 'Map',
  onMapPress,
  mapStyle = 'streets',
  pitch = 0,
  bearing = 0,
}: StaticMapProps) {
  const colors = useThemeColors();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const token = env.mapboxPublicKey;
  const ready = size.width > 0 && size.height > 0;

  const view =
    ready && fitTo && fitTo.length > 1
      ? fitBounds(fitTo, size.width, size.height, fitPadding)
      : { center: center ?? fitTo?.[0] ?? { lat: 10.316, lng: 123.959 }, zoom };

  const project = (coord: LatLng) =>
    projectWithCamera(coord, view.center, view.zoom, size.width, size.height, { bearing, pitch });

  return (
    <View
      className={cn('overflow-hidden bg-muted', className)}
      accessibilityLabel={accessibilityLabel}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize({ width: Math.round(width), height: Math.round(height) });
      }}>
      {ready && token && (
        <Image
          source={{
            uri: staticMapUrl({
              token,
              center: view.center,
              zoom: view.zoom,
              ...size,
              style: MAP_STYLE_ID[mapStyle],
              bearing,
              pitch,
            }),
          }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          accessible={false}
        />
      )}
      {!token && (
        <View className="absolute inset-0 items-center justify-center p-6">
          <Text variant="muted" className="text-center text-xs">
            Map preview needs EXPO_PUBLIC_MAPBOX_PUBLIC_KEY in mobile/.env
          </Text>
        </View>
      )}

      {ready && onMapPress && (
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Tap to choose a point on the map"
          onPress={(e) => {
            // react-native-web passes the DOM click event, which has offsetX/Y but no locationX/Y.
            const ne = e.nativeEvent as typeof e.nativeEvent & { offsetX?: number; offsetY?: number };
            const x = Number.isFinite(ne.locationX) ? ne.locationX : ne.offsetX;
            const y = Number.isFinite(ne.locationY) ? ne.locationY : ne.offsetY;
            if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) return;
            onMapPress(unprojectFromMap(x, y, view.center, view.zoom, size.width, size.height));
          }}
        />
      )}

      {ready && (
        <>
          <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} pointerEvents="none">
            {paths.map((path) => {
              const points = path.coords
                .map(project)
                .filter((p) => p !== null)
                .map((p) => `${p.x},${p.y}`)
                .join(' ');
              const stroke =
                path.color === 'primary' ? colors.primary : path.color === 'muted' ? colors.mutedForeground : colors.info;
              return path.variant === 'dashed' ? (
                <Polyline
                  key={path.id}
                  points={points}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={4}
                  strokeDasharray={path.color === 'muted' ? '1 8' : '10 8'}
                  strokeLinecap="round"
                />
              ) : (
                <Polyline
                  key={path.id}
                  points={points}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}
          </Svg>

          {markers.map((m) => {
            const point = project(m.coord);
            if (!point) return null;
            const { x, y } = point;
            if (m.kind === 'user' && m.heading !== undefined) {
              return <UserAvatar3D key={m.id} x={x} y={y} heading={m.heading - bearing} pitch={pitch} />;
            }
            if (m.kind === 'user') {
              const s = MARKER_SIZE.user;
              return (
                <View
                  key={m.id}
                  pointerEvents="none"
                  accessibilityLabel="Your location"
                  className="absolute items-center justify-center rounded-full"
                  style={{ left: x - s / 2, top: y - s / 2, width: s, height: s }}>
                  <View className="absolute inset-0 rounded-full bg-info opacity-20" />
                  <View className="size-4 rounded-full border-[3px] border-white bg-info" />
                </View>
              );
            }
            if (m.kind === 'origin') {
              const s = MARKER_SIZE.origin;
              return (
                <View
                  key={m.id}
                  pointerEvents="none"
                  accessibilityLabel={m.label ? `Start: ${m.label}` : 'Start'}
                  className="absolute rounded-full border-[3px] border-white bg-info"
                  style={{ left: x - s / 2, top: y - s / 2, width: s, height: s }}
                />
              );
            }
            if (m.kind === 'stop') {
              const s = MARKER_SIZE.stop;
              return (
                <View
                  key={m.id}
                  pointerEvents="none"
                  accessibilityLabel={m.label ? `Stop: ${m.label}` : 'Stop'}
                  className="absolute rounded-full border-[3px] border-info bg-white"
                  style={{ left: x - s / 2, top: y - s / 2, width: s, height: s }}
                />
              );
            }
            if (m.kind === 'pin') {
              const s = MARKER_SIZE.pin;
              return (
                <View
                  key={m.id}
                  pointerEvents="none"
                  accessibilityLabel={m.label ?? 'Destination'}
                  className="absolute items-center"
                  style={{ left: x - s / 2, top: y - s, width: s, height: s }}>
                  <View className="size-6 items-center justify-center rounded-full border-2 border-white bg-primary">
                    <View className="size-2 rounded-full bg-primary-foreground" />
                  </View>
                  <View className="h-2 w-0.5 bg-primary-foreground" />
                </View>
              );
            }
            const s = m.ringTone ? MARKER_SIZE.vehicleRing : MARKER_SIZE.vehicle;
            return (
              <Pressable
                key={m.id}
                onPress={m.onPress}
                disabled={!m.onPress}
                accessibilityRole={m.onPress ? 'button' : undefined}
                accessibilityLabel={m.label}
                className="absolute items-center justify-center"
                style={{ left: x - s / 2, top: y - s / 2, width: s, height: s }}>
                <VehicleAvatar type={m.vehicleType} size="sm" ringTone={m.ringTone} />
              </Pressable>
            );
          })}
        </>
      )}

      {children}
    </View>
  );
}
