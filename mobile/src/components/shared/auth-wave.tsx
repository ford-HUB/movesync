import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useThemeColors } from '@/hooks/use-theme-colors';

/** Soft yellow wave across the top of every auth / registration screen. */
export function AuthWave() {
  const colors = useThemeColors();
  return (
    <View pointerEvents="none" className="absolute left-0 right-0 top-0" style={{ height: 190 }}>
      <Svg width="100%" height="100%" viewBox="0 0 390 190" preserveAspectRatio="none">
        <Path
          d="M0 0H390V82C352 120 312 128 262 112C206 94 174 128 132 150C92 171 44 168 0 150Z"
          fill={colors.brandTint}
        />
      </Svg>
    </View>
  );
}
