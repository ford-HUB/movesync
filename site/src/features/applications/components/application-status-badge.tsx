import { StatusBadge } from "@/components/shared/status-badge";

import { APPLICATION_STATUS_META, DOCUMENT_STATUS_META } from "../constants/application-labels";
import type { ApplicationDocument, ApplicationStatus } from "../schemas/application-schemas";

export function ApplicationStatusBadge({ status, className }: { status: ApplicationStatus; className?: string }) {
  const meta = APPLICATION_STATUS_META[status];
  return <StatusBadge label={meta.label} tone={meta.tone} className={className} />;
}

export function DocumentStatusBadge({ status }: { status: ApplicationDocument["status"] }) {
  const meta = DOCUMENT_STATUS_META[status];
  return <StatusBadge label={meta.label} tone={meta.tone} />;
}
