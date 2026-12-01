"use client";

import {
  CircleCheck,
  CircleX,
  FileCheck2,
  FilePen,
  FileX2,
  ListChecks,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";

import { ErrorState } from "@/components/shared/error-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";

import { useApplicationHistory } from "../../hooks/use-applications";
import type { ApplicationEvent } from "../../schemas/application-schemas";

const EVENT_META: Record<ApplicationEvent["type"], { icon: LucideIcon; tint: string }> = {
  submitted: { icon: Send, tint: "bg-info/10 text-info-strong" },
  resubmitted: { icon: RefreshCw, tint: "bg-info/10 text-info-strong" },
  review_started: { icon: Search, tint: "bg-muted text-muted-foreground" },
  document_verified: { icon: FileCheck2, tint: "bg-success/12 text-success-strong" },
  document_invalidated: { icon: FileX2, tint: "bg-destructive/10 text-destructive-strong" },
  document_correction_requested: { icon: FilePen, tint: "bg-warning/15 text-warning-strong" },
  checklist_updated: { icon: ListChecks, tint: "bg-muted text-muted-foreground" },
  note_added: { icon: MessageSquare, tint: "bg-muted text-muted-foreground" },
  corrections_requested: { icon: FilePen, tint: "bg-warning/15 text-warning-strong" },
  approved: { icon: CircleCheck, tint: "bg-success/12 text-success-strong" },
  rejected: { icon: CircleX, tint: "bg-destructive/10 text-destructive-strong" },
};

function actorLabel(event: ApplicationEvent) {
  if (!event.actorName) return event.type === "submitted" || event.type === "resubmitted" ? "Driver" : "System";
  return event.actorRole === "admin" ? `${event.actorName} (Admin)` : event.actorName;
}

export function ApplicationHistory({ applicationId }: { applicationId: string }) {
  const history = useApplicationHistory(applicationId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Application history</CardTitle>
        <CardDescription>Audit trail recorded by the server. It can&apos;t be edited.</CardDescription>
      </CardHeader>
      <CardContent>
        {history.error && !history.data ? (
          <ErrorState title="Couldn't load the history" error={history.error} onRetry={() => void history.refetch()} />
        ) : history.isPending ? (
          <div className="grid gap-4" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex gap-3">
                <Skeleton className="size-8 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <ol className="relative grid gap-4">
            {[...history.data].reverse().map((event, index, events) => {
              const meta = EVENT_META[event.type];
              return (
                <li key={event.id} className="relative flex gap-3">
                  {index < events.length - 1 ? (
                    <span aria-hidden className="absolute top-9 bottom-[-1rem] left-4 w-px bg-border" />
                  ) : null}
                  <span className={cn("relative flex size-8 shrink-0 items-center justify-center rounded-full", meta.tint)}>
                    <meta.icon aria-hidden className="size-4" />
                  </span>
                  <div className="min-w-0 pt-1 text-sm">
                    <p className="break-words">{event.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {actorLabel(event)} · <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
