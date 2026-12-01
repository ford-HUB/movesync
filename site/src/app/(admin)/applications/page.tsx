import type { Metadata } from "next";
import { Suspense } from "react";

import { ApplicationsView } from "@/features/applications/components/applications-view";

export const metadata: Metadata = { title: "Driver Applications" };

export default function ApplicationsPage() {
  return (
    <Suspense>
      <ApplicationsView />
    </Suspense>
  );
}
