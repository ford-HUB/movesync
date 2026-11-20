// Mock auth. Real auth will be Clerk (email/password, Google OAuth, phone OTP) — see the
// architecture skill. These keep the same call shapes so screens don't change.
import { mockResponse } from '@/services/mock-latency';
import type { SignInMethod, UserRole } from '@/types/user';

export type SignInResult = { userId: string; role: UserRole; method: SignInMethod };

export const authService = {
  signInWithEmail: (input: { email: string; password: string; role: UserRole }) =>
    mockResponse<SignInResult>({ userId: `u-${input.role}-1`, role: input.role, method: 'email' }, 600),

  signInWithGoogle: (role: UserRole) =>
    mockResponse<SignInResult>({ userId: `u-${role}-1`, role, method: 'google' }, 600),

  sendOtp: (phone: string) => mockResponse({ phone, expiresInSec: 60 }, 500),

  verifyOtp: (input: { phone: string; code: string; role: UserRole }) =>
    input.code === '000000'
      ? Promise.reject(new Error('Invalid code. Please try again.'))
      : mockResponse<SignInResult>({ userId: `u-${input.role}-1`, role: input.role, method: 'phone' }, 600),

  registerCommuter: (input: { fullName: string; email: string }) =>
    mockResponse({ userId: 'u-commuter-new', ...input }, 700),

  registerDriver: (input: { fullName: string; plateNumber: string }) =>
    mockResponse({ userId: 'u-driver-new', ...input }, 900),

  requestPasswordReset: (email: string) => mockResponse({ email }, 600),
};
