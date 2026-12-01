"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import {
  APPLICATION_STATUSES,
  SORT_FIELDS,
  VEHICLE_TYPES,
  type ApplicationFilters,
} from "../schemas/application-schemas";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PAGE_SIZES = [10, 20, 50] as const;

export const DEFAULT_FILTERS: ApplicationFilters = {
  search: "",
  status: "all",
  vehicleType: "all",
  submittedFrom: "",
  submittedTo: "",
  sort: "submittedAt",
  order: "desc",
  page: 1,
  pageSize: 10,
};

const oneOf = <T extends string>(values: readonly T[], value: string | null, fallback: T): T =>
  value && (values as readonly string[]).includes(value) ? (value as T) : fallback;

function parse(params: URLSearchParams): ApplicationFilters {
  const page = Number(params.get("page"));
  const pageSize = Number(params.get("pageSize"));
  const date = (key: string) => {
    const value = params.get(key) ?? "";
    return DATE.test(value) ? value : "";
  };

  return {
    search: (params.get("search") ?? "").slice(0, 100),
    status: oneOf([...APPLICATION_STATUSES, "all"] as const, params.get("status"), "all"),
    vehicleType: oneOf([...VEHICLE_TYPES, "all"] as const, params.get("vehicleType"), "all"),
    submittedFrom: date("submittedFrom"),
    submittedTo: date("submittedTo"),
    sort: oneOf(SORT_FIELDS, params.get("sort"), DEFAULT_FILTERS.sort),
    order: oneOf(["asc", "desc"] as const, params.get("order"), DEFAULT_FILTERS.order),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: (PAGE_SIZES as readonly number[]).includes(pageSize) ? pageSize : DEFAULT_FILTERS.pageSize,
  };
}

function serialize(filters: ApplicationFilters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== DEFAULT_FILTERS[key as keyof ApplicationFilters] && value !== "") params.set(key, String(value));
  }
  return params.toString();
}

export function useApplicationFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parse(new URLSearchParams(params.toString())), [params]);

  const update = useCallback(
    (patch: Partial<ApplicationFilters>) => {
      const next = { ...filters, ...patch };
      if (!("page" in patch)) next.page = 1;
      const query = serialize(next);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );

  const reset = useCallback(() => router.replace(pathname, { scroll: false }), [pathname, router]);

  const isFiltered =
    filters.search !== "" ||
    filters.status !== "all" ||
    filters.vehicleType !== "all" ||
    filters.submittedFrom !== "" ||
    filters.submittedTo !== "";

  return { filters, update, reset, isFiltered, pageSizes: PAGE_SIZES };
}
