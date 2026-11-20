import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { appStorage } from '@/lib/storage';
import type { SignInMethod, UserRole } from '@/types/user';

/** Mock signed-in session. Replaced by Clerk's session when auth is wired up. */
// method is optional because sessions persisted before it was added don't have it.
export type MockSession = { userId: string; role: UserRole; method?: SignInMethod };

/** App-side auth UI state (not the Clerk session). Persisted on the device. */
type AuthState = {
  /** First-launch onboarding (welcome → slides → role pick) has been finished. */
  hasCompletedOnboarding: boolean;
  /** Role picked on "Let's get started!" / "Create an Account"; decides which app opens. */
  preferredRole: UserRole | null;
  session: MockSession | null;
  /** When this device submitted a driver registration (drives the mock review status). */
  driverRegistrationSubmittedAt: number | null;
  completeOnboarding: (role: UserRole) => void;
  resetOnboarding: () => void;
  setPreferredRole: (role: UserRole) => void;
  signIn: (session: MockSession) => void;
  signOut: () => void;
  markDriverRegistrationSubmitted: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      hasCompletedOnboarding: false,
      preferredRole: null,
      session: null,
      driverRegistrationSubmittedAt: null,
      completeOnboarding: (role) => set({ hasCompletedOnboarding: true, preferredRole: role }),
      resetOnboarding: () => set({ hasCompletedOnboarding: false, preferredRole: null }),
      setPreferredRole: (role) => set({ preferredRole: role }),
      signIn: (session) => set({ session }),
      signOut: () => set({ session: null }),
      markDriverRegistrationSubmitted: () => set({ driverRegistrationSubmittedAt: Date.now() }),
    }),
    {
      name: STORAGE_KEYS.authStore,
      version: 1,
      storage: createJSONStorage(() => appStorage),
      partialize: ({ hasCompletedOnboarding, preferredRole, session, driverRegistrationSubmittedAt }) => ({
        hasCompletedOnboarding,
        preferredRole,
        session,
        driverRegistrationSubmittedAt,
      }),
    }
  )
);
