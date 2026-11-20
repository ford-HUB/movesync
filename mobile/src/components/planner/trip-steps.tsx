import { ChevronDownIcon, ChevronUpIcon, ClockIcon, FootprintsIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { TripEndpointMarker } from '@/components/planner/trip-endpoint-marker';
import { OccupancyBadge } from '@/components/shared/status-badge';
import { VehicleAvatar } from '@/components/shared/vehicle-avatar';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatClockTime, formatDistance } from '@/lib/format';
import { minutesUntilDeparture, rideName } from '@/lib/trip';
import { cn } from '@/lib/utils';
import type { RideLeg, TripOption } from '@/types/transit';

type Line = 'ride' | 'walk' | 'none';
type Step = { id: string; node: ReactNode; above: Line; below: Line; content: ReactNode };

type TripStepsProps = { option: TripOption; fromName: string; toName: string };

/** Step-by-step directions: solid blue line while riding, dotted gray line while walking. */
export function TripSteps({ option, fromName, toName }: TripStepsProps) {
  const steps: Omit<Step, 'above' | 'below'>[] = [
    {
      id: 'origin',
      node: <TripEndpointMarker kind="origin" />,
      content: <StepText title={fromName} subtitle={`Leave now · ${formatClockTime()}`} />,
    },
  ];

  option.legs.forEach((leg, i) => {
    if (leg.kind === 'walk') {
      steps.push({
        id: `walk-${i}`,
        node: (
          <View className="size-8 items-center justify-center rounded-full bg-muted">
            <Icon as={FootprintsIcon} size={16} className="text-muted-foreground" />
          </View>
        ),
        content: (
          <StepText
            title={`Walk ${leg.minutes} min`}
            subtitle={`${formatDistance(leg.distanceKm)} to ${leg.toName}`}
            muted
          />
        ),
      });
      return;
    }
    steps.push({
      id: `board-${i}`,
      node: <VehicleAvatar type={leg.vehicleType} size="sm" />,
      content: <BoardStep option={option} leg={leg} />,
    });
    steps.push({
      id: `alight-${i}`,
      node: <View className="size-4 rounded-full border-[3px] border-info bg-background" />,
      content: (
        <StepText
          title={`Get off at ${leg.stops[leg.stops.length - 1].name}`}
          subtitle={`${leg.stops.length - 1} ${leg.stops.length === 2 ? 'stop' : 'stops'} · ${leg.minutes} min ride`}
        />
      ),
    });
  });

  steps.push({
    id: 'destination',
    node: <TripEndpointMarker kind="destination" />,
    content: <StepText title={toName} subtitle={`Arrive around ${formatClockTime(option.totalMin)}`} />,
  });

  const lineAfter = (i: number): Line => (i >= steps.length - 1 ? 'none' : steps[i].id.startsWith('board') ? 'ride' : 'walk');

  return (
    <View>
      {steps.map((step, i) => (
        <StepRow key={step.id} {...step} above={i === 0 ? 'none' : lineAfter(i - 1)} below={lineAfter(i)} />
      ))}
    </View>
  );
}

function StepRow({ node, above, below, content }: Step) {
  return (
    <View className="flex-row gap-3">
      <View className="w-9 items-center">
        <Connector line={above} className="h-2" />
        <View className="size-9 items-center justify-center">{node}</View>
        <Connector line={below} className="min-h-3 flex-1" />
      </View>
      <View className="flex-1 pb-5 pt-2.5">{content}</View>
    </View>
  );
}

function Connector({ line, className }: { line: Line; className?: string }) {
  if (line === 'ride') return <View className={cn('w-1 rounded-full bg-info', className)} />;
  if (line === 'walk') {
    return (
      <View className={cn('w-1 overflow-hidden', className)}>
        <View className="absolute inset-x-0 top-0 items-center gap-1 py-0.5">
          {Array.from({ length: 40 }, (_, i) => (
            <View key={i} className="size-1 rounded-full bg-muted-foreground/50" />
          ))}
        </View>
      </View>
    );
  }
  return <View className={className} />;
}

function StepText({ title, subtitle, muted }: { title: string; subtitle?: string; muted?: boolean }) {
  return (
    <View className="gap-0.5">
      <Text className={cn('text-base', muted ? 'font-medium' : 'font-semibold')}>{title}</Text>
      {!!subtitle && (
        <Text variant="muted" className="text-xs">
          {subtitle}
        </Text>
      )}
    </View>
  );
}

function BoardStep({ option, leg }: { option: TripOption; leg: RideLeg }) {
  const [showStops, setShowStops] = useState(false);
  const between = leg.stops.slice(1, -1);
  const name = rideName(leg.vehicleType, leg.routeCode);

  return (
    <View className="gap-2">
      <StepText title={`Ride ${name}`} subtitle={`Board at ${leg.stops[0].name} · towards ${leg.towards}`} />
      <View className="gap-2 rounded-xl bg-muted p-3">
        <View className="flex-row items-center gap-2">
          <Icon as={ClockIcon} size={16} className="text-muted-foreground" />
          <Text className="flex-1 text-sm">
            {leg.nextVehicleId ? (
              <>
                Next one in <Text className="text-sm font-semibold">{minutesUntilDeparture(option, leg)} min</Text>
              </>
            ) : (
              `No live vehicle yet · about ${leg.waitMin} min wait`
            )}
          </Text>
          {leg.nextOccupancy && <OccupancyBadge status={leg.nextOccupancy} />}
        </View>
        <Text variant="muted" className="text-xs">
          Fare ₱{leg.fare} (estimate) · pay the driver or conductor
        </Text>
      </View>
      {between.length > 0 && (
        <Pressable
          onPress={() => setShowStops((v) => !v)}
          accessibilityRole="button"
          aria-expanded={showStops}
          className="flex-row items-center gap-1 self-start py-1">
          <Text className="text-sm font-semibold text-primary-strong">
            {showStops ? 'Hide' : 'Show'} {between.length} {between.length === 1 ? 'stop' : 'stops'} along the way
          </Text>
          <Icon as={showStops ? ChevronUpIcon : ChevronDownIcon} size={16} className="text-primary-strong" />
        </Pressable>
      )}
      {showStops && (
        <View className="gap-1.5 pl-1">
          {between.map((s) => (
            <View key={s.id} className="flex-row items-center gap-2">
              <View className="size-2 rounded-full border border-info bg-background" />
              <Text variant="muted">{s.name}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
