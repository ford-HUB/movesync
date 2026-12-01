import { fromIsoDate, fromPhE164, toIsoDate, toPhE164 } from '@/lib/registration-format';
import { apiRequest } from '@/services/api-client';
import { buildAvatarFormData } from '@/services/avatar-photo-picker';
import type { AvatarUploadFile, ProfileAvatar, ProfileUpdate, SignInMethod, UserProfile } from '@/types/user';
import { registeredUserSchema } from '@/validators/user-schema';

type ServerUser = ReturnType<typeof registeredUserSchema.parse>;

function toAvatar(avatar: ServerUser['avatar']): ProfileAvatar | null {
  if (!avatar) return null;
  return avatar.kind === 'photo' ? { kind: 'photo', url: avatar.url } : { kind: 'preset', presetId: avatar.presetId };
}

function toProfile(user: ServerUser, method: SignInMethod): UserProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email ?? '',
    phone: fromPhE164(user.phone),
    role: user.role === 'driver' ? 'driver' : 'commuter',
    birthDate: fromIsoDate(user.birthDate),
    avatar: toAvatar(user.avatar),
    signInMethod: method,
    rideAlerts: user.rideAlerts ?? true,
  };
}

const parse = (data: unknown) => registeredUserSchema.parse(data);

export const userService = {
  getProfile: async (token: string, method: SignInMethod) => toProfile(parse(await apiRequest('/users/me', { token })), method),

  updateProfile: async (token: string, method: SignInMethod, update: ProfileUpdate) => {
    const body = {
      fullName: update.fullName.trim(),
      phone: update.phone ? toPhE164(update.phone) : undefined,
      birthDate: update.birthDate ? toIsoDate(update.birthDate) : undefined,
    };
    return toProfile(parse(await apiRequest('/users/me', { method: 'PATCH', body, token })), method);
  },

  setRideAlerts: async (token: string, method: SignInMethod, rideAlerts: boolean) =>
    toProfile(parse(await apiRequest('/users/me', { method: 'PATCH', body: { rideAlerts }, token })), method),

  uploadAvatarPhoto: async (token: string, file: AvatarUploadFile) =>
    parse(await apiRequest('/users/me/avatar', { method: 'POST', body: buildAvatarFormData(file), token })),

  setAvatarPreset: async (token: string, presetId: string) =>
    parse(await apiRequest('/users/me/avatar', { method: 'PATCH', body: { presetId }, token })),

  removeAvatar: async (token: string) => parse(await apiRequest('/users/me/avatar', { method: 'DELETE', token })),
};
