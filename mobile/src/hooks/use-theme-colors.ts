import { useColorScheme } from 'nativewind';

import { THEME } from '@/theme/colors';

/** Theme colors as JS values, for SVG / maps / navigation (classes everywhere else). */
export function useThemeColors() {
  const { colorScheme } = useColorScheme();
  return THEME[colorScheme ?? 'light'];
}
