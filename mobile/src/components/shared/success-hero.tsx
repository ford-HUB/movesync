import { CheckIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';

const RAYS = [-60, -30, 0, 30, 60, 120, 150, 180, 210, 240];

/**
 * Green circle check with yellow burst rays (success screens). The burst is a code
 * stand-in until the success illustration is provided (see the movesync-design skill).
 */
export function SuccessHero({ size = 96 }: { size?: number }) {
  const box = size * 1.9;
  return (
    <View
      className="items-center justify-center"
      style={{ width: box, height: box }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {RAYS.map((deg) => (
        <View
          key={deg}
          className="absolute rounded-full bg-primary"
          style={{
            width: 6,
            height: size * 0.2,
            transform: [{ rotate: `${deg + 90}deg` }, { translateY: -size * 0.78 }],
          }}
        />
      ))}
      <View
        className="items-center justify-center rounded-full bg-success"
        style={{ width: size, height: size }}>
        <Icon as={CheckIcon} size={size * 0.55} strokeWidth={3} className="text-white" />
      </View>
    </View>
  );
}
