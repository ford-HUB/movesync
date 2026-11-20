import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { AVATAR_FACE, getAvatarPreset, type AvatarPreset } from '@/constants/avatar-presets';
import { useThemeColors } from '@/hooks/use-theme-colors';

function Hair({ style, color }: { style: AvatarPreset['hairStyle']; color: string }) {
  switch (style) {
    case 'buzz':
      return <Path d="M32 38 C33 27 41 23 50 23 C59 23 67 27 68 38 C62 33 56 31 50 31 C44 31 38 33 32 38 Z" fill={color} />;
    case 'long':
      return <Path d="M30 46 C28 27 39 20 50 20 C62 20 72 27 70 46 C66 36 60 31 52 30 C46 34 38 37 30 46 Z" fill={color} />;
    case 'bun':
      return <Path d="M31 40 C31 28 40 22 50 22 C60 22 69 28 69 40 C63 33 57 30 50 30 C43 30 37 33 31 40 Z" fill={color} />;
    case 'curly':
      return (
        <>
          <Circle cx={34} cy={37} r={7} fill={color} />
          <Circle cx={40} cy={28} r={8} fill={color} />
          <Circle cx={50} cy={25} r={9} fill={color} />
          <Circle cx={60} cy={28} r={8} fill={color} />
          <Circle cx={66} cy={37} r={7} fill={color} />
        </>
      );
    default:
      return <Path d="M31 42 C30 27 39 21 50 21 C62 21 71 27 69 42 C66 34 58 30 50 31 C42 30 35 34 31 42 Z" fill={color} />;
  }
}

export function PresetAvatar({ presetId }: { presetId: string }) {
  const colors = useThemeColors();
  const preset = getAvatarPreset(presetId);
  if (!preset) return null;

  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100" accessible={false}>
      <Rect width={100} height={100} fill={colors[preset.background]} />
      {preset.hairStyle === 'long' && (
        <Path
          d="M27 44 C27 26 37 18 50 18 C63 18 73 26 73 44 L73 72 C73 76 69 78 66 76 L34 76 C31 78 27 76 27 72 Z"
          fill={preset.hair}
        />
      )}
      {preset.hairStyle === 'bun' && <Circle cx={50} cy={16} r={9} fill={preset.hair} />}
      <Rect x={43} y={56} width={14} height={16} rx={6} fill={preset.skin} />
      <Path d="M14 100 C14 77 30 67 50 67 C70 67 86 77 86 100 Z" fill={colors[preset.shirt]} />
      <Path d="M42 67 Q50 77 58 67 Z" fill={preset.skin} />
      <Circle cx={31} cy={46} r={4} fill={preset.skin} />
      <Circle cx={69} cy={46} r={4} fill={preset.skin} />
      <Ellipse cx={50} cy={44} rx={19} ry={21} fill={preset.skin} />
      <Hair style={preset.hairStyle} color={preset.hair} />
      <Circle cx={39} cy={52} r={3} fill={AVATAR_FACE.blush} opacity={0.35} />
      <Circle cx={61} cy={52} r={3} fill={AVATAR_FACE.blush} opacity={0.35} />
      <Circle cx={43} cy={46} r={2.2} fill={AVATAR_FACE.features} />
      <Circle cx={57} cy={46} r={2.2} fill={AVATAR_FACE.features} />
      <Path d="M44 54 Q50 59 56 54" stroke={AVATAR_FACE.features} strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
