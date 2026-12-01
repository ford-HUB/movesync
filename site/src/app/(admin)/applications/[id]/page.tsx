import type { Metadata } from "next";
import { Suspense } from "react";

import { ApplicationReviewView } from "@/features/applications/components/review/application-review-view";

export const metadata: Metadata = { title: "Review application" };

export default function ApplicationReviewPage() {
  return (
    <Suspense>
      <ApplicationReviewView />
    </Suspense>
  );
}
