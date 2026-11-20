import { PencilIcon, PlusIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { SAVED_PLACE_KINDS } from '@/constants/saved-places';
import { cn } from '@/lib/utils';
import type { SavedPlace, SavedPlaceKind } from '@/types/transit';

type SavedPlaceRowProps = { saved: SavedPlace; onPress: () => void; last?: boolean };

export function SavedPlaceRow({ saved, onPress, last }: SavedPlaceRowProps) {
  const { icon } = SAVED_PLACE_KINDS[saved.kind];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${saved.label}, ${saved.place.name}, ${saved.place.area}`}
      accessibilityHint="Edit this place"
      className={cn(
        'min-h-16 flex-row items-center gap-3 px-4 py-3 active:bg-muted',
        !last && 'border-b border-border'
      )}>
      <View className="size-11 items-center justify-center rounded-xl bg-accent">
        <Icon as={icon} size={20} className="text-primary-strong" />
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold">{saved.label}</Text>
        <Text variant="muted" className="text-sm" numberOfLines={1}>
          {saved.place.name} · {saved.place.area}
        </Text>
      </View>
      <Icon as={PencilIcon} size={18} className="text-muted-foreground" />
    </Pressable>
  );
}

export function AddSavedPlaceRow({ kind, onPress, last }: { kind: SavedPlaceKind; onPress: () => void; last?: boolean }) {
  const { icon, label } = SAVED_PLACE_KINDS[kind];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Add ${label}`}
      className={cn(
        'min-h-16 flex-row items-center gap-3 px-4 py-3 active:bg-muted',
        !last && 'border-b border-border'
      )}>
      <View className="size-11 items-center justify-center rounded-xl border border-dashed border-border">
        <Icon as={icon} size={20} className="text-muted-foreground" />
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold">{label}</Text>
        <Text variant="muted" className="text-sm">
          Not set
        </Text>
      </View>
      <View className="flex-row items-center gap-1">
        <Icon as={PlusIcon} size={16} className="text-primary-strong" />
        <Text className="text-sm font-semibold text-primary-strong">Add</Text>
      </View>
    </Pressable>
  );
}
