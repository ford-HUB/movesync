import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { appStorage } from '@/lib/storage';
import type { SignInMethod, UserRole } from '@/types/user';

export type AppSession = { userId: string; role: UserRole; method?: SignInMethod };

type AuthState = {
  hasCompletedOnboarding: boolean;
  preferredRole: UserRole | null;
  session: AppSession | null;
  completeOnboarding: (role: UserRole) => void;
  resetOnboarding: () => void;
  setPreferredRole: (role: UserRole) => void;
  signIn: (session: AppSession) => void;
  signOut: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      hasCompletedOnboarding: false,
      preferredRole: null,
      session: null,
      completeOnboarding: (role) => set({ hasCompletedOnboarding: true, preferredRole: role }),
      resetOnboarding: () => set({ hasCompletedOnboarding: false, preferredRole: null }),
      setPreferredRole: (role) => set({ preferredRole: role }),
      signIn: (session) => set({ session }),
      signOut: () => set({ session: null }),
    }),
    {
      name: STORAGE_KEYS.authStore,
      version: 1,
      storage: createJSONStorage(() => appStorage),
      partialize: ({ hasCompletedOnboarding, preferredRole, session }) => ({
        hasCompletedOnboarding,
        preferredRole,
        session,
      }),
    }
  )
);
