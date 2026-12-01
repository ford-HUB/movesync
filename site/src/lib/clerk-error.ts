type ClerkLikeError = {
  code?: string;
  message?: string;
  longMessage?: string;
  errors?: { code?: string; message?: string; longMessage?: string }[];
};

const FRIENDLY_MESSAGES: Record<string, string> = {
  form_identifier_not_found: "Incorrect email or password.",
  form_password_incorrect: "Incorrect email or password.",
  form_password_or_identifier_incorrect: "Incorrect email or password.",
  strategy_for_user_invalid: "Incorrect email or password.",
  form_code_incorrect: "That code is incorrect. Check the email and try again.",
  verification_expired: "That code has expired. Request a new one.",
  verification_failed: "That code could not be verified. Request a new one.",
  too_many_requests: "Too many attempts. Wait a moment and try again.",
  user_locked: "This account is temporarily locked after too many attempts. Try again later.",
  session_exists: "You're already signed in.",
};

export function clerkErrorMessage(error: unknown, fallback = "Something went wrong, please try again.") {
  if (!error || typeof error !== "object") return fallback;
  const failure = error as ClerkLikeError;
  const detail = failure.errors?.[0];
  const code = detail?.code ?? failure.code;
  if (code && FRIENDLY_MESSAGES[code]) return FRIENDLY_MESSAGES[code];
  return detail?.longMessage ?? detail?.message ?? failure.longMessage ?? failure.message ?? fallback;
}

export function throwIfClerkError(error: unknown) {
  if (error) throw new Error(clerkErrorMessage(error));
}
