import { getClerkInstance } from '@clerk/expo';

import { env } from '@/config/env';

export async function getSessionToken(): Promise<string | null> {
  try {
    const clerk = getClerkInstance(env.clerkPublishableKey ? { publishableKey: env.clerkPublishableKey } : undefined);
    return (await clerk.session?.getToken()) ?? null;
  } catch {
    return null;
  }
}
