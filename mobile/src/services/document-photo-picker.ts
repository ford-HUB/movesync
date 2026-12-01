import * as ImagePicker from 'expo-image-picker';

import type { PhotoSource } from '@/services/avatar-photo-picker';
import type { DriverDocumentFile, DriverDocumentType } from '@/types/driver';
import { documentFileSchema } from '@/validators/driver-application-schema';

export type PickDocumentResult = { ok: true; file: DriverDocumentFile } | { ok: false; error: string } | null;

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.7,
  preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

export async function pickDocumentPhoto(source: PhotoSource, type: DriverDocumentType): Promise<PickDocumentResult> {
  if (source === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return { ok: false, error: 'Allow camera access in your phone settings to take a photo.' };
  }

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
      : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
  if (result.canceled) return null;

  const asset = result.assets[0];
  if (!asset) return null;

  const mimeType = asset.mimeType ?? 'image/jpeg';
  const extension = mimeType.split('/')[1] === 'jpeg' ? 'jpg' : mimeType.split('/')[1];
  const parsed = documentFileSchema.safeParse({
    uri: asset.uri,
    mimeType,
    fileName: asset.fileName ?? `${type.replace(/_/g, '-')}.${extension}`,
    fileSize: asset.fileSize,
    webFile: asset.file,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Choose another photo.' };
  return { ok: true, file: parsed.data };
}
