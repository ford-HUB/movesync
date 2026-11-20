/* eslint-disable react/no-unknown-property -- R3F JSX props are three.js object properties */
import { useLayoutEffect, useMemo } from 'react';
import { View } from 'react-native';

import { adaptGLContext, Canvas, useThree } from '@/components/transit/three-fiber';
import { themeColor } from '@/lib/three-color';
import { AVATAR_COLORS, THEME } from '@/theme/colors';

/** Pixels per scene unit; the figure is ~1.8 units (metres) tall. */
const UNIT_PX = 30;
const WIDTH_PX = 64;
const HEIGHT_PX = 88;
const LOOK_AT_Y = 0.85;
/** Steeper than this and a standing figure reads as a blob seen from above. */
const MAX_ELEVATION_DEG = 60;

const toRad = (deg: number) => (deg * Math.PI) / 180;

function elevationFor(pitchDeg: number) {
  return toRad(Math.min(MAX_ELEVATION_DEG, 90 - pitchDeg));
}

/** Screen offset (px, down from the canvas centre) of the figure's feet, so they sit on the coordinate. */
export function avatarFeetOffset(pitchDeg: number) {
  return HEIGHT_PX / 2 + LOOK_AT_Y * Math.cos(elevationFor(pitchDeg)) * UNIT_PX;
}

function TiltedCamera({ elevation }: { elevation: number }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const distance = 10;
    camera.position.set(0, LOOK_AT_Y + distance * Math.sin(elevation), distance * Math.cos(elevation));
    camera.lookAt(0, LOOK_AT_Y, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, elevation, invalidate]);
  return null;
}

function Person({ yaw }: { yaw: number }) {
  const palette = useMemo(() => {
    const light = THEME.light;
    return {
      shirt: themeColor(light.info),
      pants: themeColor(light.foreground),
      bag: themeColor(light.primary),
      skin: themeColor(AVATAR_COLORS.skin),
      hair: themeColor(AVATAR_COLORS.hair),
      shoes: themeColor(AVATAR_COLORS.shoes),
      halo: themeColor(light.info),
    };
  }, []);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.002}>
        <circleGeometry args={[0.62, 24]} />
        <meshBasicMaterial color={palette.halo} transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004}>
        <ringGeometry args={[0.54, 0.62, 24]} />
        <meshBasicMaterial color={palette.halo} transparent opacity={0.85} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.006} scale={[1, 0.8, 1]}>
        <circleGeometry args={[0.3, 12]} />
        <meshBasicMaterial color="black" transparent opacity={0.25} depthWrite={false} />
      </mesh>

      {/* Front of the figure is +Z before `yaw`. */}
      <group rotation-y={yaw}>
        {[-1, 1].map((side) => (
          <group key={side} position-x={side * 0.1}>
            <mesh position={[0, 0.05, 0.04]}>
              <boxGeometry args={[0.15, 0.1, 0.27]} />
              <meshStandardMaterial color={palette.shoes} flatShading roughness={0.9} />
            </mesh>
            <mesh position-y={0.47}>
              <boxGeometry args={[0.15, 0.76, 0.17]} />
              <meshStandardMaterial color={palette.pants} flatShading roughness={0.9} />
            </mesh>
            <group position={[side * 0.2, 1.38, 0]} rotation-z={side * 0.12}>
              <mesh position-y={-0.27}>
                <boxGeometry args={[0.11, 0.54, 0.12]} />
                <meshStandardMaterial color={palette.shirt} flatShading roughness={0.8} />
              </mesh>
              <mesh position-y={-0.6}>
                <boxGeometry args={[0.1, 0.12, 0.11]} />
                <meshStandardMaterial color={palette.skin} flatShading roughness={0.8} />
              </mesh>
            </group>
          </group>
        ))}
        <mesh position-y={1.12}>
          <cylinderGeometry args={[0.23, 0.18, 0.62, 6]} />
          <meshStandardMaterial color={palette.shirt} flatShading roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.13, -0.24]}>
          <boxGeometry args={[0.3, 0.38, 0.14]} />
          <meshStandardMaterial color={palette.bag} flatShading roughness={0.7} />
        </mesh>
        <mesh position-y={1.47}>
          <cylinderGeometry args={[0.06, 0.07, 0.1, 6]} />
          <meshStandardMaterial color={palette.skin} flatShading roughness={0.8} />
        </mesh>
        <mesh position-y={1.63}>
          <icosahedronGeometry args={[0.17, 1]} />
          <meshStandardMaterial color={palette.skin} flatShading roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.69, -0.03]} scale={[1.02, 0.75, 1]}>
          <icosahedronGeometry args={[0.175, 1]} />
          <meshStandardMaterial color={palette.hair} flatShading roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * "You are here" as a standing low-poly person, for tilted map previews. The figure turns to face
 * `heading`, is viewed at the map's `pitch`, and is anchored by its feet at (x, y).
 */
export function UserAvatar3D({
  x,
  y,
  heading,
  pitch,
}: {
  x: number;
  y: number;
  /** Degrees clockwise from screen-up (heading minus map bearing). */
  heading: number;
  pitch: number;
}) {
  const elevation = elevationFor(pitch);
  return (
    <View
      pointerEvents="none"
      accessibilityLabel="Your location and direction"
      className="absolute"
      style={{ left: x - WIDTH_PX / 2, top: y - avatarFeetOffset(pitch), width: WIDTH_PX, height: HEIGHT_PX }}>
      <Canvas
        flat
        orthographic
        frameloop="demand"
        camera={{ zoom: UNIT_PX, near: 0.1, far: 50 }}
        gl={{ alpha: true, antialias: true }}
        onCreated={({ gl }) => {
          adaptGLContext(gl.getContext());
          gl.setClearColor(0x000000, 0);
        }}
        // R3F's web Canvas sets pointer-events: auto on itself.
        style={{ flex: 1, pointerEvents: 'none' }}>
        <TiltedCamera elevation={elevation} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[-3, 6, 5]} intensity={1.7} />
        <Person yaw={Math.PI - toRad(heading)} />
      </Canvas>
    </View>
  );
}
