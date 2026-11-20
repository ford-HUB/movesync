import type { THEME } from '@/theme/colors';

type ThemeColor = keyof (typeof THEME)['light'];

export type AvatarHairStyle = 'short' | 'buzz' | 'long' | 'bun' | 'curly';

export type AvatarPreset = {
  id: string;
  label: string;
  skin: string;
  hair: string;
  hairStyle: AvatarHairStyle;
  shirt: ThemeColor;
  background: ThemeColor;
};

// Illustration colors for the SVG characters (skin, hair, face), not UI theme tokens.
const SKIN = { light: '#F6D2B4', lightMedium: '#E8B48C', medium: '#C68B5E', mediumDeep: '#9A6440', deep: '#6B4329' };
const HAIR = { black: '#2B2522', darkBrown: '#3A2A20', brown: '#5A3B26' };
export const AVATAR_FACE = { features: '#2B2522', blush: '#F28B82' };

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'rider-1', label: 'Short hair, yellow shirt', skin: SKIN.lightMedium, hair: HAIR.black, hairStyle: 'short', shirt: 'primary', background: 'accent' },
  { id: 'rider-2', label: 'Long hair, blue shirt', skin: SKIN.medium, hair: HAIR.black, hairStyle: 'long', shirt: 'info', background: 'infoTint' },
  { id: 'rider-3', label: 'Buzz cut, green shirt', skin: SKIN.deep, hair: HAIR.black, hairStyle: 'buzz', shirt: 'success', background: 'successTint' },
  { id: 'rider-4', label: 'Hair bun, orange shirt', skin: SKIN.light, hair: HAIR.brown, hairStyle: 'bun', shirt: 'warning', background: 'warningTint' },
  { id: 'rider-5', label: 'Curly hair, red shirt', skin: SKIN.mediumDeep, hair: HAIR.black, hairStyle: 'curly', shirt: 'destructive', background: 'destructiveTint' },
  { id: 'rider-6', label: 'Short hair, dark shirt', skin: SKIN.light, hair: HAIR.brown, hairStyle: 'short', shirt: 'foreground', background: 'muted' },
  { id: 'rider-7', label: 'Long hair, yellow shirt', skin: SKIN.deep, hair: HAIR.darkBrown, hairStyle: 'long', shirt: 'primary', background: 'brandTint' },
  { id: 'rider-8', label: 'Curly hair, blue shirt', skin: SKIN.lightMedium, hair: HAIR.darkBrown, hairStyle: 'curly', shirt: 'info', background: 'accent' },
];

export const getAvatarPreset = (id: string) => AVATAR_PRESETS.find((preset) => preset.id === id);
