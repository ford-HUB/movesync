import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { AccountSettings } from "@/features/account/components/account-settings";
import { VehicleTypeSettings } from "@/features/vehicles/components/vehicle-type-settings";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" description="Your account, vehicle type limits and the fare matrix." />
      <div className="grid gap-4">
        <AccountSettings />
        <VehicleTypeSettings />
      </div>
    </>
  );
}
