import { apiDownload, apiRequest } from '@/services/api-client';
import { vehicleModelStateSchema } from '@/validators/vehicle-model-schema';

export type ModelUploadFile = { uri: string; fileName: string; sizeBytes?: number; webFile?: Blob };

export function buildModelFormData(file: ModelUploadFile) {
  const form = new FormData();
  if (file.webFile) {
    form.append('model', file.webFile, file.fileName);
  } else {
    form.append('model', { uri: file.uri, name: file.fileName, type: 'application/octet-stream' } as unknown as Blob);
  }
  return form;
}

export const vehicleModelService = {
  download: (token: string, modelId: string) => apiDownload(`/vehicle-models/${modelId}/file`, token),

  mine: async (token: string) => vehicleModelStateSchema.parse(await apiRequest('/drivers/me/vehicle/model', { token })),

  upload: async (token: string, file: ModelUploadFile) =>
    vehicleModelStateSchema.parse(
      await apiRequest('/drivers/me/vehicle/model', { method: 'POST', body: buildModelFormData(file), token })
    ),
};
