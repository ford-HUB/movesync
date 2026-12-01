"use client";

import { ArrowDownRight, ArrowUpRight, Bus, Clock, Route, Users, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "cn";

import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { todayInManila } from "@/lib/format";

import { useTripAnalytics } from "../hooks/use-analytics";
import type { Kpi, TripAnalytics } from "../schemas/analytics-schemas";
import { OccupancyDonut } from "./occupancy-donut";

const DAY_MS = 24 * 60 * 60 * 1000;
const numberFormat = new Intl.NumberFormat("en-PH");

const defaultRange = () => {
  const to = todayInManila();
  const from = new Date(new Date(`${to}T00:00:00+08:00`).getTime() - 29 * DAY_MS);
  return { from: todayInManila(from), to };
};

type Tile = { key: keyof Pick<TripAnalytics, "totalTrips" | "estimatedPassengers" | "totalDistanceKm" | "onTimeRate">; label: string; icon: LucideIcon; tint: string; format: (value: number) => string };

const TILES: Tile[] = [
  { key: "totalTrips", label: "Total Trips", icon: Bus, tint: "bg-info/10 text-info-strong", format: (v) => numberFormat.format(v) },
  { key: "estimatedPassengers", label: "Estimated Passengers", icon: Users, tint: "bg-success/12 text-success-strong", format: (v) => numberFormat.format(v) },
  { key: "totalDistanceKm", label: "Total Distance", icon: Route, tint: "bg-premium/10 text-premium", format: (v) => `${numberFormat.format(v)} km` },
  { key: "onTimeRate", label: "On-Time Trips", icon: Clock, tint: "bg-accent text-primary-strong", format: (v) => `${v}%` },
];

function Delta({ kpi }: { kpi: Kpi }) {
  if (kpi.changePercent === null) return <span className="text-xs text-muted-foreground">No earlier data</span>;
  const up = kpi.changePercent >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-semibold", up ? "text-success-strong" : "text-destructive-strong")}>
      <Icon aria-hidden className="size-3.5" />
      {up ? "+" : ""}
      {kpi.changePercent}% <span className="font-normal text-muted-foreground">vs previous period</span>
    </span>
  );
}

export function AnalyticsView() {
  const [range, setRange] = useState(defaultRange);
  const analytics = useTripAnalytics(range);
  const data = analytics.data;
  const maxTrips = Math.max(1, ...(data?.tripsByRoute.map((row) => row.trips) ?? [1]));

  return (
    <>
      <PageHeader
        title="Trip Analytics"
        description="Trips, estimated passengers, distance and on-time performance for the selected period."
        actions={
          <div className="flex items-center gap-2">
            <Input type="date" aria-label="From date" value={range.from} max={range.to} onChange={(event) => setRange({ ...range, from: event.target.value })} />
            <span className="text-muted-foreground">–</span>
            <Input type="date" aria-label="To date" value={range.to} min={range.from} onChange={(event) => setRange({ ...range, to: event.target.value })} />
          </div>
        }
      />
      {analytics.error && !data ? (
        <ErrorState title="Couldn't load analytics" error={analytics.error} onRetry={() => void analytics.refetch()} />
      ) : (
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {TILES.map((tile) => (
              <Card key={tile.key} className="flex-row items-center gap-4 px-5">
                <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", tile.tint)}>
                  <tile.icon aria-hidden className="size-6" />
                </span>
                <div className="grid min-w-0 gap-0.5">
                  {data ? <p className="text-2xl font-bold tabular-nums">{tile.format(data[tile.key].value)}</p> : <Skeleton className="h-8 w-20" />}
                  <p className="text-sm text-muted-foreground">{tile.label}</p>
                  {data ? <Delta kpi={data[tile.key]} /> : null}
                </div>
              </Card>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Estimated passengers = the highest passenger count drivers reported on each trip. On-time = trip duration within 20% of the route&apos;s
            30-day median.
          </p>
          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="gap-4 p-5">
              <h2 className="text-base font-semibold">Trips by Route</h2>
              {!data ? (
                <Skeleton className="h-48 w-full" />
              ) : data.tripsByRoute.length === 0 ? (
                <p className="text-sm text-muted-foreground">No trips in this period.</p>
              ) : (
                <ul className="grid gap-3" aria-label="Trips by route">
                  {data.tripsByRoute.map((row) => (
                    <li key={row.routeId} className="grid grid-cols-[minmax(0,10rem)_1fr_3rem] items-center gap-3 text-sm" title={`${row.code} ${row.name}: ${row.trips} trips`}>
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 font-mono text-xs font-semibold text-primary-strong">
                          {row.code}
                        </span>
                        <span className="truncate">{row.name}</span>
                      </span>
                      <span className="h-3 rounded-r bg-muted">
                        <span className="block h-full rounded-r bg-primary" style={{ width: `${(row.trips / maxTrips) * 100}%` }} />
                      </span>
                      <span className="text-right font-semibold tabular-nums">{numberFormat.format(row.trips)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="gap-4 p-5">
              <h2 className="text-base font-semibold">Occupancy Distribution</h2>
              <p className="-mt-2 text-xs text-muted-foreground">Peak occupancy reached on each trip.</p>
              {data ? <OccupancyDonut counts={data.occupancyDistribution} /> : <Skeleton className="h-44 w-full" />}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
