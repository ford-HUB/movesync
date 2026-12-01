"use client";

import { Search, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { SimplePager } from "@/components/shared/simple-pager";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { initials } from "@/lib/format";
import { VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";

import { useDrivers } from "../hooks/use-drivers";
import type { DriverFilters } from "../schemas/driver-schemas";

export function DriversView() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<DriverFilters["status"]>("all");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 300);
  const drivers = useDrivers({ search: debounced, status, page });

  return (
    <>
      <PageHeader title="Drivers" description="Registered drivers, their vehicle and duty status." />
      <Card className="gap-4 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative md:max-w-sm md:flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, phone, or plate..."
              aria-label="Search drivers"
              className="pl-9"
            />
          </div>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as DriverFilters["status"]);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Account status" className="md:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All drivers</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {drivers.error && !drivers.data ? (
          <ErrorState title="Couldn't load drivers" error={drivers.error} onRetry={() => void drivers.refetch()} />
        ) : drivers.data?.items.length === 0 ? (
          <EmptyState icon={UserRound} title="No drivers found" description="Drivers appear here after they create an account in the driver app." />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Driver</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Duty</TableHead>
                  <TableHead>Account</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drivers.isLoading
                  ? Array.from({ length: 5 }, (_, index) => (
                      <TableRow key={index}>
                        <TableCell colSpan={5}>
                          <Skeleton className="h-6 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  : drivers.data?.items.map((driver) => (
                      <TableRow
                        key={driver.id}
                        tabIndex={0}
                        className="cursor-pointer"
                        onClick={() => router.push(ROUTES.driver(driver.id))}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") router.push(ROUTES.driver(driver.id));
                        }}
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9">
                              <AvatarFallback>{initials(driver.fullName)}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="font-medium">{driver.fullName}</p>
                              <p className="truncate text-xs text-muted-foreground">{driver.email ?? driver.phone ?? "—"}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {driver.vehicle ? (
                            `${VEHICLE_TYPE_LABELS[driver.vehicle.type]} • ${driver.vehicle.plateNumber}`
                          ) : (
                            <span className="text-muted-foreground">{driver.application ? "Registration in review" : "Not registered"}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {driver.vehicle?.route ? `${driver.vehicle.route.code} · ${driver.vehicle.route.name}` : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>{driver.onTrip ? <StatusBadge label="On Duty" tone="success" /> : <StatusBadge label="Off duty" tone="muted" />}</TableCell>
                        <TableCell>
                          <StatusBadge
                            label={driver.status === "active" ? "Active" : "Suspended"}
                            tone={driver.status === "active" ? "success" : "destructive"}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
            {drivers.data ? <SimplePager {...drivers.data} noun="drivers" onPageChange={setPage} /> : null}
          </>
        )}
      </Card>
    </>
  );
}
