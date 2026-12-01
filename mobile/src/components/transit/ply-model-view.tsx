/* eslint-disable react/no-unknown-property -- R3F JSX props are three.js object properties */
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { View } from 'react-native';
import { DoubleSide, MeshStandardMaterial, type Group } from 'three';

import { adaptGLContext, Canvas, useFrame } from '@/components/transit/three-fiber';
import { Text } from '@/components/ui/text';
import { useVehicleModelGeometry } from '@/hooks/use-vehicle-model';
import type { VehicleModelGeometry } from '@/lib/ply-geometry';
import { cn } from '@/lib/utils';
import type { VehicleType } from '@/types/transit';

const AUTO_SPIN_RAD_PER_S = 0.4;
const DRAG_RAD_PER_PX = 0.012;
const IDLE_BEFORE_SPIN_MS = 2500;

type Spin = { angle: number; draggingSince: number | null; lastDragAt: number };

function SpinningModel({ model, advance }: { model: VehicleModelGeometry; advance: (delta: number) => number }) {
  const group = useRef<Group>(null);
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

  useFrame((_, delta) => {
    const angle = advance(delta);
    if (group.current) group.current.rotation.y = angle;
  });

  return (
    <group ref={group}>
      <mesh geometry={model.geometry} material={material} />
    </group>
  );
}

type Props = {
  modelId: string | null;
  type: VehicleType;
  label: string;
  fallback: ReactNode;
  caption?: string;
  className?: string;
};

export function PlyModelView({
  modelId,
  type,
  label,
  fallback,
  caption = "Drag to turn the driver's 3D model",
  className,
}: Props) {
  const { data: model } = useVehicleModelGeometry(modelId, type);
  const spin = useRef<Spin>({ angle: -0.6, draggingSince: null, lastDragAt: 0 });
  const drag = useRef({ startX: 0, startAngle: 0 });

  const advance = (delta: number) => {
    const state = spin.current;
    if (state.draggingSince === null && Date.now() - state.lastDragAt > IDLE_BEFORE_SPIN_MS) {
      state.angle += AUTO_SPIN_RAD_PER_S * delta;
    }
    return state.angle;
  };

  const endDrag = () => {
    spin.current.draggingSince = null;
    spin.current.lastDragAt = Date.now();
  };

  if (!model) return <>{fallback}</>;

  const length = model.lengthM;
  return (
    <View className={cn('gap-1', className)}>
      <View
        className="flex-1 overflow-hidden rounded-2xl bg-muted"
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${label}. Drag left or right to turn it.`}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => true}
        onResponderGrant={(event) => {
          drag.current = { startX: event.nativeEvent.pageX, startAngle: spin.current.angle };
          spin.current.draggingSince = Date.now();
        }}
        onResponderMove={(event) => {
          spin.current.angle = drag.current.startAngle + (event.nativeEvent.pageX - drag.current.startX) * DRAG_RAD_PER_PX;
        }}
        onResponderRelease={endDrag}
        onResponderTerminate={endDrag}>
        <Canvas
          camera={{ position: [length * 1.2, length * 0.75, length * 1.2], fov: 35, near: 0.1, far: length * 20 }}
          gl={{ alpha: true, antialias: true }}
          onCreated={({ gl, camera }) => {
            adaptGLContext(gl.getContext());
            gl.setClearColor(0x000000, 0);
            camera.lookAt(0, length * 0.12, 0);
          }}
          style={{ flex: 1 }}>
          <hemisphereLight args={[0xffffff, 0x8a8f98, 2.2]} />
          <directionalLight position={[length * 2, length * 3, length * 2]} intensity={1.6} />
          <SpinningModel model={model} advance={advance} />
        </Canvas>
      </View>
      <Text variant="muted" className="text-center text-xs">
        {caption}
      </Text>
    </View>
  );
}
