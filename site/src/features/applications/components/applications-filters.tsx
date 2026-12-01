"use client";

import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { IconInput } from "@/components/shared/icon-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { todayInManila } from "@/lib/format";

import { APPLICATION_STATUS_META, VEHICLE_TYPE_LABELS } from "../constants/application-labels";
import {
  APPLICATION_STATUSES,
  VEHICLE_TYPES,
  type ApplicationFilters,
  type ApplicationStatus,
  type VehicleType,
} from "../schemas/application-schemas";

type Props = {
  filters: ApplicationFilters;
  isFiltered: boolean;
  onChange: (patch: Partial<ApplicationFilters>) => void;
  onReset: () => void;
};

export function ApplicationsFilters({ filters, isFiltered, onChange, onReset }: Props) {
  const [search, setSearch] = useState(filters.search);
  const debouncedSearch = useDebouncedValue(search, 350);
  const latest = useRef({ onChange, appliedSearch: filters.search, debounced: debouncedSearch });
  const today = todayInManila();

  useEffect(() => {
    latest.current.onChange = onChange;
    latest.current.appliedSearch = filters.search;
  }, [onChange, filters.search]);

  useEffect(() => {
    if (debouncedSearch === latest.current.debounced) return;
    latest.current.debounced = debouncedSearch;
    const next = debouncedSearch.trim();
    if (next !== latest.current.appliedSearch) latest.current.onChange({ search: next });
  }, [debouncedSearch]);

  const handleReset = () => {
    setSearch("");
    onReset();
  };

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(240px,1fr)_auto]">
      <div>
        <Label htmlFor="application-search" className="sr-only">
          Search applications
        </Label>
        <IconInput
          id="application-search"
          icon={Search}
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name, APP-000123, or plate"
          className="h-10"
        />
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <div className="grid gap-1">
          <Label htmlFor="status-filter" className="sr-only">
            Status
          </Label>
          <Select value={filters.status} onValueChange={(value) => onChange({ status: value as ApplicationStatus | "all" })}>
            <SelectTrigger id="status-filter" className="w-[190px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {APPLICATION_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {APPLICATION_STATUS_META[status].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1">
          <Label htmlFor="vehicle-filter" className="sr-only">
            Vehicle type
          </Label>
          <Select
            value={filters.vehicleType}
            onValueChange={(value) => onChange({ vehicleType: value as VehicleType | "all" })}
          >
            <SelectTrigger id="vehicle-filter" className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All vehicle types</SelectItem>
              {VEHICLE_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {VEHICLE_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <fieldset className="flex items-center gap-1.5">
          <legend className="sr-only">Submission date</legend>
          <Label htmlFor="submitted-from" className="sr-only">
            Submitted from
          </Label>
          <Input
            id="submitted-from"
            type="date"
            value={filters.submittedFrom}
            max={filters.submittedTo || today}
            onChange={(event) => onChange({ submittedFrom: event.target.value })}
            className="w-[150px]"
            aria-label="Submitted from"
          />
          <span aria-hidden className="text-muted-foreground">
            –
          </span>
          <Label htmlFor="submitted-to" className="sr-only">
            Submitted to
          </Label>
          <Input
            id="submitted-to"
            type="date"
            value={filters.submittedTo}
            min={filters.submittedFrom || undefined}
            max={today}
            onChange={(event) => onChange({ submittedTo: event.target.value })}
            className="w-[150px]"
            aria-label="Submitted to"
          />
        </fieldset>

        {isFiltered ? (
          <Button variant="ghost" onClick={handleReset}>
            <X aria-hidden />
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
