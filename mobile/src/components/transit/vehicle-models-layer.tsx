/* eslint-disable react/no-unknown-property -- R3F JSX props are three.js object properties */
import { memo, Suspense, useEffect, useMemo, useRef } from 'react';
import Animated from 'react-native-reanimated';
import { DoubleSide, Mesh, MeshStandardMaterial, type Group, type Material } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { useDrawnFrameSync } from '@/components/shared/interactive-map';
import { adaptGLContext, Canvas, modelUrl, useFrame, useLoader } from '@/components/transit/three-fiber';
import { OCCUPANCY_STATUS } from '@/constants/status';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { useVehicleModelGeometries } from '@/hooks/use-vehicle-model';
import { poseAt, vehicleKmAt } from '@/lib/fleet-sim';
import { projectToMap, type MapView } from '@/lib/map';
import type { VehicleModelGeometry } from '@/lib/ply-geometry';
import { themeColor } from '@/lib/three-color';
import type { FleetSeed, LiveLine, OccupancyStatus, VehicleType } from '@/types/transit';

type DefaultModelType = 'bus' | 'uv_express';

// Pivot is the base centre, real-world metres, front = +Z (Low Poly Vehicles Pack, assets/3D-model).
type ModelSpec = { source: number; trimMaterials: string[]; lengthM: number; widthM: number };

const BOOST: Record<VehicleType, number> = { bus: 1, jeepney: 1.2, uv_express: 1.45 };

const MODELS: Record<DefaultModelType, ModelSpec> = {
  bus: {
    source: require('@/assets/3D-model/GLB/city_bus.glb'),
    trimMaterials: [],
    lengthM: 11.1,
    widthM: 2.6,
  },
  uv_express: {
    source: require('@/assets/3D-model/GLB/delivery_van.glb'),
    trimMaterials: ['carblue'],
    lengthM: 5.5,
    widthM: 2.1,
  },
};

const TILT_RAD = 0.7;
/** The canvas extends this far past each screen edge so the frame-sync shift never exposes an empty strip. */
const CANVAS_OVERSCAN_PX = 48;
/** Models whose centre is this far outside the canvas are hidden instead of drawn. */
const CULL_MARGIN_PX = CANVAS_OVERSCAN_PX + 60;

/** Models are drawn larger than true scale so they stay readable; grows gently with zoom. */
const pxPerMetre = (zoom: number) => Math.min(7, Math.max(2.8, 4.2 * 2 ** ((zoom - 15) * 0.5)));

export type ModelVehicle = {
  id: string;
  type: VehicleType;
  modelId: string | null;
  occupancy: OccupancyStatus;
  seed: FleetSeed;
  line: LiveLine;
};

type LayerProps = {
  vehicles: ModelVehicle[];
  /** Live camera, read every frame so models track gestures without React renders. */
  liveView: () => MapView;
  size: { width: number; height: number };
  simSecondsNow: () => number;
  selectedId?: string;
};

type ModelProps = Omit<LayerProps, 'vehicles' | 'selectedId'> & {
  vehicle: ModelVehicle;
  custom: VehicleModelGeometry | undefined;
  statusColor: string;
  trimColor: string;
  selected: boolean;
};

function DefaultBody({ spec, trimColor }: { spec: ModelSpec; trimColor: string }) {
  const gltf = useLoader(GLTFLoader, modelUrl(spec.source));
  const object = useMemo(() => {
    const trim = themeColor(trimColor);
    const recolor = (m: Material) =>
      m instanceof MeshStandardMaterial && spec.trimMaterials.includes(m.name) ? Object.assign(m.clone(), { color: trim }) : m;
    const root = gltf.scene.clone(true);
    root.traverse((o) => {
      if (o instanceof Mesh) o.material = Array.isArray(o.material) ? o.material.map(recolor) : recolor(o.material);
    });
    return root;
  }, [gltf, spec, trimColor]);
  return <primitive object={object} />;
}

function CustomBody({ model }: { model: VehicleModelGeometry }) {
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        color: model.hasColors ? 0xffffff : 0xb8bcc4,
        vertexColors: model.hasColors,
        roughness: 0.75,
        metalness: 0.05,
        side: DoubleSide,
      }),
    [model]
  );
  useEffect(() => () => material.dispose(), [material]);
  return <mesh geometry={model.geometry} material={material} />;
}

