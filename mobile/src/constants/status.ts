import type { RegistrationStatus } from '@/types/driver';
import type { OccupancyStatus } from '@/types/transit';

/** One status vocabulary for the whole app (see the movesync-design skill). */
export type StatusTone = 'success' | 'warning' | 'destructive' | 'info' | 'brand' | 'muted';

/** Class sets per tone. Bright colors are for fills/dots/rings; text uses the -strong shade. */
export const TONE_CLASSES: Record<
  StatusTone,
  { tint: string; text: string; dot: string; border: string; solid: string }
> = {
  success: {
    tint: 'bg-success-tint',
    text: 'text-success-strong',
    dot: 'bg-success',
    border: 'border-success',
    solid: 'bg-success',
  },
  warning: {
    tint: 'bg-warning-tint',
    text: 'text-warning-strong',
    dot: 'bg-warning',
    border: 'border-warning',
    solid: 'bg-warning',
  },
  destructive: {
    tint: 'bg-destructive-tint',
    text: 'text-destructive-strong',
    dot: 'bg-destructive',
    border: 'border-destructive',
    solid: 'bg-destructive',
  },
  info: {
    tint: 'bg-info-tint',
    text: 'text-foreground',
    dot: 'bg-info',
    border: 'border-info',
    solid: 'bg-info',
  },
  brand: {
    tint: 'bg-accent',
    text: 'text-foreground',
    dot: 'bg-primary',
    border: 'border-primary',
    solid: 'bg-primary',
  },
  muted: {
    tint: 'bg-muted',
    text: 'text-muted-foreground',
    dot: 'bg-muted-foreground',
    border: 'border-border',
    solid: 'bg-muted-foreground',
  },
};

export const OCCUPANCY_STATUS: Record<
  OccupancyStatus,
  { label: string; tone: StatusTone; description: string; legend: string }
> = {
  available: {
    label: 'Available',
    tone: 'success',
    description: 'Seats are open for passengers.',
    legend: '0–2',
  },
  nearly_full: {
    label: 'Nearly Full',
    tone: 'warning',
    description: 'Few seats remaining.',
    legend: '3–4',
  },
  full: { label: 'Full', tone: 'destructive', description: 'No available seats.', legend: '5' },
};

export const OCCUPANCY_ORDER: OccupancyStatus[] = ['available', 'nearly_full', 'full'];

export const REGISTRATION_STATUS: Record<RegistrationStatus, { label: string; tone: StatusTone }> = {
  pending_review: { label: 'Pending Verification', tone: 'warning' },
  under_review: { label: 'Under Review', tone: 'warning' },
  correction_requested: { label: 'Corrections Needed', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'destructive' },
};
