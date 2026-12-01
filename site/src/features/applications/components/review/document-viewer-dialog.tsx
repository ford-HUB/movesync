"use client";

import { ExternalLink, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";

import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime, formatFileSize } from "@/lib/format";

import { useDocumentUrl } from "../../hooks/use-document-url";
import type { ApplicationDocument } from "../../schemas/application-schemas";
import { DocumentStatusBadge } from "../application-status-badge";
import { PlyModelViewer } from "@/components/shared/ply-model-viewer";

import { documentsService } from "../../services/documents-service";
import { isImageDocument, isModelDocument } from "./document-thumbnail";

const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
const BASE_WIDTH = 820;

type Props = {
  applicationId: string;
  document: ApplicationDocument | null;
  onOpenChange: (open: boolean) => void;
};

export function DocumentViewerDialog({ applicationId, document, onOpenChange }: Props) {
  return (
    <Dialog open={document !== null} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92svh] flex-col gap-4 sm:max-w-4xl">
        {document ? <ViewerBody key={document.id} applicationId={applicationId} document={document} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ViewerBody({ applicationId, document }: { applicationId: string; document: ApplicationDocument }) {
  if (isModelDocument(document)) return <ModelBody applicationId={applicationId} document={document} />;
  return <FileBody applicationId={applicationId} document={document} />;
}

function ViewerHeader({ document }: { document: ApplicationDocument }) {
  return (
    <DialogHeader>
      <DialogTitle className="flex flex-wrap items-center gap-2">
        {document.label}
        <DocumentStatusBadge status={document.status} />
      </DialogTitle>
      <DialogDescription>
        {document.fileName} · {formatFileSize(document.sizeBytes)} · Uploaded {formatDateTime(document.uploadedAt)}
      </DialogDescription>
    </DialogHeader>
  );
}

function ReviewerNote({ document }: { document: ApplicationDocument }) {
  if (!document.statusReason) return null;
  return (
    <p className="rounded-xl bg-muted px-3 py-2 text-sm">
      <span className="font-semibold">Reviewer note:</span> {document.statusReason}
    </p>
  );
}

function ModelBody({ applicationId, document }: { applicationId: string; document: ApplicationDocument }) {
  return (
    <>
      <ViewerHeader document={document} />
      <p className="text-sm text-muted-foreground">
        Check that it is this driver&apos;s unit and that it looks right from every side. Commuters see this model on the live map once it is
        approved. Drag to rotate, scroll to zoom.
      </p>
      <PlyModelViewer
        cacheKey={document.id}
        load={() => documentsService.getFile(applicationId, document.id)}
        label={document.label}
        className="h-[60svh]"
      />
      <ReviewerNote document={document} />
    </>
  );
}

function FileBody({ applicationId, document }: { applicationId: string; document: ApplicationDocument }) {
  const url = useDocumentUrl(applicationId, document.id);
  const [zoomIndex, setZoomIndex] = useState(2);
  const [rotation, setRotation] = useState(0);
  const isImage = isImageDocument(document);
  const zoom = ZOOM_STEPS[zoomIndex];

  return (
    <>
      <ViewerHeader document={document} />

      <div className="flex flex-wrap items-center gap-2">
        {isImage ? (
          <>
            <Button variant="outline" size="icon-sm" onClick={() => setZoomIndex((i) => Math.max(0, i - 1))} disabled={zoomIndex === 0} aria-label="Zoom out">
              <ZoomOut />
            </Button>
            <span className="w-14 text-center text-sm tabular-nums" aria-live="polite">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
              disabled={zoomIndex === ZOOM_STEPS.length - 1}
              aria-label="Zoom in"
            >
              <ZoomIn />
            </Button>
            <Button variant="outline" size="icon-sm" onClick={() => setRotation((r) => (r + 90) % 360)} aria-label="Rotate 90 degrees">
              <RotateCw />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setZoomIndex(2);
                setRotation(0);
              }}
            >
              Reset
            </Button>
          </>
        ) : null}
        {url.data ? (
          <Button asChild variant="link" className="ml-auto">
            <a href={url.data.url} target="_blank" rel="noopener noreferrer">
              Open in new tab
              <ExternalLink aria-hidden />
            </a>
          </Button>
        ) : null}
      </div>

      <div className="min-h-[300px] flex-1 overflow-auto rounded-xl bg-muted">
        {url.isPending ? (
          <Skeleton className="h-[60svh] w-full" />
        ) : url.error || !url.data ? (
          <ErrorState title="Couldn't load this document" error={url.error} onRetry={() => void url.refetch()} className="m-6 bg-card" />
        ) : isImage ? (
          <div className="flex min-h-[60svh] p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed storage URLs can't go through the Next image optimizer */}
            <img
              src={url.data.url}
              alt={`${document.label} submitted by the driver`}
              referrerPolicy="no-referrer"
              className="m-auto h-auto max-w-none transition-transform"
              style={{ width: `${Math.round(BASE_WIDTH * zoom)}px`, transform: `rotate(${rotation}deg)` }}
            />
          </div>
        ) : (
          <iframe src={url.data.url} title={document.label} className="h-[65svh] w-full border-0" referrerPolicy="no-referrer" />
        )}
      </div>

      <ReviewerNote document={document} />
    </>
  );
}
