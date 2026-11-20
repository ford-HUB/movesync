import { CheckIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { TONE_CLASSES, type StatusTone } from '@/constants/status';
import { cn } from '@/lib/utils';

/** Solid status circle with a white ✓ (uploaded, approved, selected occupancy). */
export function CheckBadge({ tone = 'success', size = 24 }: { tone?: StatusTone; size?: number }) {
  return (
    <View
      className={cn('items-center justify-center rounded-full', TONE_CLASSES[tone].solid)}
      style={{ width: size, height: size }}>
      <Icon as={CheckIcon} size={Math.round(size * 0.6)} strokeWidth={3} className="text-white" />
    </View>
  );
}
