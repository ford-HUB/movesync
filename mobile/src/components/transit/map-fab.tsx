import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { Icon } from '@/components/ui/icon';

/** White circular map button (recenter / layers). */
export function MapFab({ icon, label, onPress }: { icon: LucideIcon; label: string; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="size-11 items-center justify-center rounded-full bg-background shadow-md shadow-black/15 active:bg-muted">
      <Icon as={icon} size={20} />
    </Pressable>
  );
}
