"use client";

import { FileQuestion } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { useDetailBreadcrumb } from "@/components/layout/breadcrumb-context";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import { ApiError } from "@/lib/api/api-error";

import { REVIEWABLE_STATUSES } from "../../constants/application-labels";
import { useApplicationDetails } from "../../hooks/use-applications";
import { ApplicationHeader, type DecisionKind } from "./application-header";
import { ApplicationHistory } from "./application-history";
import { DriverInfoCard, LicenseCard, VehicleCard } from "./application-info-cards";
import { ApproveDialog } from "./approve-dialog";
import { DecisionBanner } from "./decision-banner";
import { DocumentsSection } from "./documents-section";
import { RejectDialog } from "./reject-dialog";
import { RequestCorrectionsDialog } from "./request-corrections-dialog";
import { ReviewNotes } from "./review-notes";
import { ApprovalReadiness, VerificationChecklist } from "./verification-checklist";

export function ApplicationReviewView() {
  const { id } = useParams<{ id: string }>();
  const query = useApplicationDetails(id);
  const [decision, setDecision] = useState<DecisionKind | null>(null);
  useDetailBreadcrumb(query.data?.reference);

  if (query.isPending) return <ReviewSkeleton />;

  if (query.error && !query.data) {
    const notFound = query.error instanceof ApiError && (query.error.status === 404 || query.error.status === 400);
    return (
      <Card>
        {notFound ? (
          <EmptyState
            icon={FileQuestion}
            title="Application not found"
            description="It may have been removed, or the link is incorrect."
            action={
              <Button asChild variant="outline">
                <Link href={ROUTES.applications}>Back to driver applications</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState title="Couldn't load this application" error={query.error} onRetry={() => void query.refetch()} />
        )}
      </Card>
    );
  }

  const application = query.data;
  const canReview = REVIEWABLE_STATUSES.includes(application.status);
  const closeDialog = (open: boolean) => !open && setDecision(null);

  return (
    <>
      <ApplicationHeader application={application} onDecision={setDecision} />
      <DecisionBanner application={application} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid min-w-0 gap-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <DriverInfoCard application={application} />
            <LicenseCard application={application} />
          </div>
          <DocumentsSection application={application} canReview={canReview} group="driver" />
          <VehicleCard application={application} />
          <DocumentsSection application={application} canReview={canReview} group="vehicle" />
        </div>

        <aside className="grid gap-6" aria-label="Verification">
          <ApprovalReadiness application={application} />
          <VerificationChecklist application={application} canReview={canReview} />
          <ReviewNotes application={application} />
          <ApplicationHistory applicationId={application.id} />
        </aside>
      </div>

      <ApproveDialog application={application} open={decision === "approve"} onOpenChange={closeDialog} />
      <RequestCorrectionsDialog application={application} open={decision === "corrections"} onOpenChange={closeDialog} />
      <RejectDialog application={application} open={decision === "reject"} onOpenChange={closeDialog} />
    </>
  );
}

function ReviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading application">
      <div className="mb-6 flex items-center gap-3">
        <Skeleton className="size-9 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
          <Skeleton className="h-80 rounded-2xl" />
        </div>
        <div className="grid gap-6">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
