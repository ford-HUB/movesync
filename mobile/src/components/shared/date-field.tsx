import { CalendarIcon } from 'lucide-react-native';

import { FormInput } from '@/components/shared/form-input';

/** MM/DD/YYYY as the user types digits. */
export function formatDateInput(text: string) {
  const d = text.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

type DateFieldProps = {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  label?: string;
};

export function DateField({ placeholder = 'Date of Birth', value, onChange, error, label }: DateFieldProps) {
  return (
    <FormInput
      label={label}
      icon={CalendarIcon}
      placeholder={placeholder}
      accessibilityHint="Format MM/DD/YYYY"
      value={value}
      onChangeText={(t) => onChange(formatDateInput(t))}
      keyboardType="number-pad"
      maxLength={10}
      error={error}
    />
  );
}
