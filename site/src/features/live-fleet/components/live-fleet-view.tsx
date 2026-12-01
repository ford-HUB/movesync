"use client";

import { Radar, Search, TriangleAlert, Wifi, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "cn";

import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapLine, type MapPoint } from "@/components/map/map-canvas";
import { useMapColors, type MapColors } from "@/components/map/use-map-colors";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { KeyValueList } from "@/components/shared/key-value-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatEta, formatRelative } from "@/lib/format";
import { OCCUPANCY_LABELS, TRACKING_LABELS, VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";
import { OCCUPANCY_STATUSES, type LiveVehicle, type Occupancy } from "@/lib/transit/transit-schemas";

import { useLiveFleet, useTripLive } from "../hooks/use-live-fleet";

export const occupancyColor = (colors: MapColors, occupancy: Occupancy) =>
  occupancy === "available" ? colors.success : occupancy === "nearly_full" ? colors.warning : colors.destructive;

export function vehiclePoints(vehicles: LiveVehicle[], colors: MapColors, selectedTripId?: string | null): MapPoint[] {
  return vehicles
    .filter((vehicle) => vehicle.position)
    .map((vehicle) => ({
      id: vehicle.tripId,
      position: vehicle.position!,
      kind: "vehicle",
      color: vehicle.trackingStatus === "lost" ? colors["muted-foreground"] : occupancyColor(colors, vehicle.occupancy),
      label: vehicle.plateNumber,
      selected: vehicle.tripId === selectedTripId,
    }));
}

export function LiveFleetView() {
  const colors = useMapColors();
  const { fleet, connected } = useLiveFleet();
  const [filter, setFilter] = useState<Occupancy | "all">("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const trip = useTripLive(selected);

  const vehicles = useMemo(() => fleet.data ?? [], [fleet.data]);
  const counts = useMemo(
    () => Object.fromEntries(OCCUPANCY_STATUSES.map((status) => [status, vehicles.filter((v) => v.occupancy === status).length])) as Record<Occupancy, number>,
    [vehicles],
  );
  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return vehicles
      .filter((vehicle) => filter === "all" || vehicle.occupancy === filter)
      .filter(
        (vehicle) =>
          !query ||
          [vehicle.plateNumber, vehicle.driverName, vehicle.routeCode, vehicle.routeName].some((value) => value.toLowerCase().includes(query)),
      )
      .sort((a, b) => a.routeCode.localeCompare(b.routeCode) || a.plateNumber.localeCompare(b.plateNumber));
  }, [vehicles, filter, search]);
  const selectedVehicle = vehicles.find((vehicle) => vehicle.tripId === selected) ?? null;

  const lines = useMemo<MapLine[]>(
    () =>
      trip.data && selected
        ? [
            { id: "traveled", path: trip.data.traveledPath, color: colors.info, width: 4 },
            { id: "predicted", path: trip.data.predictedPath, color: colors.info, width: 4, dashed: true },
          ]
        : [],
    [trip.data, selected, colors.info],
  );
  const points = useMemo(() => vehiclePoints(visible, colors, selected), [visible, colors, selected]);

  const chips: { value: Occupancy | "all"; label: string; count: number }[] = [
    { value: "all", label: "All", count: vehicles.length },
    ...OCCUPANCY_STATUSES.map((status) => ({ value: status, label: OCCUPANCY_LABELS[status].label, count: counts[status] })),
  ];

  return (
    <>
      <PageHeader
        title="Live Fleet"
        description="Vehicles on an active trip, updated in real time."
        actions={
          <StatusBadge
            label={connected ? "Live updates on" : "Reconnecting..."}
            tone={connected ? "success" : "warning"}
            className="h-7"
          />
        }
      />
      <div className="grid gap-4 xl:grid-cols-[26rem_1fr]">
        <Card className="gap-3 p-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by occupancy">
            {chips.map((chip) => (
              <button
                key={chip.value}
                type="button"
                aria-pressed={filter === chip.value}
                onClick={() => setFilter(chip.value)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  filter === chip.value ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
                )}
              >
                {chip.label} ({chip.count})
              </button>
            ))}
          </div>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search vehicle, driver, or route..."
              aria-label="Search vehicles"
              className="pl-9"
            />
          </div>
          {fleet.error && !fleet.data ? (
            <ErrorState title="Couldn't load the fleet" error={fleet.error} onRetry={() => void fleet.refetch()} />
          ) : fleet.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : visible.length === 0 ? (
            <EmptyState icon={Radar} title="No vehicles on a trip" description="Vehicles appear here as soon as a driver starts a trip." />
          ) : (
            <ul className="grid max-h-[32rem] gap-2 overflow-y-auto pr-1">
              {visible.map((vehicle) => (
                <li key={vehicle.tripId}>
                  <button
                    type="button"
                    onClick={() => setSelected(vehicle.tripId === selected ? null : vehicle.tripId)}
                    aria-pressed={vehicle.tripId === selected}
                    className={cn(
                      "grid w-full gap-1 rounded-xl border p-3 text-left outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50",
                      vehicle.tripId === selected && "border-primary bg-accent",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        {VEHICLE_TYPE_LABELS[vehicle.type]} • {vehicle.plateNumber}
                      </span>
                      <StatusBadge {...OCCUPANCY_LABELS[vehicle.occupancy]} />
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {vehicle.routeCode} · {vehicle.routeName} · {vehicle.driverName}
                    </span>
                    {vehicle.trackingStatus !== "live" || vehicle.offRoute ? (
                      <span className="flex flex-wrap gap-1.5">
                        {vehicle.trackingStatus !== "live" ? <StatusBadge {...TRACKING_LABELS[vehicle.trackingStatus]} /> : null}
                        {vehicle.offRoute ? <StatusBadge label="Off route" tone="destructive" /> : null}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="relative">
          <MapCanvas
            className="h-[40rem]"
            points={points}
            lines={lines}
            fitKey={selected ?? `fleet-${vehicles.length > 0}`}
            onPointClick={setSelected}
          />
          {selectedVehicle ? (
            <Card className="absolute top-4 left-4 w-80 gap-2 p-4 shadow-lg">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{selectedVehicle.plateNumber}</p>
                <StatusBadge {...OCCUPANCY_LABELS[selectedVehicle.occupancy]} />
              </div>
              <p className="text-sm text-muted-foreground">
                {selectedVehicle.routeCode} · {selectedVehicle.routeName}
              </p>
              <KeyValueList
                items={[
                  {
                    label: "Next stop",
                    value: selectedVehicle.nextStopName ? `${selectedVehicle.nextStopName} · ${formatEta(selectedVehicle.etaToNextStopSeconds)}` : "—",
                  },
                  {
                    label: "Occupancy",
                    value: selectedVehicle.occupancyCount !== null ? `${selectedVehicle.occupancyCount} / ${selectedVehicle.capacity}` : OCCUPANCY_LABELS[selectedVehicle.occupancy].label,
                  },
                  { label: "Driver", value: selectedVehicle.driverName },
                  {
                    label: "GPS",
                    value: (
                      <span className="inline-flex items-center gap-1.5">
                        {selectedVehicle.trackingStatus === "live" ? <Wifi aria-hidden className="size-4" /> : <WifiOff aria-hidden className="size-4" />}
                        {TRACKING_LABELS[selectedVehicle.trackingStatus].label}
                        {selectedVehicle.lastRecordedAt ? ` · ${formatRelative(selectedVehicle.lastRecordedAt)}` : ""}
                      </span>
                    ),
                  },
                ]}
              />
              {selectedVehicle.offRoute ? (
                <p className="flex items-center gap-1.5 text-sm font-medium text-destructive-strong">
                  <TriangleAlert aria-hidden className="size-4" />
                  Moving outside its assigned route
                </p>
              ) : null}
              {lines.length > 0 ? (
                <p className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <span aria-hidden className="h-0.5 w-5 bg-info" /> Actual path
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span aria-hidden className="h-0.5 w-5 border-t-2 border-dashed border-info" /> Predicted path
                  </span>
                </p>
              ) : null}
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
