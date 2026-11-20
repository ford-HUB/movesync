import { Image } from 'expo-image';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/shared/brand-logo';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { BRAND } from '@/constants/brand';
import { ILLUSTRATIONS } from '@/constants/illustrations';
import { ROUTES } from '@/constants/routes';

/**
 * Entry / Back to Login (commuter board, screen 17): logo, slogan, hero illustration,
 * then Sign In (primary) and Create Account (outline) pinned to the bottom.
 */
export function EntryPage() {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }}>
      <View className="w-full max-w-md flex-1 self-center">
        <View className="items-center gap-2 px-6">
          <BrandLogo size={160} />
          <Text variant="h4" className="text-center">
            {BRAND.slogan.replace('. ', '.\n')}
          </Text>
        </View>

        <View className="my-4 min-h-48 flex-1">
          <Image
            source={ILLUSTRATIONS.roadJeep}
            style={{ flex: 1 }}
            contentFit="contain"
            accessible={false}
          />
        </View>

        <View className="gap-3 px-6">
          <Button onPress={() => router.push(ROUTES.login)}>
            <Text>Sign In</Text>
          </Button>
          <Button variant="outline" onPress={() => router.push(ROUTES.createAccount)}>
            <Text>Create Account</Text>
          </Button>
        </View>
      </View>
    </View>
  );
}
