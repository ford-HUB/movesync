"use client";

import { ArrowRight, Bus, MapPinned, Radio, TriangleAlert, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { cn } from "cn";

import { MapCanvas } from "@/components/map/map-canvas";
import { useMapColors } from "@/components/map/use-map-colors";
import { ErrorState } from "@/components/shared/error-state";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import { useOverview } from "@/features/analytics/hooks/use-analytics";
import type { Overview } from "@/features/analytics/schemas/analytics-schemas";
import { vehiclePoints } from "@/features/live-fleet/components/live-fleet-view";
import { useLiveFleet } from "@/features/live-fleet/hooks/use-live-fleet";
import { OCCUPANCY_LABELS } from "@/lib/transit/transit-labels";
import { OCCUPANCY_STATUSES } from "@/lib/transit/transit-schemas";

type StatCard = { key: keyof Pick<Overview, "totalDrivers" | "totalVehicles" | "activeRoutes" | "activeTrips">; label: string; icon: LucideIcon; tint: string; href: string };

const CARDS: StatCard[] = [
  { key: "totalDrivers", label: "Total Drivers", icon: UserRound, tint: "bg-success/12 text-success-strong", href: ROUTES.drivers },
  { key: "totalVehicles", label: "Total Vehicles", icon: Bus, tint: "bg-info/10 text-info-strong", href: ROUTES.vehicles },
  { key: "activeRoutes", label: "Routes", icon: MapPinned, tint: "bg-accent text-primary-strong", href: ROUTES.routes },
  { key: "activeTrips", label: "Active Trips", icon: Radio, tint: "bg-premium/10 text-premium", href: ROUTES.liveFleet },
];

const occupancyKey = { available: "available", nearly_full: "nearlyFull", full: "full" } as const;

export function FleetOverview() {
  const overview = useOverview();
  const { fleet } = useLiveFleet();
  const colors = useMapColors();
  const points = useMemo(() => vehiclePoints(fleet.data ?? [], colors), [fleet.data, colors]);

  if (overview.error && !overview.data) {
    return <ErrorState title="Couldn't load the overview" error={overview.error} onRetry={() => void overview.refetch()} className="bg-card" />;
  }
  const data = overview.data;

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CARDS.map((card) => (
          <Link key={card.key} href={card.href} className="rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Card className="h-full flex-row items-center gap-4 px-5 transition-shadow hover:shadow-md">
              <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", card.tint)}>
                <card.icon aria-hidden className="size-6" />
              </span>
              <div>
                {data ? <p className="text-3xl font-bold tabular-nums">{data[card.key]}</p> : <Skeleton className="mb-1 h-8 w-12" />}
                <p className="text-sm text-muted-foreground">{card.label}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,22rem)_1fr]">
        <Card className="gap-1 self-start p-5">
          <h2 className="mb-2 text-base font-semibold">Registration Requests</h2>
          {[
            { label: "Driver Registration", value: data?.pendingDriverRequests, href: `${ROUTES.applications}?status=pending_review` },
            { label: "Vehicle Registration", value: data?.pendingVehicleRequests, href: ROUTES.vehicleRequests },
            { label: "Waiting on driver corrections", value: data?.correctionRequests, href: `${ROUTES.applications}?status=correction_requested` },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 border-b py-3 last:border-0">
              <span className="text-sm">{row.label}</span>
              <span className="flex items-center gap-4">
                <span className="text-lg font-bold tabular-nums">{row.value ?? "—"}</span>
                <Link href={row.href} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-strong hover:underline">
                  Review <ArrowRight aria-hidden className="size-4" />
                </Link>
              </span>
            </div>
          ))}
          {data && data.driversWithoutSubscription > 0 ? (
            <Link
              href={ROUTES.subscriptions}
              className="mt-3 flex items-start gap-2 rounded-xl bg-warning/10 p-3 text-sm outline-none hover:bg-warning/15 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning-strong" />
              <span>
                <span className="font-semibold">{data.driversWithoutSubscription} approved driver{data.driversWithoutSubscription === 1 ? "" : "s"}</span> without a
                subscription can&apos;t start trips. Assign a plan →
              </span>
            </Link>
          ) : null}
        </Card>
        <Card className="gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Active Vehicles (Live)</h2>
            <Link href={ROUTES.liveFleet} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-strong hover:underline">
              Open Live Fleet <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
          <div className="grid gap-4 lg:grid-cols-[1fr_12rem]">
            <MapCanvas className="h-72" points={points} fitKey={`dashboard-${points.length > 0}`} />
            <ul className="grid content-start gap-2 text-sm">
              {OCCUPANCY_STATUSES.map((status) => (
                <li key={status} className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className={cn("size-2.5 rounded-full", status === "available" ? "bg-success" : status === "nearly_full" ? "bg-warning" : "bg-destructive")} />
                    {OCCUPANCY_LABELS[status].label}
                  </span>
                  <span className="font-semibold tabular-nums">{data ? data.liveOccupancy[occupancyKey[status]] : "—"}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}
