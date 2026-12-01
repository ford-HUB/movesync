import type { Metadata } from "next";

import { DriversView } from "@/features/drivers/components/drivers-view";

export const metadata: Metadata = { title: "Drivers" };

export default function Page() {
  return <DriversView />;
}
