"use client";

import { History, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { SimplePager } from "@/components/shared/simple-pager";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatDateTime, formatDistance, formatDuration } from "@/lib/format";
import { OCCUPANCY_LABELS, TRIP_STATUS_LABELS, VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";

import { useTrips } from "../hooks/use-trips";
import type { TripFilters } from "../services/trips-service";

export function TripsView() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TripFilters["status"]>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 300);
  const trips = useTrips({ search: debounced, status, from, to, page });

  return (
    <>
      <PageHeader title="Trip History" description="Every trip drivers started, with duration, distance and peak occupancy." />
      <Card className="gap-4 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative lg:max-w-xs lg:flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search driver, plate, or route..."
              aria-label="Search trips"
              className="pl-9"
            />
          </div>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as TripFilters["status"]);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Trip status" className="lg:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All trips</SelectItem>
              <SelectItem value="active">On trip</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Input type="date" aria-label="From date" value={from} onChange={(event) => (setFrom(event.target.value), setPage(1))} />
            <span className="text-muted-foreground">–</span>
            <Input type="date" aria-label="To date" value={to} onChange={(event) => (setTo(event.target.value), setPage(1))} />
          </div>
        </div>
        {trips.error && !trips.data ? (
          <ErrorState title="Couldn't load trips" error={trips.error} onRetry={() => void trips.refetch()} />
        ) : trips.data?.items.length === 0 ? (
          <EmptyState icon={History} title="No trips found" description="Trips appear here once drivers start them from the driver app." />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Trip</TableHead>
                  <TableHead>Driver / Vehicle</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead className="text-right">Duration</TableHead>
                  <TableHead className="text-right">Distance</TableHead>
                  <TableHead>Peak</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trips.isLoading
                  ? Array.from({ length: 6 }, (_, index) => (
                      <TableRow key={index}>
                        <TableCell colSpan={8}>
                          <Skeleton className="h-6 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  : trips.data?.items.map((trip) => (
                      <TableRow
                        key={trip.id}
                        tabIndex={0}
                        className="cursor-pointer"
                        onClick={() => router.push(ROUTES.trip(trip.id))}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") router.push(ROUTES.trip(trip.id));
                        }}
                      >
                        <TableCell className="font-mono">#{trip.number}</TableCell>
                        <TableCell>
                          <p className="font-medium">{trip.driver.fullName}</p>
                          <p className="text-xs text-muted-foreground">
                            {VEHICLE_TYPE_LABELS[trip.vehicle.type]} • {trip.vehicle.plateNumber}
                          </p>
                        </TableCell>
                        <TableCell>
                          {trip.route.code} · {trip.route.name}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{formatDateTime(trip.startedAt)}</TableCell>
                        <TableCell className="text-right">{formatDuration(trip.durationSeconds)}</TableCell>
                        <TableCell className="text-right">{formatDistance(trip.distanceMeters)}</TableCell>
                        <TableCell>
                          <StatusBadge {...OCCUPANCY_LABELS[trip.peakOccupancy]} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge {...TRIP_STATUS_LABELS[trip.status]} />
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
            {trips.data ? <SimplePager {...trips.data} noun="trips" onPageChange={setPage} /> : null}
          </>
        )}
      </Card>
    </>
  );
}
