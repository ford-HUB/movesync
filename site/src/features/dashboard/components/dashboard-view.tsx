"use client";

import { ClipboardCheck } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { useCurrentAdmin } from "@/features/auth/components/admin-gate";

import { FleetOverview } from "./fleet-overview";
import { RecentApplications } from "./recent-applications";

export function DashboardView() {
  const admin = useCurrentAdmin();
  const firstName = admin.fullName.split(" ")[0];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Good day, ${firstName}. Here's the fleet and registration overview.`}
        actions={
          <Button asChild>
            <Link href={`${ROUTES.applications}?status=pending_review&sort=submittedAt&order=asc`}>
              <ClipboardCheck aria-hidden />
              Review pending applications
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6">
        <FleetOverview />
        <div className="grid gap-6 xl:grid-cols-2">
          <RecentApplications
            title="Waiting for review"
            description="Oldest pending submissions first."
            status="pending_review"
            sortOrder="asc"
            emptyTitle="You're all caught up"
            emptyDescription="There are no applications waiting for review."
          />
          <RecentApplications
            title="Recent applications"
            description="The latest submissions across all statuses."
            emptyTitle="No applications yet"
            emptyDescription="Applications appear here when drivers submit their registration from the driver app."
          />
        </div>
      </div>
    </>
  );
}
