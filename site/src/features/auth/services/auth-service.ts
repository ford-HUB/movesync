import { apiRequest } from "@/lib/api/api-client";

import { adminProfileSchema } from "../schemas/auth-schemas";

export const authService = {
  getAdminProfile: () => apiRequest(adminProfileSchema, { method: "GET", url: "/admins/me" }),
};
