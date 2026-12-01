import {
  BadgeCheckIcon,
  BoxIcon,
  CarFrontIcon,
  FileBadgeIcon,
  IdCardIcon,
  ShieldCheckIcon,
  UserRoundIcon,
  type LucideIcon,
} from 'lucide-react-native';

import type { ApplicationVehicleType, DriverDocumentType, LicenseType } from '@/types/driver';

export const VEHICLE_TYPE_LABELS: Record<ApplicationVehicleType, string> = {
  jeepney: 'Jeepney',
  modern_jeepney: 'Modern Jeepney',
  bus: 'Bus',
  uv_express: 'UV Express',
};

export const LICENSE_TYPE_LABELS: Record<LicenseType, string> = {
  professional: 'Professional',
  non_professional: 'Non-Professional',
};

const invert = <K extends string>(labels: Record<K, string>) =>
  Object.fromEntries(Object.entries(labels).map(([value, label]) => [label, value])) as Record<string, K>;

export const VEHICLE_TYPE_BY_LABEL = invert(VEHICLE_TYPE_LABELS);
export const LICENSE_TYPE_BY_LABEL = invert(LICENSE_TYPE_LABELS);

export type DocumentUpload = { type: DriverDocumentType; title: string; hint: string; icon: LucideIcon };

export const DRIVER_DOCUMENT_UPLOADS: DocumentUpload[] = [
  {
    type: 'drivers_license_front',
    title: "Driver's License (Front)",
    hint: 'A clear photo of the front of your valid license.',
    icon: IdCardIcon,
  },
  {
    type: 'drivers_license_back',
    title: "Driver's License (Back)",
    hint: 'A clear photo of the back of your license.',
    icon: IdCardIcon,
  },
  {
    type: 'nbi_clearance',
    title: 'NBI Clearance',
    hint: 'A photo of your valid NBI clearance.',
    icon: BadgeCheckIcon,
  },
];

export const VEHICLE_DOCUMENT_UPLOADS: DocumentUpload[] = [
  {
    type: 'vehicle_photo',
    title: 'Vehicle Photo',
    hint: 'A clear photo of your vehicle showing the plate number.',
    icon: CarFrontIcon,
  },
  {
    type: 'or_cr',
    title: 'OR/CR',
    hint: 'Official Receipt and Certificate of Registration.',
    icon: CarFrontIcon,
  },
  {
    type: 'ltfrb_franchise',
    title: 'LTFRB Franchise',
    hint: 'Your Certificate of Public Convenience or provisional authority.',
    icon: FileBadgeIcon,
  },
  {
    type: 'insurance',
    title: 'Insurance',
    hint: 'Your valid passenger or vehicle insurance policy.',
    icon: ShieldCheckIcon,
  },
];

export const VEHICLE_MODEL_UPLOAD: DocumentUpload = {
  type: 'vehicle_model',
  title: '3D Model of Your Unit (optional)',
  hint: 'A .ply mesh of your vehicle from a 3D scan app, up to 5 MB. Commuters see it on the map once approved.',
  icon: BoxIcon,
};

const PROFILE_PHOTO_UPLOAD: DocumentUpload = {
  type: 'profile_photo',
  title: 'Profile Photo',
  hint: 'A clear, recent photo of your face.',
  icon: UserRoundIcon,
};

export const DOCUMENT_UPLOADS_BY_TYPE = Object.fromEntries(
  [PROFILE_PHOTO_UPLOAD, ...DRIVER_DOCUMENT_UPLOADS, ...VEHICLE_DOCUMENT_UPLOADS, VEHICLE_MODEL_UPLOAD].map((upload) => [
    upload.type,
    upload,
  ])
) as Partial<Record<DriverDocumentType, DocumentUpload>>;

export const IN_REVIEW_STATUSES = ['pending_review', 'under_review'] as const;
