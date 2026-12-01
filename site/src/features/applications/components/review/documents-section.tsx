"use client";

import { Check, CircleAlert, Eye, FilePen, FileX2, Loader2, MoreHorizontal } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDateTime } from "@/lib/format";

import { useVerifyDocument } from "../../hooks/use-application-mutations";
import type { ApplicationDetail, ApplicationDocument } from "../../schemas/application-schemas";
import { DocumentStatusBadge } from "../application-status-badge";
import { DocumentDecisionDialog, type DocumentDecisionRequest } from "./document-decision-dialog";
import { DocumentThumbnail } from "./document-thumbnail";
import { DocumentViewerDialog } from "./document-viewer-dialog";

type Props = { application: ApplicationDetail; canReview: boolean; group: "driver" | "vehicle" };

const GROUP_COPY = {
  driver: { title: "Driver documents", description: "License photos, NBI clearance, and profile photo." },
  vehicle: { title: "Vehicle documents", description: "Vehicle photo, registration (OR/CR), LTFRB franchise, and insurance." },
} as const;

export function DocumentsSection({ application, canReview, group }: Props) {
  const [viewing, setViewing] = useState<ApplicationDocument | null>(null);
  const [decision, setDecision] = useState<DocumentDecisionRequest | null>(null);
  const verify = useVerifyDocument(application.id);
  const documents = application.documents.filter((document) => document.group === group && document.type !== "profile_photo");
  const missing = application.missingDocuments.filter((document) => document.group === group);
  const copy = GROUP_COPY[group];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {documents.map((document) => {
            const pending = verify.isPending && verify.variables?.documentId === document.id;
            return (
              <li key={document.id} className="flex flex-col overflow-hidden rounded-xl border bg-card">
                <button
                  type="button"
                  onClick={() => setViewing(document)}
                  className="group relative block aspect-[16/10] w-full overflow-hidden outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  aria-label={`View ${document.label}`}
                >
                  <DocumentThumbnail applicationId={application.id} document={document} className="size-full" />
                  <span className="absolute inset-0 flex items-center justify-center bg-foreground/0 text-transparent transition-colors group-hover:bg-foreground/40 group-hover:text-white">
                    <Eye aria-hidden className="size-6" />
                  </span>
                </button>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{document.label}</p>
                      <p className="text-xs text-muted-foreground">{document.required ? "Required" : "Optional"}</p>
                    </div>
                    <DocumentStatusBadge status={document.status} />
                  </div>
                  {document.statusReason ? <p className="text-xs text-muted-foreground">“{document.statusReason}”</p> : null}
                  {document.reviewedAt ? (
                    <p className="text-xs text-muted-foreground">
                      Reviewed by {document.reviewedByName ?? "an administrator"} · {formatDateTime(document.reviewedAt)}
                    </p>
                  ) : null}
                  <div className="mt-auto flex items-center gap-2 pt-1">
                    <Button variant="outline" size="sm" onClick={() => setViewing(document)}>
                      <Eye aria-hidden />
                      View
                    </Button>
                    {canReview ? (
                      <>
                        {document.status !== "verified" ? (
                          <Button
                            size="sm"
                            disabled={pending}
                            onClick={() => verify.mutate({ documentId: document.id, status: "verified", reason: "" })}
                          >
                            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
                            Verify
                          </Button>
                        ) : null}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${document.label}`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => setDecision({ document, status: "correction_required" })}>
                              <FilePen aria-hidden />
                              Request correction
                            </DropdownMenuItem>
                            <DropdownMenuItem variant="destructive" onSelect={() => setDecision({ document, status: "invalid" })}>
                              <FileX2 aria-hidden />
                              Mark invalid
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
          {missing.map((document) => (
            <li
              key={document.type}
              className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-destructive/40 bg-destructive/5 p-4 text-center"
            >
              <CircleAlert aria-hidden className="size-6 text-destructive-strong" />
              <p className="text-sm font-semibold">{document.label}</p>
              <p className="text-xs text-muted-foreground">Required document not submitted. Request it with a correction.</p>
            </li>
          ))}
        </ul>
      </CardContent>

      <DocumentViewerDialog applicationId={application.id} document={viewing} onOpenChange={(open) => !open && setViewing(null)} />
      <DocumentDecisionDialog applicationId={application.id} request={decision} onClose={() => setDecision(null)} />
    </Card>
  );
}
