import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  error?: string;
};

/** 6 separate square boxes with large digits, backed by one hidden input (SMS autofill). */
export function OtpInput({ value, onChange, length = 6, error }: OtpInputProps) {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <View className="gap-2">
      <Pressable
        onPress={() => ref.current?.focus()}
        accessibilityLabel={`${length}-digit code, ${value.length} entered`}
        className="flex-row justify-center gap-2">
        {Array.from({ length }, (_, i) => (
          <View
            key={i}
            className={cn(
              'h-14 w-12 items-center justify-center rounded-xl border bg-background',
              focused && i === activeIndex
                ? 'border-2 border-primary'
                : error
                  ? 'border-destructive'
                  : 'border-input'
            )}>
            <Text className="text-2xl font-semibold">{value[i] ?? ''}</Text>
          </View>
        ))}
      </Pressable>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        autoFocus
        caretHidden
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
      />
      {!!error && <Text className="text-center text-xs text-destructive-strong">{error}</Text>}
    </View>
  );
}
