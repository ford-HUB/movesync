import { Platform, StyleSheet, TextInput } from 'react-native';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { cn } from '@/lib/utils';

export type BareInputProps = React.ComponentProps<typeof TextInput> & React.RefAttributes<TextInput>;

// Not ui/Input: its rounded-md/border/shadow defaults leave a dark outline on Android even with
// border-0 overrides, so the wrapper View owns the border and the reset is an inline style.
export function BareInput({ className, style, placeholderTextColor, ...props }: BareInputProps) {
  const colors = useThemeColors();
  return (
    <TextInput
      placeholderTextColor={placeholderTextColor ?? colors.mutedForeground}
      className={cn(
        'h-full flex-1 text-base leading-5 text-foreground',
        Platform.select({ web: 'outline-none' }),
        className
      )}
      style={[styles.reset, style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  reset: {
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: 'transparent',
    paddingVertical: 0,
    elevation: 0,
    shadowOpacity: 0,
  },
});
