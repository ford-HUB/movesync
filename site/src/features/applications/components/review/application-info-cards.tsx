"use client";

import { Bus, CalendarDays, Hash, IdCard, Mail, MapPin, Palette, Phone, Route, Users } from "lucide-react";

import { KeyValueList } from "@/components/shared/key-value-list";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, initials } from "@/lib/format";

import { LICENSE_TYPE_LABELS, VEHICLE_TYPE_LABELS } from "../../constants/application-labels";
import type { ApplicationDetail } from "../../schemas/application-schemas";
import { DocumentThumbnail } from "./document-thumbnail";

type Props = { application: ApplicationDetail };

export function DriverInfoCard({ application }: Props) {
  const { driver } = application;
  const photo = application.documents.find((document) => document.type === "profile_photo");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Driver information</CardTitle>
        <CardDescription>Personal and contact details submitted by the driver.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex items-center gap-4">
          {photo ? (
            <DocumentThumbnail
              applicationId={application.id}
              document={photo}
              alt={`Profile photo of ${driver.fullName}`}
              className="size-16 shrink-0 rounded-full"
            />
          ) : (
            <Avatar className="size-16">
              <AvatarFallback className="bg-accent text-lg font-semibold">{initials(driver.fullName)}</AvatarFallback>
            </Avatar>
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{driver.fullName}</p>
            <p className="text-sm text-muted-foreground">Driver applicant{photo ? "" : " · No profile photo submitted"}</p>
          </div>
        </div>
        <KeyValueList
          items={[
            { label: "Phone", value: driver.phone, icon: Phone },
            { label: "Email", value: driver.email, icon: Mail },
            { label: "Date of birth", value: formatDate(driver.birthDate), icon: CalendarDays },
            { label: "Address", value: driver.address, icon: MapPin },
          ]}
        />
      </CardContent>
    </Card>
  );
}

export function LicenseCard({ application }: Props) {
  const { license } = application;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Driver&apos;s license</CardTitle>
        <CardDescription>Compare these details with the license photos below.</CardDescription>
      </CardHeader>
      <CardContent>
        <KeyValueList
          items={[
            { label: "License number", value: <span className="font-mono">{license.number}</span>, icon: IdCard },
            { label: "Classification", value: LICENSE_TYPE_LABELS[license.type], icon: Hash },
            {
              label: "Expiration date",
              value: license.isExpired ? `${formatDate(license.expiry)} (expired)` : formatDate(license.expiry),
              icon: CalendarDays,
              emphasis: license.isExpired ? "danger" : "default",
            },
          ]}
        />
      </CardContent>
    </Card>
  );
}

export function VehicleCard({ application }: Props) {
  const { vehicle } = application;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Vehicle information</CardTitle>
        <CardDescription>Specifications declared for the vehicle this driver will operate.</CardDescription>
      </CardHeader>
      <CardContent>
        <KeyValueList
          items={[
            { label: "Vehicle type", value: VEHICLE_TYPE_LABELS[vehicle.type], icon: Bus },
            { label: "Plate number", value: vehicle.plateNumber, icon: Hash },
            { label: "Make and model", value: `${vehicle.make} ${vehicle.model}` },
            { label: "Year", value: vehicle.year ?? "Not provided" },
            { label: "Color", value: vehicle.color ?? "Not provided", icon: Palette },
            { label: "Passenger capacity", value: `${vehicle.passengerCapacity} seats`, icon: Users },
            { label: "Preferred route", value: vehicle.preferredRoute ?? "Not provided", icon: Route },
            {
              label: "Driving experience",
              value: vehicle.experienceYears === null || vehicle.experienceYears === undefined ? "Not provided" : `${vehicle.experienceYears} year${vehicle.experienceYears === 1 ? "" : "s"}`,
            },
            { label: "Remarks", value: vehicle.remarks ?? "None" },
          ]}
        />
      </CardContent>
    </Card>
  );
}
