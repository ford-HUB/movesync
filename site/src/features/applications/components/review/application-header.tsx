"use client";

import { ArrowLeft, Check, FilePen, X } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ROUTES } from "@/config/routes";
import { formatDateTime } from "@/lib/format";

import { REJECTABLE_STATUSES, REVIEWABLE_STATUSES } from "../../constants/application-labels";
import type { ApplicationDetail } from "../../schemas/application-schemas";
import { ApplicationStatusBadge } from "../application-status-badge";

export type DecisionKind = "approve" | "corrections" | "reject";

type Props = { application: ApplicationDetail; onDecision: (kind: DecisionKind) => void };

export function ApplicationHeader({ application, onDecision }: Props) {
  const reviewable = REVIEWABLE_STATUSES.includes(application.status);
  const rejectable = REJECTABLE_STATUSES.includes(application.status);
  const { canApprove, blockers } = application.readiness;

  return (
    <PageHeader
      leading={
        <Button asChild variant="outline" size="icon" className="mt-0.5 shrink-0">
          <Link href={ROUTES.applications} aria-label="Back to driver applications">
            <ArrowLeft />
          </Link>
        </Button>
      }
      title={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {application.driver.fullName}
          <ApplicationStatusBadge status={application.status} />
        </span>
      }
      description={
        <>
          <span className="font-mono">{application.reference}</span> · Submitted {formatDateTime(application.submittedAt)}
        </>
      }
      actions={
        <>
          {rejectable ? (
            <Button variant="destructive-outline" onClick={() => onDecision("reject")}>
              <X aria-hidden />
              Reject
            </Button>
          ) : null}
          {reviewable ? (
            <Button variant="outline" onClick={() => onDecision("corrections")}>
              <FilePen aria-hidden />
              Request corrections
            </Button>
          ) : null}
          {reviewable ? (
            canApprove ? (
              <Button onClick={() => onDecision("approve")}>
                <Check aria-hidden />
                Approve
              </Button>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                    <Button disabled aria-describedby="approve-blocked">
                      <Check aria-hidden />
                      Approve
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent id="approve-blocked">
                  {blockers.length} requirement{blockers.length === 1 ? "" : "s"} left before approval
                </TooltipContent>
              </Tooltip>
            )
          ) : null}
        </>
      }
    />
  );
}
