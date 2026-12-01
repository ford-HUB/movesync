import { z } from 'zod';

import { apiRequest } from '@/services/api-client';
import type { DriverDocumentFiles } from '@/types/driver';
import { myDriverApplicationSchema } from '@/validators/driver-application-schema';

const documentUrlSchema = z.object({ url: z.string(), expiresAt: z.string() });

export type ApplicationFields = Record<string, string | number | undefined>;

export function buildApplicationFormData(fields: ApplicationFields, documents: DriverDocumentFiles) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== '') form.append(key, String(value));
  }
  for (const [type, file] of Object.entries(documents)) {
    if (!file) continue;
    if (file.webFile) {
      form.append(type, file.webFile, file.fileName);
    } else {
      form.append(type, { uri: file.uri, name: file.fileName, type: file.mimeType } as unknown as Blob);
    }
  }
  return form;
}

const parse = (data: unknown) => myDriverApplicationSchema.parse(data).application;

export const driverApplicationService = {
  getMine: async (token: string) => parse(await apiRequest('/drivers/me/application', { token })),
  getDocumentUrl: async (token: string, type: string) =>
    documentUrlSchema.parse(await apiRequest(`/drivers/me/application/documents/${type}/url`, { token })),

  submit: async (form: FormData, token: string) =>
    parse(await apiRequest('/drivers/me/application', { method: 'POST', body: form, token })),

  resubmit: async (form: FormData, token: string) =>
    parse(await apiRequest('/drivers/me/application', { method: 'PUT', body: form, token })),
};
