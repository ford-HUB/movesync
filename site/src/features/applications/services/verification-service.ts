import { apiRequest } from "@/lib/api/api-client";

import { applicationDetailSchema } from "../schemas/application-schemas";

export const verificationService = {
  setChecklistItem: (applicationId: string, key: string, checked: boolean) =>
    apiRequest(applicationDetailSchema, {
      method: "PUT",
      url: `/driver-applications/${applicationId}/checklist/${encodeURIComponent(key)}`,
      data: { checked },
    }),

  addNote: (applicationId: string, body: string) =>
    apiRequest(applicationDetailSchema, {
      method: "POST",
      url: `/driver-applications/${applicationId}/notes`,
      data: { body },
    }),
};
