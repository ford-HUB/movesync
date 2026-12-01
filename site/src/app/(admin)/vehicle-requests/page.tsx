import type { Metadata } from "next";

import { VehicleRequestsView } from "@/features/applications/components/vehicle-requests/vehicle-requests-view";

export const metadata: Metadata = { title: "Vehicle Requests" };

export default function Page() {
  return <VehicleRequestsView />;
}
