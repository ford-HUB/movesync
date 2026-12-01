import type { ReactElement, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type RefreshControlProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';

type ScreenProps = {
  /** Rendered above the content; a header handles the top safe area itself. */
  header?: ReactNode;
  /** Primary action(s), pinned to the bottom above the safe area. */
  footer?: ReactNode;
  children: ReactNode;
  scroll?: boolean;
  className?: string;
  contentClassName?: string;
  /** Pad for the status bar when there's no header. */
  topInset?: boolean;
  /** Pad for the home indicator when there's no footer (off inside tab screens). */
  bottomInset?: boolean;
  /** Decorative layer behind everything (e.g. the auth wave). */
  background?: ReactNode;
  refreshControl?: ReactElement<RefreshControlProps>;
};

/** Standard screen: optional header, scrollable content (max-w-md), pinned footer. */
export function Screen({
  header,
  footer,
  children,
  scroll = true,
  className,
  contentClassName,
  topInset = !header,
  bottomInset = true,
  background,
  refreshControl,
}: ScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View className={cn('flex-1 bg-background', className)}>
      {background}
      <KeyboardAvoidingView
        style={{ flex: 1, paddingTop: topInset ? insets.top : 0 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {header}
        {scroll ? (
          <ScrollView
            className="flex-1"
            contentContainerClassName={cn('w-full max-w-md grow self-center px-6 pb-6', contentClassName)}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={refreshControl}>
            {children}
          </ScrollView>
        ) : (
          <View className={cn('w-full max-w-md flex-1 self-center px-6', contentClassName)}>{children}</View>
        )}
        {footer ? (
          <View
            className="w-full max-w-md gap-3 self-center px-6 pt-3"
            style={{ paddingBottom: insets.bottom + 16 }}>
            {footer}
          </View>
        ) : (
          bottomInset && <View style={{ height: insets.bottom }} />
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
