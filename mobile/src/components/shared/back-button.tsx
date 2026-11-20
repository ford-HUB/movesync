import { router, type Href } from 'expo-router';
import { ArrowLeftIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { ROUTES } from '@/constants/routes';

/** ← back arrow (44px target). Falls back to `fallbackHref` when there's no history. */
export function BackButton({ fallbackHref = ROUTES.entry, onPress }: { fallbackHref?: Href; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress ?? (() => (router.canGoBack() ? router.back() : router.replace(fallbackHref)))}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={8}
      className="size-11 items-center justify-center rounded-full active:bg-muted">
      <Icon as={ArrowLeftIcon} size={24} />
    </Pressable>
  );
}
