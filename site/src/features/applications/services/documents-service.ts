import { apiBinary, apiRequest } from "@/lib/api/api-client";

import { applicationDetailSchema, documentUrlSchema, type DocumentDecisionValues } from "../schemas/application-schemas";

export const documentsService = {
  getViewUrl: (applicationId: string, documentId: string) =>
    apiRequest(documentUrlSchema, {
      method: "GET",
      url: `/driver-applications/${applicationId}/documents/${documentId}/url`,
    }),

  getFile: (applicationId: string, documentId: string) =>
    apiBinary({ method: "GET", url: `/driver-applications/${applicationId}/documents/${documentId}/file` }),

  updateStatus: (applicationId: string, documentId: string, { status, reason }: DocumentDecisionValues) =>
    apiRequest(applicationDetailSchema, {
      method: "PATCH",
      url: `/driver-applications/${applicationId}/documents/${documentId}`,
      data: status === "verified" ? { status } : { status, reason },
    }),
};
