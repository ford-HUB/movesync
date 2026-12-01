"use client";

import { CarFront, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { SimplePager } from "@/components/shared/simple-pager";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatDateTime } from "@/lib/format";

import { VEHICLE_TYPE_LABELS } from "../../constants/application-labels";
import { useApplications } from "../../hooks/use-applications";
import { APPLICATION_STATUSES, VEHICLE_TYPES, type ApplicationFilters } from "../../schemas/application-schemas";
import { ApplicationStatusBadge } from "../application-status-badge";

const STATUS_LABELS: Record<(typeof APPLICATION_STATUSES)[number], string> = {
  pending_review: "Pending Review",
  under_review: "Under Review",
  correction_requested: "Corrections Requested",
  approved: "Approved",
  rejected: "Rejected",
};

export function VehicleRequestsView() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ApplicationFilters["status"]>("pending_review");
  const [vehicleType, setVehicleType] = useState<ApplicationFilters["vehicleType"]>("all");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 300);
  const requests = useApplications({
    search: debounced,
    status,
    vehicleType,
    submittedFrom: "",
    submittedTo: "",
    sort: "submittedAt",
    order: "asc",
    page,
    pageSize: 10,
  });

  return (
    <>
      <PageHeader
        title="Vehicle Requests"
        description="Vehicles waiting for verification. Each request is reviewed together with its driver's registration: check the vehicle details, OR/CR, LTFRB franchise, insurance and photo, then approve or request corrections."
      />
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
              placeholder="Search plate number or driver..."
              aria-label="Search vehicle requests"
              className="pl-9"
            />
          </div>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as ApplicationFilters["status"]);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Status" className="md:w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {APPLICATION_STATUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {STATUS_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={vehicleType}
            onValueChange={(value) => {
              setVehicleType(value as ApplicationFilters["vehicleType"]);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Vehicle type" className="md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All vehicle types</SelectItem>
              {VEHICLE_TYPES.map((value) => (
                <SelectItem key={value} value={value}>
                  {VEHICLE_TYPE_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {requests.error && !requests.data ? (
          <ErrorState title="Couldn't load vehicle requests" error={requests.error} onRetry={() => void requests.refetch()} />
        ) : requests.data?.items.length === 0 ? (
          <EmptyState icon={CarFront} title="No vehicle requests" description="New vehicles appear here when drivers submit their registration." />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Owner / Driver</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.isLoading
                  ? Array.from({ length: 5 }, (_, index) => (
                      <TableRow key={index}>
                        <TableCell colSpan={5}>
                          <Skeleton className="h-6 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  : requests.data?.items.map((item) => (
                      <TableRow
                        key={item.id}
                        tabIndex={0}
                        className="cursor-pointer"
                        onClick={() => router.push(ROUTES.application(item.id))}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") router.push(ROUTES.application(item.id));
                        }}
                      >
                        <TableCell className="font-medium">
                          {VEHICLE_TYPE_LABELS[item.vehicleType]} • {item.plateNumber}
                        </TableCell>
                        <TableCell>{item.driverName}</TableCell>
                        <TableCell className="font-mono text-xs">{item.reference}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDateTime(item.submittedAt)}</TableCell>
                        <TableCell>
                          <ApplicationStatusBadge status={item.status} />
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
            {requests.data ? <SimplePager {...requests.data} noun="vehicle requests" onPageChange={setPage} /> : null}
          </>
        )}
      </Card>
    </>
  );
}
