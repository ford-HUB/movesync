import { useColorScheme } from 'nativewind';
import { View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { THEME } from '@/theme/colors';

const DOT = 8;
const ACTIVE_DOT = 24;

type PagerDotsProps = {
  count: number;
  /** Horizontal scroll offset of the pager. */
  scrollX: SharedValue<number>;
  pageWidth: number;
};

/** Dot pager: the active dot is yellow and wider, and morphs as the user swipes. */
export function PagerDots({ count, scrollX, pageWidth }: PagerDotsProps) {
  return (
    <View className="flex-row items-center justify-center gap-2" accessible={false}>
      {Array.from({ length: count }, (_, i) => (
        <Dot key={i} index={i} scrollX={scrollX} pageWidth={pageWidth} />
      ))}
    </View>
  );
}

function Dot({
  index,
  scrollX,
  pageWidth,
}: {
  index: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
}) {
  const { colorScheme } = useColorScheme();
  const theme = THEME[colorScheme ?? 'light'];

  const style = useAnimatedStyle(() => {
    const range = [(index - 1) * pageWidth, index * pageWidth, (index + 1) * pageWidth];
    return {
      width: interpolate(scrollX.value, range, [DOT, ACTIVE_DOT, DOT], 'clamp'),
      backgroundColor: interpolateColor(scrollX.value, range, [
        theme.border,
        theme.primary,
        theme.border,
      ]),
    };
  });

  return <Animated.View style={[{ height: DOT, borderRadius: DOT / 2 }, style]} />;
}
