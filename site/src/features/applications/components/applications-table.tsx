"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, FileSearch } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "cn";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { formatDateTime } from "@/lib/format";

import { VEHICLE_TYPE_LABELS } from "../constants/application-labels";
import type { ApplicationFilters, ApplicationListItem, SortField } from "../schemas/application-schemas";
import { ApplicationStatusBadge } from "./application-status-badge";

type Props = {
  items: ApplicationListItem[] | undefined;
  isLoading: boolean;
  isFetching: boolean;
  filters: ApplicationFilters;
  isFiltered: boolean;
  onSort: (sort: SortField, order: "asc" | "desc") => void;
  onReset: () => void;
};

function SortableHead({
  field,
  label,
  filters,
  onSort,
  className,
}: {
  field: SortField;
  label: string;
  filters: ApplicationFilters;
  onSort: Props["onSort"];
  className?: string;
}) {
  const active = filters.sort === field;
  const Icon = !active ? ArrowUpDown : filters.order === "asc" ? ArrowUp : ArrowDown;
  const nextOrder = active && filters.order === "desc" ? "asc" : active ? "desc" : field === "submittedAt" ? "desc" : "asc";

  return (
    <TableHead
      className={className}
      aria-sort={active ? (filters.order === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(field, nextOrder)}
        className="-ml-2 inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {label}
        <Icon aria-hidden className={cn("size-3.5", !active && "opacity-50")} />
      </button>
    </TableHead>
  );
}

export function ApplicationsTable({ items, isLoading, isFetching, filters, isFiltered, onSort, onReset }: Props) {
  const router = useRouter();

  if (!isLoading && items?.length === 0) {
    return (
      <EmptyState
        icon={FileSearch}
        title={isFiltered ? "No applications match these filters" : "No driver applications yet"}
        description={
          isFiltered
            ? "Try a different search term, status, vehicle type, or date range."
            : "Applications appear here when drivers submit their registration from the MoveSync driver app."
        }
        action={
          isFiltered ? (
            <Button variant="outline" onClick={onReset}>
              Clear filters
            </Button>
          ) : null
        }
      />
    );
  }

  return (
    <div className={cn("transition-opacity", isFetching && !isLoading && "opacity-60")} aria-busy={isFetching}>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <SortableHead field="driverName" label="Driver Name" filters={filters} onSort={onSort} />
            <SortableHead field="reference" label="Reference" filters={filters} onSort={onSort} />
            <TableHead>Vehicle Type</TableHead>
            <TableHead>Plate Number</TableHead>
            <SortableHead field="submittedAt" label="Submitted" filters={filters} onSort={onSort} />
            <SortableHead field="status" label="Status" filters={filters} onSort={onSort} />
            <TableHead className="text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading
            ? Array.from({ length: filters.pageSize > 10 ? 10 : filters.pageSize }, (_, index) => (
                <TableRow key={index}>
                  {Array.from({ length: 7 }, (_, cell) => (
                    <TableCell key={cell}>
                      <Skeleton className="h-5 w-full max-w-32" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : items?.map((item) => (
                <TableRow
                  key={item.id}
                  className="cursor-pointer"
                  onClick={() => router.push(ROUTES.application(item.id))}
                >
                  <TableCell className="font-semibold">{item.driverName}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{item.reference}</TableCell>
                  <TableCell>{VEHICLE_TYPE_LABELS[item.vehicleType]}</TableCell>
                  <TableCell className="font-medium whitespace-nowrap">{item.plateNumber}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(item.submittedAt)}</TableCell>
                  <TableCell>
                    <ApplicationStatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="ghost" size="sm" onClick={(event) => event.stopPropagation()}>
                      <Link href={ROUTES.application(item.id)} aria-label={`Review ${item.driverName}'s application ${item.reference}`}>
                        Review
                        <ChevronRight aria-hidden />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}
