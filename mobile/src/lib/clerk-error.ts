type ClerkFailure = {
  message: string;
  longMessage?: string;
  errors?: { longMessage?: string; message?: string }[];
};

export function clerkErrorMessage(error: unknown, fallback = 'Something went wrong, please try again') {
  if (!error || typeof error !== 'object') return fallback;
  const failure = error as Partial<ClerkFailure>;
  const detail = failure.errors?.[0];
  return detail?.longMessage ?? detail?.message ?? failure.longMessage ?? failure.message ?? fallback;
}

export function throwIfClerkError(error: ClerkFailure | null) {
  if (error) throw new Error(clerkErrorMessage(error));
}
