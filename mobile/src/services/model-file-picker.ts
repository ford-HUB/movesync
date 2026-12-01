import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';

import type { ModelUploadFile } from '@/services/vehicle-model-service';

export const MODEL_MAX_BYTES = 5 * 1024 * 1024;

const NATIVE_TYPES = ['application/octet-stream', 'application/ply', 'model/ply', 'model/x-ply'];

export type ModelPickResult = { ok: true; file: ModelUploadFile } | { ok: false; error: string } | { ok: false; error: null };

export async function pickModelFile(): Promise<ModelPickResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: Platform.OS === 'web' ? '.ply' : NATIVE_TYPES,
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return { ok: false, error: null };
  const asset = result.assets[0];
  if (!asset) return { ok: false, error: null };
  if (!asset.name.toLowerCase().endsWith('.ply')) {
    return { ok: false, error: 'Choose a .ply file exported from your 3D scan app.' };
  }
  if (asset.size !== undefined && asset.size > MODEL_MAX_BYTES) {
    return { ok: false, error: 'The 3D model must be 5 MB or smaller.' };
  }
  return {
    ok: true,
    file: { uri: asset.uri, fileName: asset.name, sizeBytes: asset.size, webFile: asset.file ?? undefined },
  };
}
