import type { StatusTone } from "@/components/shared/status-badge";

import type { Occupancy, TrackingStatus, TripStatus, VehicleType } from "./transit-schemas";

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  jeepney: "Jeepney",
  modern_jeepney: "Modern Jeepney",
  bus: "Bus",
  uv_express: "UV Express",
};

export const OCCUPANCY_LABELS: Record<Occupancy, { label: string; tone: StatusTone; color: string }> = {
  available: { label: "Available", tone: "success", color: "var(--success)" },
  nearly_full: { label: "Nearly Full", tone: "warning", color: "var(--warning)" },
  full: { label: "Full", tone: "destructive", color: "var(--destructive)" },
};

export const TRACKING_LABELS: Record<TrackingStatus, { label: string; tone: StatusTone }> = {
  live: { label: "Live", tone: "success" },
  delayed: { label: "Delayed", tone: "warning" },
  lost: { label: "Signal lost", tone: "destructive" },
};

export const TRIP_STATUS_LABELS: Record<TripStatus, { label: string; tone: StatusTone }> = {
  active: { label: "On trip", tone: "success" },
  completed: { label: "Completed", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "destructive" },
};
