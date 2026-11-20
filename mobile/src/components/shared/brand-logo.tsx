import { Image } from 'expo-image';
import { useColorScheme } from 'nativewind';
import { View } from 'react-native';

import { BRAND } from '@/constants/brand';
import { cn } from '@/lib/utils';

// The current logo export is an opaque app-icon tile (black corners baked in, no alpha).
// Clipping slightly past its ~17% corner radius hides them so the white tile blends into
// the white screen. Drop the clip once a transparent logo export exists.
const CORNER_CLIP = 0.18;

/** Stacked MoveSync logo (mark + wordmark). */
export function BrandLogo({ size = 160, className }: { size?: number; className?: string }) {
  return (
    <View
      className={cn('overflow-hidden bg-background', className)}
      style={{ width: size, height: size, borderRadius: size * CORNER_CLIP }}>
      <Image
        source={BRAND.logo}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
        accessibilityLabel={BRAND.name}
      />
    </View>
  );
}

const HORIZONTAL_ASPECT = 1647 / 480;

export function BrandLogoHorizontal({ height = 40 }: { height?: number }) {
  const { colorScheme } = useColorScheme();
  return (
    <Image
      source={colorScheme === 'dark' ? BRAND.logoHorizontalOnDark : BRAND.logoHorizontal}
      style={{ width: height * HORIZONTAL_ASPECT, height }}
      contentFit="contain"
      accessibilityLabel={BRAND.name}
    />
  );
}
