import { useState } from 'react';
import type { z } from 'zod';

type FieldErrors<T> = Partial<Record<keyof T, string>>;

/**
 * Minimal form state + Zod validation (mobile spec has no React Hook Form).
 * Errors show per field after a submit attempt and clear as the field is edited.
 */
export function useZodForm<S extends z.ZodType<Record<string, unknown>, Record<string, unknown>>>(
  schema: S,
  initialValues: z.input<S>
) {
  type Values = z.input<S>;
  const [values, setValues] = useState<Values>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<Values>>({});

  const setValue = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const handleSubmit = (onValid: (data: z.output<S>) => void) => () => {
    const result = schema.safeParse(values);
    if (!result.success) {
      const next: FieldErrors<Values> = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof Values | undefined;
        if (key !== undefined && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    onValid(result.data);
  };

  return { values, errors, setValue, setErrors, handleSubmit };
}
