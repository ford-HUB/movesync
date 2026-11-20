import { View } from 'react-native';

/** Blue dot = where the trip starts, yellow pin dot = destination (same as the map markers). */
export function TripEndpointMarker({ kind }: { kind: 'origin' | 'destination' }) {
  if (kind === 'origin') {
    return (
      <View className="size-5 items-center justify-center rounded-full bg-info-tint">
        <View className="size-3 rounded-full border-2 border-background bg-info" />
      </View>
    );
  }
  return (
    <View className="size-5 items-center justify-center rounded-full bg-primary">
      <View className="size-2 rounded-full bg-primary-foreground" />
    </View>
  );
}
