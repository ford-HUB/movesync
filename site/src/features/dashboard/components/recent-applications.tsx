"use client";

import { ArrowRight, Inbox } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import { ApplicationStatusBadge } from "@/features/applications/components/application-status-badge";
import { VEHICLE_TYPE_LABELS } from "@/features/applications/constants/application-labels";
import { DEFAULT_FILTERS } from "@/features/applications/hooks/use-application-filters";
import { useApplications } from "@/features/applications/hooks/use-applications";
import type { ApplicationStatus } from "@/features/applications/schemas/application-schemas";
import { formatRelative, initials } from "@/lib/format";

type Props = {
  title: string;
  description: string;
  status?: ApplicationStatus;
  sortOrder?: "asc" | "desc";
  emptyTitle: string;
  emptyDescription: string;
};

export function RecentApplications({ title, description, status, sortOrder = "desc", emptyTitle, emptyDescription }: Props) {
  const query = useApplications({
    ...DEFAULT_FILTERS,
    status: status ?? "all",
    order: sortOrder,
    pageSize: 5,
  });
  const viewAllHref = status ? `${ROUTES.applications}?status=${status}` : ROUTES.applications;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>
          <Link href={viewAllHref} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-strong hover:underline">
            View all <ArrowRight aria-hidden className="size-4" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {query.error && !query.data ? (
          <ErrorState title="Couldn't load applications" error={query.error} onRetry={() => void query.refetch()} />
        ) : query.isPending ? (
          <ul className="grid gap-3" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => (
              <li key={index} className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </li>
            ))}
          </ul>
        ) : query.data.items.length === 0 ? (
          <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} className="py-8" />
        ) : (
          <ul className="-mx-2 divide-y">
            {query.data.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={ROUTES.application(item.id)}
                  className="flex items-center gap-3 rounded-xl px-2 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <Avatar className="size-9">
                    <AvatarFallback className="bg-accent text-xs font-semibold">{initials(item.driverName)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{item.driverName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {VEHICLE_TYPE_LABELS[item.vehicleType]} • {item.plateNumber} • {formatRelative(item.submittedAt)}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={item.status} className="hidden sm:inline-flex" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
