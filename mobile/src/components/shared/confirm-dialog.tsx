import type { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

type ConfirmDialogProps = {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Logo or icon above the title. */
  icon?: ReactNode;
  destructive?: boolean;
};

/** Centered card over a dimmed backdrop with Cancel (outline) + action side by side. */
export function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  icon,
  destructive,
}: ConfirmDialogProps) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View className="flex-1 items-center justify-center px-8">
        <Pressable className="absolute inset-0 bg-black/50" onPress={onCancel} accessibilityLabel="Dismiss" />
        <View role="alertdialog" className="w-full max-w-sm items-center gap-3 rounded-3xl bg-background p-6">
          {icon}
          <Text className="text-xl font-bold">{title}</Text>
          <Text variant="muted" className="text-center text-base leading-6">
            {message}
          </Text>
          <View className="mt-2 w-full flex-row gap-3">
            <Button variant="outline" className="flex-1" onPress={onCancel}>
              <Text>{cancelLabel}</Text>
            </Button>
            <Button variant={destructive ? 'destructive' : 'default'} className="flex-1" onPress={onConfirm}>
              <Text>{confirmLabel}</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
