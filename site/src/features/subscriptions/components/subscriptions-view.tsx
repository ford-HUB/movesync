"use client";

import { PageHeader } from "@/components/layout/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { DriverSubscriptionsSection } from "./driver-subscriptions-section";
import { PlansSection } from "./plans-section";

export function SubscriptionsView() {
  return (
    <>
      <PageHeader title="Subscriptions" description="Plans and driver subscriptions. A driver needs an active subscription to start trips." />
      <Tabs defaultValue="drivers" className="gap-4">
        <TabsList>
          <TabsTrigger value="drivers">Driver Subscriptions</TabsTrigger>
          <TabsTrigger value="plans">Subscription Plans</TabsTrigger>
        </TabsList>
        <TabsContent value="drivers">
          <DriverSubscriptionsSection />
        </TabsContent>
        <TabsContent value="plans">
          <PlansSection />
        </TabsContent>
      </Tabs>
    </>
  );
}
