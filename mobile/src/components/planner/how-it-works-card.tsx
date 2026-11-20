import { Image } from 'expo-image';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { ILLUSTRATIONS } from '@/constants/illustrations';

const STEPS = [
  { title: 'Start from where you are', body: 'We use your current location. Tap “From” to change it.' },
  { title: 'Choose where you’re going', body: 'Search a place or drop a pin on the map.' },
  { title: 'Pick your ride', body: 'See which jeepneys, buses and UV Express go there, the fare, and when the next one comes.' },
];

/** First-time explainer for the trip planner. */
export function HowItWorksCard() {
  return (
    <View className="gap-4 rounded-2xl border border-border bg-card p-4">
      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-base font-semibold">How trip planning works</Text>
          <Text variant="muted" className="text-xs">
            Three steps from “where am I?” to “which jeep do I ride?”
          </Text>
        </View>
        <Image source={ILLUSTRATIONS.map} style={{ width: 72, height: 72 }} contentFit="contain" accessible={false} />
      </View>
      {STEPS.map((step, i) => (
        <View key={step.title} className="flex-row gap-3">
          <View className="size-7 items-center justify-center rounded-full bg-primary">
            <Text className="text-sm font-bold text-primary-foreground">{i + 1}</Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold">{step.title}</Text>
            <Text variant="muted" className="text-xs leading-4">
              {step.body}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}
