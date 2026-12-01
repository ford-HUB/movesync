import type { Metadata } from "next";

import { LiveFleetView } from "@/features/live-fleet/components/live-fleet-view";

export const metadata: Metadata = { title: "Live Fleet" };

export default function Page() {
  return <LiveFleetView />;
}
