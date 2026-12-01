export type FieldError = { path: string; message: string };

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly errors: FieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isForbidden() {
    return this.status === 403;
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

export function errorMessage(error: unknown, fallback = "Something went wrong, please try again") {
  if (error instanceof ApiError || error instanceof Error) return error.message || fallback;
  return fallback;
}

export function applyServerErrors<TField extends string>(
  error: unknown,
  setError: (field: TField, error: { type: string; message: string }) => void,
  fields: readonly TField[],
): boolean {
  if (!(error instanceof ApiError) || error.errors.length === 0) return false;
  let applied = false;
  for (const fieldError of error.errors) {
    const field = fieldError.path.split(".")[0] as TField;
    if (fields.includes(field)) {
      setError(field, { type: "server", message: fieldError.message });
      applied = true;
    }
  }
  return applied;
}
