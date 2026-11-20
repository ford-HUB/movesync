import { MOCK_COMMUTER, MOCK_DRIVER, MOCK_GOOGLE_EMAILS } from '@/mocks/users';
import { mockResponse } from '@/services/mock-latency';
import type {
  AvatarUploadFile,
  ProfileAvatar,
  ProfileUpdate,
  SignInMethod,
  UserProfile,
  UserRole,
} from '@/types/user';

// In-memory so edits survive refetches until the app reloads.
const mockProfiles: Record<UserRole, UserProfile> = {
  commuter: { ...MOCK_COMMUTER },
  driver: { ...MOCK_DRIVER },
};

function updateMockProfile(role: UserRole, patch: Partial<UserProfile>, ms?: number) {
  mockProfiles[role] = { ...mockProfiles[role], ...patch };
  return mockResponse(mockProfiles[role], ms);
}

export const userService = {
  // Server: GET /api/v1/users/me. The server reads the sign-in method from Clerk; the mock
  // takes it from the local session instead.
  getProfile: (role: UserRole, method: SignInMethod) =>
    mockResponse<UserProfile>({
      ...mockProfiles[role],
      signInMethod: method,
      email: method === 'google' ? MOCK_GOOGLE_EMAILS[role] : mockProfiles[role].email,
    }),

  // Server: PATCH /api/v1/users/me. A Google account's email is owned by Google, so the
  // server ignores email changes for it.
  updateProfile: (role: UserRole, update: ProfileUpdate) => updateMockProfile(role, update, 700),

  // Server: POST /api/v1/users/me/avatar, multipart body from buildAvatarFormData(file).
  uploadAvatarPhoto: (role: UserRole, file: AvatarUploadFile) =>
    updateMockProfile(role, { avatar: { kind: 'photo', url: file.uri } satisfies ProfileAvatar }, 900),

  // Server: PATCH /api/v1/users/me/avatar with { presetId }.
  setAvatarPreset: (role: UserRole, presetId: string) => updateMockProfile(role, { avatar: { kind: 'preset', presetId } }),

  // Server: DELETE /api/v1/users/me/avatar.
  removeAvatar: (role: UserRole) => updateMockProfile(role, { avatar: null }),
};
