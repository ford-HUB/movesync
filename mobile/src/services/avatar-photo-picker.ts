import * as ImagePicker from 'expo-image-picker';

import type { AvatarUploadFile } from '@/types/user';
import { avatarFileSchema } from '@/validators/avatar-schema';

export type PhotoSource = 'camera' | 'library';

export type PickAvatarResult = { ok: true; file: AvatarUploadFile } | { ok: false; error: string } | null;

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.8,
};

export async function pickAvatarPhoto(source: PhotoSource): Promise<PickAvatarResult> {
  if (source === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return { ok: false, error: 'Allow camera access in your phone settings to take a photo.' };
  }

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({ ...PICKER_OPTIONS, cameraType: ImagePicker.CameraType.front })
      : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
  if (result.canceled) return null;

  const asset = result.assets[0];
  if (!asset) return null;

  const parsed = avatarFileSchema.safeParse({
    uri: asset.uri,
    mimeType: asset.mimeType ?? 'image/jpeg',
    fileName: asset.fileName ?? `avatar-${Date.now()}.jpg`,
    fileSize: asset.fileSize,
    webFile: asset.file,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "That photo can't be used." };
  return { ok: true, file: parsed.data };
}

export function buildAvatarFormData(file: AvatarUploadFile) {
  const form = new FormData();
  if (file.webFile) {
    form.append('avatar', file.webFile, file.fileName);
  } else {
    // React Native's FormData takes a { uri, name, type } descriptor instead of a Blob.
    form.append('avatar', { uri: file.uri, name: file.fileName, type: file.mimeType } as unknown as Blob);
  }
  return form;
}
