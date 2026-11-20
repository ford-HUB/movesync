import { useState } from 'react';
import { View } from 'react-native';

import { FieldLabel } from '@/components/shared/form-input';
import { BareInput } from '@/components/shared/bare-input';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** "912 345 6789" as the user types. */
export function formatPhPhone(text: string) {
  const d = text.replace(/\D/g, '').replace(/^0/, '').replace(/^63/, '').slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)} ${d.slice(3)}`;
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

type PhoneInputProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  label?: string;
};

/** 🇵🇭 +63 prefix segment, then the local number. */
export function PhoneInput({ value, onChange, error, placeholder = '912 345 6789', label }: PhoneInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View className="gap-1.5">
      {!!label && <FieldLabel>{label}</FieldLabel>}
      <View
        className={cn(
          'h-12 flex-row items-center rounded-xl border bg-background',
          error ? 'border-destructive' : focused ? 'border-primary' : 'border-input'
        )}>
        <View className="h-full flex-row items-center gap-2 border-r border-input px-4">
          <Text className="text-lg" accessibilityLabel="Philippines">
            🇵🇭
          </Text>
          <Text className="text-base font-medium">+63</Text>
        </View>
        <BareInput
          value={value}
          onChangeText={(t) => onChange(formatPhPhone(t))}
          placeholder={placeholder}
          accessibilityLabel="Mobile number"
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          maxLength={12}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="px-4"
        />
      </View>
      {!!error && <Text className="px-1 text-xs text-destructive-strong">{error}</Text>}
    </View>
  );
}
