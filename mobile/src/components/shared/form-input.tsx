import { EyeIcon, EyeOffIcon, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, View, type TextInputProps } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { BareInput } from '@/components/shared/bare-input';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export type FormInputProps = TextInputProps & {
  /** Leading lucide icon (muted). Without a label, the placeholder doubles as the label. */
  icon?: LucideIcon;
  label?: string;
  hint?: string;
  error?: string;
  /** Password field: adds the eye toggle at the right. */
  secureToggle?: boolean;
  trailing?: ReactNode;
};

/** Icon input: rounded-xl, 48px, 1px border, leading icon, inline error below. */
export function FormInput({
  icon,
  label,
  hint,
  error,
  secureToggle,
  trailing,
  onFocus,
  onBlur,
  ...props
}: FormInputProps) {
  const readOnly = props.editable === false;
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <View className="gap-1.5">
      {!!label && <FieldLabel>{label}</FieldLabel>}
      <View
        className={cn(
          'h-12 flex-row items-center gap-3 rounded-xl border px-4',
          readOnly ? 'bg-muted' : 'bg-background',
          error ? 'border-destructive' : focused ? 'border-primary' : 'border-input'
        )}>
        {icon && <Icon as={icon} size={20} className="text-muted-foreground" />}
        <BareInput
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label ?? props.placeholder}
          secureTextEntry={secureToggle ? hidden : props.secureTextEntry}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        {secureToggle && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={10}>
            <Icon as={hidden ? EyeIcon : EyeOffIcon} size={20} className="text-muted-foreground" />
          </Pressable>
        )}
        {trailing}
      </View>
      {error ? (
        <Text className="px-1 text-xs text-destructive-strong">{error}</Text>
      ) : (
        !!hint && <Text className="px-1 text-xs text-muted-foreground">{hint}</Text>
      )}
    </View>
  );
}

export function FieldLabel({ children }: { children: string }) {
  return <Text className="px-1 text-sm font-medium text-foreground">{children}</Text>;
}
