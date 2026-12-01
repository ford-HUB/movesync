import { apiRequest } from '@/services/api-client';
import type { RegisterCommuterInput, RegisterDriverInput, SignInMethod, UserRole } from '@/types/user';
import { registeredUserSchema, ssoSignInResultSchema } from '@/validators/user-schema';

export type SignInResult = { userId: string; role: UserRole | null; method: SignInMethod; preferredRole?: UserRole };

export const authService = {
  registerCommuter: async (input: RegisterCommuterInput, token: string) =>
    registeredUserSchema.parse(await apiRequest('/users/commuters', { method: 'POST', body: input, token })),

  verifySsoSignIn: async (token: string) =>
    ssoSignInResultSchema.parse(await apiRequest('/users/sso-sign-in', { method: 'POST', token })),

  registerDriver: async (input: RegisterDriverInput, token: string) =>
    registeredUserSchema.parse(await apiRequest('/users/drivers', { method: 'POST', body: input, token })),

  getMe: async (token: string) => registeredUserSchema.parse(await apiRequest('/users/me', { token })),

};
