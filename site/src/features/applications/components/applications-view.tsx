"use client";

import { useEffect } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Card, CardContent } from "@/components/ui/card";

import { useApplicationFilters } from "../hooks/use-application-filters";
import { useApplications } from "../hooks/use-applications";
import { ApplicationsFilters } from "./applications-filters";
import { ApplicationsPagination } from "./applications-pagination";
import { ApplicationsTable } from "./applications-table";

export function ApplicationsView() {
  const { filters, update, reset, isFiltered, pageSizes } = useApplicationFilters();
  const query = useApplications(filters);
  const totalPages = query.data?.totalPages ?? 1;

  useEffect(() => {
    if (query.data && filters.page > query.data.totalPages) update({ page: query.data.totalPages });
  }, [filters.page, query.data, update]);

  return (
    <>
      <PageHeader
        title="Driver Applications"
        description="Review driver and vehicle registrations, verify documents, and approve, reject, or request corrections."
      />
      <Card>
        <CardContent className="grid gap-4">
          <ApplicationsFilters filters={filters} isFiltered={isFiltered} onChange={update} onReset={reset} />
          {query.error && !query.data ? (
            <ErrorState title="Couldn't load applications" error={query.error} onRetry={() => void query.refetch()} />
          ) : (
            <>
              <ApplicationsTable
                items={query.data?.items}
                isLoading={query.isPending}
                isFetching={query.isFetching}
                filters={filters}
                isFiltered={isFiltered}
                onSort={(sort, order) => update({ sort, order })}
                onReset={reset}
              />
              {query.data && query.data.total > 0 ? (
                <ApplicationsPagination
                  page={filters.page}
                  pageSize={filters.pageSize}
                  total={query.data.total}
                  totalPages={totalPages}
                  pageSizes={pageSizes}
                  onPageChange={(page) => update({ page })}
                  onPageSizeChange={(pageSize) => update({ pageSize })}
                />
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}
