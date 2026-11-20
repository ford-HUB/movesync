import type { ReactNode } from 'react';
import { View } from 'react-native';

import { StaticMap, type MapMarker, type MapPath } from '@/components/shared/static-map';
import { Text } from '@/components/ui/text';
import type { Place, TripOption } from '@/types/transit';

type TripMapProps = {
  from: Place;
  to: Place;
  option?: TripOption;
  className?: string;
  children?: ReactNode;
};

/** A trip drawn on the map: rides as solid blue lines, walking as gray dots. */
export function TripMap({ from, to, option, className, children }: TripMapProps) {
  const paths: MapPath[] = (option?.legs ?? []).map((leg, i) =>
    leg.kind === 'walk'
      ? { id: `leg-${i}`, coords: leg.path, variant: 'dashed', color: 'muted' }
      : { id: `leg-${i}`, coords: leg.stops.map((s) => s.coord), color: 'info' }
  );
  const rideStops: MapMarker[] = (option?.legs ?? []).flatMap((leg) =>
    leg.kind === 'ride'
      ? [leg.stops[0], leg.stops[leg.stops.length - 1]].map((s) => ({
          id: `${leg.routeId}-${s.id}`,
          kind: 'stop' as const,
          coord: s.coord,
          label: s.name,
        }))
      : []
  );
  const markers: MapMarker[] = [
    ...rideStops,
    from.id === 'current'
      ? { id: 'from', kind: 'user', coord: from.coord }
      : { id: 'from', kind: 'origin', coord: from.coord, label: from.name },
    { id: 'to', kind: 'pin', coord: to.coord, label: to.name },
  ];

  return (
    <StaticMap
      className={className}
      fitTo={[from.coord, to.coord, ...paths.flatMap((p) => p.coords)]}
      paths={paths}
      markers={markers}
      accessibilityLabel={`Map of the trip from ${from.name} to ${to.name}`}>
      {children}
    </StaticMap>
  );
}

export function TripMapLegend() {
  return (
    <View className="flex-row items-center gap-3 self-start rounded-full bg-background/95 px-3 py-1.5 shadow-sm shadow-black/10">
      <View className="flex-row items-center gap-1.5">
        <View className="h-1 w-4 rounded-full bg-info" />
        <Text className="text-xs font-medium">Ride</Text>
      </View>
      <View className="flex-row items-center gap-1.5">
        <View className="flex-row gap-0.5">
          {[0, 1, 2].map((i) => (
            <View key={i} className="size-1 rounded-full bg-muted-foreground" />
          ))}
        </View>
        <Text className="text-xs font-medium">Walk</Text>
      </View>
    </View>
  );
}
