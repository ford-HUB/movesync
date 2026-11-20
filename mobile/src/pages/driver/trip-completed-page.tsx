import { router } from 'expo-router';
import { View } from 'react-native';

import { Screen } from '@/components/shared/screen';
import { SuccessHero } from '@/components/shared/success-hero';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';

/** Trip Completed! (driver board #13). */
export function TripCompletedPage() {
  return (
    <Screen
      footer={
        <>
          <Button onPress={() => router.push(routeTo.driverTrip('latest'))}>
            <Text>View Trip Details</Text>
          </Button>
          <Button variant="outline" onPress={() => router.replace(ROUTES.driverHome)}>
            <Text>Back to Home</Text>
          </Button>
        </>
      }>
      <View className="flex-1 items-center justify-center gap-4">
        <SuccessHero />
        <Text variant="h1">Trip Completed!</Text>
        <Text variant="muted" className="text-center text-base leading-6">
          The trip has been successfully{'\n'}ended and recorded.
        </Text>
      </View>
    </Screen>
  );
}
