import type { StatusTone } from "@/components/shared/status-badge";

import type { ApplicationStatus, DocumentType, VehicleType } from "../schemas/application-schemas";

export const APPLICATION_STATUS_META: Record<ApplicationStatus, { label: string; tone: StatusTone }> = {
  pending_review: { label: "Pending Review", tone: "warning" },
  under_review: { label: "Under Review", tone: "info" },
  correction_requested: { label: "Corrections Requested", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "destructive" },
};

export const DOCUMENT_STATUS_META = {
  pending_verification: { label: "Pending Verification", tone: "muted" },
  verified: { label: "Verified", tone: "success" },
  invalid: { label: "Invalid", tone: "destructive" },
  correction_required: { label: "Correction Required", tone: "warning" },
} as const satisfies Record<string, { label: string; tone: StatusTone }>;

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  jeepney: "Jeepney",
  modern_jeepney: "Modern Jeepney",
  bus: "Bus",
  uv_express: "UV Express",
};

export const LICENSE_TYPE_LABELS = {
  professional: "Professional",
  non_professional: "Non-professional",
} as const;

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  profile_photo: "Profile photo",
  drivers_license_front: "Driver's license (front)",
  drivers_license_back: "Driver's license (back)",
  nbi_clearance: "NBI clearance",
  or_cr: "OR/CR",
  ltfrb_franchise: "LTFRB franchise",
  insurance: "Insurance",
  vehicle_photo: "Vehicle photo",
  vehicle_model: "3D model of the vehicle",
};

export const CORRECTABLE_FIELDS = {
  fullName: "Full name",
  phone: "Phone number",
  birthDate: "Date of birth",
  address: "Address",
  licenseNumber: "License number",
  licenseType: "License classification",
  licenseExpiry: "License expiration date",
  vehicleType: "Vehicle type",
  plateNumber: "Plate number",
  vehicleMake: "Vehicle make",
  vehicleModel: "Vehicle model",
  vehicleYear: "Vehicle year",
  vehicleColor: "Vehicle color",
  passengerCapacity: "Passenger capacity",
} as const;

export const REVIEWABLE_STATUSES: readonly ApplicationStatus[] = ["pending_review", "under_review"];
export const REJECTABLE_STATUSES: readonly ApplicationStatus[] = [...REVIEWABLE_STATUSES, "correction_requested"];
