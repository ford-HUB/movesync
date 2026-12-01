"use client";

import { Box, FileText, ImageOff } from "lucide-react";
import { cn } from "cn";

import { Skeleton } from "@/components/ui/skeleton";

import { useDocumentUrl } from "../../hooks/use-document-url";
import type { ApplicationDocument } from "../../schemas/application-schemas";

export const isModelDocument = (document: Pick<ApplicationDocument, "type">) => document.type === "vehicle_model";

export const isImageDocument = (document: Pick<ApplicationDocument, "mimeType" | "type">) =>
  !isModelDocument(document) && document.mimeType.startsWith("image/");

type Props = { applicationId: string; document: ApplicationDocument; className?: string; alt?: string };

export function DocumentThumbnail({ applicationId, document, className, alt = "" }: Props) {
  const isImage = isImageDocument(document);
  const url = useDocumentUrl(applicationId, isImage ? document.id : null);

  if (isModelDocument(document)) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-1 bg-muted text-muted-foreground", className)}>
        <Box aria-hidden className="size-8" />
        <span className="text-[11px] font-semibold uppercase">3D model</span>
      </div>
    );
  }

  if (!isImage) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-1 bg-muted text-muted-foreground", className)}>
        <FileText aria-hidden className="size-8" />
        <span className="text-[11px] font-semibold uppercase">PDF</span>
      </div>
    );
  }

  if (url.isPending) return <Skeleton className={cn("rounded-none", className)} />;

  if (!url.data) {
    return (
      <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
        <ImageOff aria-hidden className="size-6" />
        <span className="sr-only">Preview unavailable</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed storage URLs can't go through the Next image optimizer
    <img src={url.data.url} alt={alt} referrerPolicy="no-referrer" className={cn("bg-muted object-cover", className)} />
  );
}
