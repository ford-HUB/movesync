import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useThemeColors } from '@/hooks/use-theme-colors';

const VIEW_W = 390;
const VIEW_H = 300;
const GROUND_Y = 262;

type Building = readonly [x: number, top: number, width: number];

const BACK_BUILDINGS: readonly Building[] = [
  [6, 118, 30],
  [40, 70, 26],
  [70, 96, 34],
  [112, 132, 24],
  [140, 84, 30],
  [176, 112, 22],
  [204, 58, 30],
  [240, 100, 26],
  [272, 128, 34],
  [312, 92, 28],
  [346, 120, 38],
];

const FRONT_BUILDINGS: readonly Building[] = [
  [-4, 168, 28],
  [28, 140, 22],
  [56, 178, 30],
  [92, 150, 24],
  [122, 186, 30],
  [160, 160, 26],
  [192, 190, 28],
  [226, 146, 22],
  [254, 176, 30],
  [292, 156, 24],
  [322, 180, 30],
  [358, 150, 36],
];

type Bush = readonly [cx: number, cy: number, r: number];

const BACK_BUSHES: readonly Bush[] = [
  [8, 238, 20],
  [36, 230, 22],
  [66, 236, 18],
  [96, 232, 20],
  [128, 240, 16],
  [154, 238, 14],
];

const FRONT_BUSHES: readonly Bush[] = [
  [-4, 252, 18],
  [22, 248, 16],
  [50, 250, 18],
  [80, 252, 14],
  [106, 252, 16],
  [134, 254, 12],
];

// Near end (bottom-left, wide) to far end (right edge, narrow).
const ROAD = [
  'M -40 300',
  'C 10 252, 90 228, 180 224',
  'C 270 220, 320 172, 400 128',
  'L 400 158',
  'C 330 196, 300 256, 210 270',
  'C 182 275, 174 286, 170 300',
  'Z',
].join(' ');

const LANE = 'M 62 300 C 100 260, 140 250, 200 248 C 280 244, 326 192, 400 143';

/** Static splash backdrop: city skyline, bushes, and the yellow road swoosh. */
export function SplashScene() {
  const colors = useThemeColors();

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, aspectRatio: VIEW_W / VIEW_H }}>
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id="skyline-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={0.6} />
            <Stop offset="0.7" stopColor={colors.background} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="road-fill" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={0.35} />
            <Stop offset="0.35" stopColor={colors.primary} stopOpacity={1} />
          </LinearGradient>
          <LinearGradient id="road-edge" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={colors.warning} stopOpacity={0} />
            <Stop offset="0.4" stopColor={colors.warning} stopOpacity={1} />
          </LinearGradient>
        </Defs>

        <G fill={colors.info} fillOpacity={0.1}>
          {BACK_BUILDINGS.map(([x, top, w]) => (
            <Rect key={`b${x}`} x={x} y={top} width={w} height={GROUND_Y - top} rx={2} />
          ))}
        </G>
        <G fill={colors.info} fillOpacity={0.16}>
          {FRONT_BUILDINGS.map(([x, top, w]) => (
            <Rect key={`f${x}`} x={x} y={top} width={w} height={GROUND_Y - top} rx={2} />
          ))}
        </G>
        <Rect x={0} y={0} width={VIEW_W} height={GROUND_Y} fill="url(#skyline-fade)" />

        <G fill={colors.success} fillOpacity={0.55}>
          {BACK_BUSHES.map(([cx, cy, r]) => (
            <Circle key={`bb${cx}`} cx={cx} cy={cy} r={r} />
          ))}
        </G>
        <G fill={colors.success} fillOpacity={0.85}>
          {FRONT_BUSHES.map(([cx, cy, r]) => (
            <Circle key={`fb${cx}`} cx={cx} cy={cy} r={r} />
          ))}
        </G>

        <Path d={ROAD} fill="url(#road-edge)" transform="translate(0 5)" />
        <Path d={ROAD} fill="url(#road-fill)" />
        <Path
          d={LANE}
          fill="none"
          stroke={colors.background}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="14 14"
        />
      </Svg>
    </View>
  );
}
