import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ArrowRightIcon } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/shared/brand-logo';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { BRAND } from '@/constants/brand';
import { ILLUSTRATIONS } from '@/constants/illustrations';
import { ROUTES } from '@/constants/routes';

/** Welcome (onboarding board, screen 2). First launch only. */
export function WelcomePage() {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }}>
      <View className="w-full max-w-md flex-1 self-center">
        {/* Entering animations live on Animated.View (style only); classes go on the inner View. */}
        <Animated.View entering={FadeInDown.duration(500)}>
          <View className="items-center gap-3 px-6">
            <BrandLogo size={120} />
            <Text variant="h1">Welcome to{'\n'}MoveSync</Text>
            <Text variant="muted" className="text-center text-base leading-6">
              {BRAND.tagline}
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(500)} style={{ flex: 1 }}>
          <View className="my-4 min-h-48 flex-1">
            <Image
              source={ILLUSTRATIONS.waitingAreaBus}
              style={{ flex: 1 }}
              contentFit="contain"
              accessible={false}
            />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(500)}>
          <View className="px-6">
            <Button onPress={() => router.push(ROUTES.onboarding)}>
              <Text>Get Started</Text>
              <Icon as={ArrowRightIcon} size={20} />
            </Button>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
