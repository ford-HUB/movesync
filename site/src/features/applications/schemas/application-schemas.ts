import { z } from "zod";

export const APPLICATION_STATUSES = ["pending_review", "under_review", "correction_requested", "approved", "rejected"] as const;
export const VEHICLE_TYPES = ["jeepney", "modern_jeepney", "bus", "uv_express"] as const;
export const LICENSE_TYPES = ["professional", "non_professional"] as const;
export const DOCUMENT_TYPES = [
  "profile_photo",
  "drivers_license_front",
  "drivers_license_back",
  "nbi_clearance",
  "or_cr",
  "ltfrb_franchise",
  "insurance",
  "vehicle_photo",
  "vehicle_model",
] as const;
export const DOCUMENT_STATUSES = ["pending_verification", "verified", "invalid", "correction_required"] as const;
export const DOCUMENT_DECISIONS = ["verified", "invalid", "correction_required"] as const;
export const CORRECTION_TARGET_TYPES = ["field", "document"] as const;
export const SORT_FIELDS = ["submittedAt", "driverName", "reference", "status"] as const;
export const EVENT_TYPES = [
  "submitted",
  "review_started",
  "document_verified",
  "document_invalidated",
  "document_correction_requested",
  "checklist_updated",
  "note_added",
  "corrections_requested",
  "resubmitted",
  "approved",
  "rejected",
] as const;

const applicationStatus = z.enum(APPLICATION_STATUSES);
const vehicleType = z.enum(VEHICLE_TYPES);
const documentType = z.enum(DOCUMENT_TYPES);
const group = z.enum(["driver", "vehicle"]);

export const applicationListItemSchema = z.object({
  id: z.string(),
  reference: z.string(),
  status: applicationStatus,
  driverName: z.string(),
  vehicleType,
  plateNumber: z.string(),
  submittedAt: z.string(),
});

export const paginatedApplicationsSchema = z.object({
  items: z.array(applicationListItemSchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

export const applicationStatsSchema = z.object({
  total: z.number(),
  pendingReview: z.number(),
  underReview: z.number(),
  correctionRequested: z.number(),
  approved: z.number(),
  rejected: z.number(),
});

export const applicationDocumentSchema = z.object({
  id: z.string(),
  type: documentType,
  label: z.string(),
  group,
  required: z.boolean(),
  fileName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  status: z.enum(DOCUMENT_STATUSES),
  statusReason: z.string().nullable(),
  reviewedByName: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  uploadedAt: z.string(),
});

export const applicationDetailSchema = z.object({
  id: z.string(),
  reference: z.string(),
  status: applicationStatus,
  submittedAt: z.string(),
  reviewStartedAt: z.string().nullable(),
  updatedAt: z.string(),
  driver: z.object({
    id: z.string(),
    fullName: z.string(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    birthDate: z.string().nullable(),
    address: z.string(),
  }),
  license: z.object({
    number: z.string(),
    type: z.enum(LICENSE_TYPES),
    expiry: z.string(),
    isExpired: z.boolean(),
  }),
  vehicle: z.object({
    type: vehicleType,
    plateNumber: z.string(),
    make: z.string(),
    model: z.string(),
    year: z.number().nullable(),
    color: z.string().nullable(),
    passengerCapacity: z.number(),
    preferredRoute: z.string().nullable(),
    experienceYears: z.number().nullable().optional(),
    remarks: z.string().nullable().optional(),
  }),
  documents: z.array(applicationDocumentSchema),
  missingDocuments: z.array(z.object({ type: documentType, label: z.string(), group })),
  checklist: z.array(
    z.object({
      key: z.string(),
      group,
      label: z.string(),
      source: z.enum(["auto", "manual"]),
      passed: z.boolean(),
    }),
  ),
  notes: z.array(z.object({ id: z.string(), body: z.string(), authorName: z.string(), createdAt: z.string() })),
  openCorrections: z.array(
    z.object({
      id: z.string(),
      targetType: z.enum(CORRECTION_TARGET_TYPES),
      target: z.string(),
      targetLabel: z.string(),
      reason: z.string(),
      requestedByName: z.string(),
      requestedAt: z.string(),
    }),
  ),
  decision: z
    .object({ decidedAt: z.string(), decidedByName: z.string().nullable(), reason: z.string().nullable() })
    .nullable(),
  readiness: z.object({ canApprove: z.boolean(), blockers: z.array(z.string()) }),
});

export const applicationEventSchema = z.object({
  id: z.string(),
  type: z.enum(EVENT_TYPES),
  message: z.string().nullable(),
  actorName: z.string().nullable(),
  actorRole: z.enum(["commuter", "driver", "admin"]).nullable(),
  createdAt: z.string(),
});

export const documentUrlSchema = z.object({ url: z.url(), expiresAt: z.string() });

export const documentDecisionSchema = z
  .object({
    status: z.enum(DOCUMENT_DECISIONS),
    reason: z.string().trim().max(500, "Keep the reason under 500 characters"),
  })
  .refine((values) => values.status === "verified" || values.reason.length >= 5, {
    path: ["reason"],
    message: "Give a reason of at least 5 characters",
  });

export const noteSchema = z.object({
  body: z.string().trim().min(1, "Write a note first").max(2000, "Keep notes under 2,000 characters"),
});

export const approveSchema = z.object({
  note: z.string().trim().max(500, "Keep the note under 500 characters"),
});

export const rejectSchema = z.object({
  reason: z.string().trim().min(10, "Give a reason of at least 10 characters").max(1000, "Keep the reason under 1,000 characters"),
});

export const correctionsSchema = z.object({
  items: z
    .array(
      z.object({
        target: z.string().min(1, "Select a field or document"),
        reason: z.string().trim().min(5, "Explain what needs to be corrected").max(500, "Keep it under 500 characters"),
      }),
    )
    .min(1, "Add at least one correction item")
    .max(20, "Add at most 20 items")
    .refine((items) => new Set(items.map((item) => item.target)).size === items.length, {
      message: "Each field or document can only be listed once",
    }),
});

export type ApplicationStatus = z.infer<typeof applicationStatus>;
export type VehicleType = z.infer<typeof vehicleType>;
export type DocumentType = z.infer<typeof documentType>;
export type ApplicationListItem = z.infer<typeof applicationListItemSchema>;
export type PaginatedApplications = z.infer<typeof paginatedApplicationsSchema>;
export type ApplicationStats = z.infer<typeof applicationStatsSchema>;
export type ApplicationDetail = z.infer<typeof applicationDetailSchema>;
export type ApplicationDocument = z.infer<typeof applicationDocumentSchema>;
export type ChecklistItem = ApplicationDetail["checklist"][number];
export type ApplicationEvent = z.infer<typeof applicationEventSchema>;
export type DocumentUrl = z.infer<typeof documentUrlSchema>;
export type DocumentDecisionValues = z.infer<typeof documentDecisionSchema>;
export type NoteValues = z.infer<typeof noteSchema>;
export type ApproveValues = z.infer<typeof approveSchema>;
export type RejectValues = z.infer<typeof rejectSchema>;
export type CorrectionsValues = z.infer<typeof correctionsSchema>;
export type SortField = (typeof SORT_FIELDS)[number];

export type ApplicationFilters = {
  search: string;
  status: ApplicationStatus | "all";
  vehicleType: VehicleType | "all";
  submittedFrom: string;
  submittedTo: string;
  sort: SortField;
  order: "asc" | "desc";
  page: number;
  pageSize: number;
};
