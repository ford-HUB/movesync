import { XIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  /** Put the × at the left (board: Set as My Ride) instead of the right. */
  closeSide?: 'left' | 'right';
  children: ReactNode;
  footer?: ReactNode;
};

/** Bottom sheet: rounded top, × close, title, content, CTA. */
export function BottomSheet({ open, onClose, title, closeSide = 'right', children, footer }: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const close = (
    <Pressable
      onPress={onClose}
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={8}
      className="size-10 items-center justify-center rounded-full active:bg-muted">
      <Icon as={XIcon} size={22} />
    </Pressable>
  );

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Pressable className="absolute inset-0 bg-black/40" onPress={onClose} accessibilityLabel="Dismiss" />
        <View
          className="max-h-[90%] w-full max-w-md self-center rounded-t-3xl bg-background pt-3"
          style={{ paddingBottom: insets.bottom + 16 }}>
          <View className="mb-2 h-1 w-10 self-center rounded-full bg-border" />
          <View className="flex-row items-center gap-2 px-4">
            {closeSide === 'left' && close}
            <Text role="heading" className="flex-1 px-2 text-xl font-bold" numberOfLines={1}>
              {title ?? ''}
            </Text>
            {closeSide === 'right' && close}
          </View>
          <ScrollView contentContainerClassName="px-6 pb-2 pt-2" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          {footer && <View className="gap-3 px-6 pt-3">{footer}</View>}
        </View>
      </View>
    </Modal>
  );
}
