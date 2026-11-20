import { View } from 'react-native';

import { Text } from '@/components/ui/text';

export function PathLegendItem({ kind, label }: { kind: 'solid' | 'dashed' | 'dotted' | 'stop'; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      {kind === 'solid' && <View className="h-1 w-6 rounded-full bg-info" />}
      {kind === 'dashed' && (
        <View className="w-6 flex-row justify-between">
          {[0, 1, 2].map((i) => (
            <View key={i} className="h-1 w-1.5 rounded-full bg-info" />
          ))}
        </View>
      )}
      {kind === 'dotted' && (
        <View className="w-6 flex-row justify-between">
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className="size-1 rounded-full bg-foreground" />
          ))}
        </View>
      )}
      {kind === 'stop' && <View className="size-3 rounded-full border-2 border-info bg-background" />}
      <Text variant="muted" className="text-xs">
        {label}
      </Text>
    </View>
  );
}
