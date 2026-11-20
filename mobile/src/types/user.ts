import type { z } from 'zod';

import type { avatarFileSchema } from '@/validators/avatar-schema';

/** The two mobile-app roles (admins use the web portal). */
export type UserRole = 'commuter' | 'driver';

export type SignInMethod = 'email' | 'google' | 'phone';

export type UserProfile = {
  id: string;
  fullName: string;
  email: string;
  /** Local format without the +63 prefix, e.g. "912 345 6789". */
  phone: string;
  role: UserRole;
  birthDate: string;
  avatar: ProfileAvatar | null;
  // From Clerk: 'google' means the email is the Google account's and is verified by Google.
  signInMethod: SignInMethod;
};

export type ProfileUpdate = Pick<UserProfile, 'fullName' | 'email' | 'phone' | 'birthDate'>;

export type ProfileAvatar = { kind: 'preset'; presetId: string } | { kind: 'photo'; url: string };

export type AvatarUploadFile = z.infer<typeof avatarFileSchema>;

export type AvatarChange =
  | { kind: 'photo'; file: AvatarUploadFile }
  | { kind: 'preset'; presetId: string }
  | { kind: 'remove' };
