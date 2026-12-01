import type { Metadata } from "next";

import { TripsView } from "@/features/trips/components/trips-view";

export const metadata: Metadata = { title: "Trip History" };

export default function Page() {
  return <TripsView />;
}
