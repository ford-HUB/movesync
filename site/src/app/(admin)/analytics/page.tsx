import type { Metadata } from "next";

import { AnalyticsView } from "@/features/analytics/components/analytics-view";

export const metadata: Metadata = { title: "Trip Analytics" };

export default function Page() {
  return <AnalyticsView />;
}