function VehicleModel({ vehicle, custom, liveView, size, simSecondsNow, statusColor, trimColor, selected }: ModelProps) {
  const spec = MODELS[vehicle.type === 'jeepney' ? 'uv_express' : vehicle.type];
  const lengthM = custom?.lengthM ?? spec.lengthM;
  const widthM = custom?.widthM ?? spec.widthM;
  const boost = BOOST[vehicle.type];
  const placed = useRef<Group>(null);
  const scaler = useRef<Group>(null);
  const heading = useRef<Group>(null);

  useFrame(() => {
    const group = placed.current;
    if (!group) return;
    const view = liveView();
    const pose = poseAt(vehicle.line, vehicleKmAt(vehicle.seed, vehicle.line, simSecondsNow()));
    const p = projectToMap(pose.coord, view.center, view.zoom, size.width, size.height);
    group.visible =
      p.x > -CULL_MARGIN_PX &&
      p.x < size.width + CULL_MARGIN_PX &&
      p.y > -CULL_MARGIN_PX &&
      p.y < size.height + CULL_MARGIN_PX;
    if (!group.visible) return;
    group.position.set(p.x - size.width / 2, size.height / 2 - p.y, 0);
    scaler.current?.scale.setScalar(pxPerMetre(view.zoom) * boost);
    if (heading.current) heading.current.rotation.z = Math.PI - (pose.bearingDeg * Math.PI) / 180;
  });

  const ringInner = lengthM / 2 + 0.6;
  const ringWidth = selected ? 1.6 : 0.9;
  const ringColor = themeColor(statusColor);

  return (
    <group ref={placed} visible={false}>
      <group rotation-x={-TILT_RAD}>
        <group ref={scaler}>
          <group ref={heading}>
            <mesh position-z={0.05} scale={[widthM * 0.8, lengthM * 0.58, 1]}>
              <circleGeometry args={[1, 24]} />
              <meshBasicMaterial color="black" transparent opacity={0.18} depthWrite={false} />
            </mesh>
            <mesh position-z={0.1}>
              <ringGeometry args={[ringInner, ringInner + ringWidth, 48]} />
              <meshBasicMaterial color={ringColor} />
            </mesh>
            {selected && (
              <mesh position-z={0.1}>
                <ringGeometry args={[ringInner + ringWidth, ringInner + ringWidth + 0.35, 48]} />
                <meshBasicMaterial color={themeColor(trimColor)} />
              </mesh>
            )}
            <group rotation-x={Math.PI / 2}>
              {custom ? <CustomBody model={custom} /> : <DefaultBody spec={spec} trimColor={trimColor} />}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

function DrawnFrameReporter({ liveView, onDrawn }: { liveView: () => MapView; onDrawn: (view: MapView) => void }) {
  const last = useRef<MapView>(null);
  useFrame(() => {
    const view = liveView();
    if (view === last.current) return;
    last.current = view;
    onDrawn(view);
  });
  return null;
}

export const VehicleModelsLayer = memo(function VehicleModelsLayer({
  vehicles,
  liveView,
  size,
  simSecondsNow,
  selectedId,
}: LayerProps) {
  const colors = useThemeColors();
  const geometries = useVehicleModelGeometries(vehicles);
  const { style, markDrawn } = useDrawnFrameSync();
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: -CANVAS_OVERSCAN_PX,
          top: -CANVAS_OVERSCAN_PX,
          width: size.width + 2 * CANVAS_OVERSCAN_PX,
          height: size.height + 2 * CANVAS_OVERSCAN_PX,
        },
        style,
      ]}>
      <Canvas
        flat
        orthographic
        camera={{ position: [0, 0, 1000], zoom: 1, near: 1, far: 4000 }}
        gl={{ alpha: true, antialias: true }}
        onCreated={({ gl }) => {
          adaptGLContext(gl.getContext());
          gl.setClearColor(0x000000, 0);
        }}
        // R3F's web Canvas sets pointer-events: auto on itself, which would swallow taps on stops underneath.
        style={{ flex: 1, pointerEvents: 'none' }}>
        <DrawnFrameReporter liveView={liveView} onDrawn={markDrawn} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[-400, 600, 900]} intensity={1.8} />
        <Suspense fallback={null}>
          {vehicles.map((v) => (
            <VehicleModel
              key={v.id}
              vehicle={v}
              custom={v.modelId ? geometries.get(v.modelId) : undefined}
              liveView={liveView}
              size={size}
              simSecondsNow={simSecondsNow}
              statusColor={colors[OCCUPANCY_STATUS[v.occupancy].tone as 'success' | 'warning' | 'destructive']}
              trimColor={colors.foreground}
              selected={v.id === selectedId}
            />
          ))}
        </Suspense>
      </Canvas>
    </Animated.View>
  );
});
