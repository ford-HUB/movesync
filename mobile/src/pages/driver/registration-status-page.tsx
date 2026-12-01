import { useClerk } from '@clerk/expo';
import { router } from 'expo-router';
import { CircleAlertIcon, ClockIcon, FilePenLineIcon, XCircleIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { RefreshControl, View } from 'react-native';

import { CheckBadge } from '@/components/shared/check-badge';
import { KeyValueRow } from '@/components/shared/key-value-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { VehicleIllustration } from '@/components/shared/vehicle-illustration';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VEHICLE_TYPE_LABELS } from '@/constants/driver-application';
import { ROUTES } from '@/constants/routes';
import { useMyDriverApplication } from '@/hooks/use-driver-application';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';
import type { ApplicationVehicleType, DriverApplication } from '@/types/driver';
import type { VehicleType } from '@/types/transit';

const CHECKLIST = ['Account Submitted', 'Documents Uploaded', 'Vehicle Details Submitted'];

const ILLUSTRATION_TYPE: Record<ApplicationVehicleType, VehicleType> = {
  jeepney: 'jeepney',
  modern_jeepney: 'uv_express',
  bus: 'bus',
  uv_express: 'uv_express',
};

export function RegistrationStatusPage() {
  const query = useMyDriverApplication();
  const application = query.data;
  const approved = application?.status === 'approved';
  const clerk = useClerk();

  const leave = () => {
    router.replace(ROUTES.entry);
    useAuthStore.getState().signOut();
    void clerk.signOut();
  };

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />}
      header={<ScreenHeader variant="large" title="Registration Status" onBack={approved ? undefined : leave} />}
      footer={<StatusFooter application={application} />}>
      {query.isPending ? (
        <LoadingState />
      ) : query.error ? (
        <View className="gap-4 pt-2">
          <StatusCard tone="destructive" icon={CircleAlertIcon} title="Couldn't load your status">
            {query.error.message}
          </StatusCard>
          <Button variant="outline" onPress={() => void query.refetch()}>
            <Text>Try Again</Text>
          </Button>
        </View>
      ) : !application ? (
        <View className="pt-2">
          <StatusCard tone="accent" icon={FilePenLineIcon} title="Finish Your Registration">
            Your driver account is ready. Add your documents and vehicle details to send your registration for
            review.
          </StatusCard>
        </View>
      ) : (
        <ApplicationStatus application={application} />
      )}
    </Screen>
  );
}

function StatusFooter({ application }: { application: DriverApplication | null | undefined }) {
  if (application === undefined) return null;
  if (application === null || application.status === 'rejected') {
    return (
      <Button onPress={() => router.push(ROUTES.driverPersonal)}>
        <Text>{application ? 'Start a New Application' : 'Continue Registration'}</Text>
      </Button>
    );
  }
  if (application.status === 'correction_requested') {
    return (
      <Button onPress={() => router.push(ROUTES.driverRegistrationCorrections)}>
        <Text>Fix and Resubmit</Text>
      </Button>
    );
  }
  if (application.status === 'approved') {
    return (
      <Button onPress={() => router.replace(ROUTES.driverHome)}>
        <Text>View Dashboard</Text>
      </Button>
    );
  }
  return null;
}

function ApplicationStatus({ application }: { application: DriverApplication }) {
  const meta = (
    <Text variant="muted" className="text-center text-xs">
      {application.reference} · Submitted {formatDate(application.submittedAt)}
    </Text>
  );

  switch (application.status) {
    case 'approved':
      return (
        <View className="gap-4 pt-2">
          <View className="items-center gap-2 rounded-2xl bg-success-tint p-6">
            <CheckBadge size={52} />
            <Text className="text-2xl font-bold">Approved!</Text>
            <Text variant="muted" className="text-center leading-5">
              Your driver and vehicle{'\n'}registration has been verified.
            </Text>
          </View>
          <ApprovedVehicle application={application} />
          {meta}
        </View>
      );
    case 'correction_requested':
      return (
        <View className="gap-4 pt-2">
          <StatusCard tone="accent" icon={FilePenLineIcon} title="Corrections Needed">
            The administrator reviewed your registration and needs you to update the items below.
          </StatusCard>
          <View className="rounded-2xl border border-border px-4">
            {application.corrections.map((correction, index) => (
              <View
                key={`${correction.targetType}:${correction.target}`}
                className={cn('gap-1 py-3', index < application.corrections.length - 1 && 'border-b border-border')}>
                <Text className="text-base font-semibold">{correction.targetLabel}</Text>
                <Text variant="muted" className="leading-5">
                  {correction.reason}
                </Text>
              </View>
            ))}
          </View>
          {meta}
        </View>
      );
    case 'rejected':
      return (
        <View className="gap-4 pt-2">
          <StatusCard tone="destructive" icon={XCircleIcon} title="Registration Rejected">
            {application.decision?.reason ?? 'Your registration was not approved.'}
          </StatusCard>
          <Text variant="muted" className="text-center leading-5">
            You can submit a new application with updated details and documents.
          </Text>
          {meta}
        </View>
      );
    default:
      return (
        <View className="gap-4 pt-2">
          <View className="items-center gap-2 rounded-2xl bg-accent p-6">
            <Icon as={ClockIcon} size={48} className="text-primary-strong" />
            <Text className="text-xl font-bold text-warning-strong">
              {application.status === 'under_review' ? 'Under Review' : 'Pending Verification'}
            </Text>
            <Text variant="muted" className="text-center leading-5">
              Your registration is under review{'\n'}by an administrator.
            </Text>
          </View>
          <View className="rounded-2xl border border-border px-4">
            {CHECKLIST.map((item) => (
              <ChecklistRow key={item} label={item} done />
            ))}
            <ChecklistRow label="Under Review" last />
          </View>
          <Text variant="muted" className="text-center text-xs">
            This page updates automatically once you&apos;re approved.
          </Text>
          {meta}
        </View>
      );
  }
}

function ApprovedVehicle({ application }: { application: DriverApplication }) {
  const { values } = application;
  return (
    <View className="rounded-2xl border border-border bg-card p-4">
      <View className="flex-row items-center gap-3">
        <VehicleIllustration type={ILLUSTRATION_TYPE[values.vehicleType]} className="h-14 w-20" />
        <View className="flex-1 gap-1">
          <Text className="text-lg font-bold">{VEHICLE_TYPE_LABELS[values.vehicleType]}</Text>
          <Text variant="muted">
            {values.vehicleMake} {values.vehicleModel}
          </Text>
        </View>
      </View>
      <View className="mt-2">
        <KeyValueRow label="Plate Number" value={values.plateNumber} />
        <KeyValueRow label="Capacity" value={`${values.passengerCapacity} seats`} last />
      </View>
    </View>
  );
}

function StatusCard({
  tone,
  icon,
  title,
  children,
}: {
  tone: 'accent' | 'destructive';
  icon: typeof ClockIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <View
      className={cn(
        'items-center gap-2 rounded-2xl p-6',
        tone === 'destructive' ? 'bg-destructive-tint' : 'bg-accent'
      )}>
      <Icon
        as={icon}
        size={44}
        className={tone === 'destructive' ? 'text-destructive-strong' : 'text-primary-strong'}
      />
      <Text className={cn('text-xl font-bold', tone === 'destructive' ? 'text-destructive-strong' : 'text-warning-strong')}>
        {title}
      </Text>
      <Text variant="muted" className="text-center leading-5">
        {children}
      </Text>
    </View>
  );
}

function ChecklistRow({ label, done, last }: { label: string; done?: boolean; last?: boolean }) {
  return (
    <View className={cn('min-h-14 flex-row items-center gap-3', !last && 'border-b border-border')}>
      {done ? (
        <CheckBadge />
      ) : (
        <View className="size-6 items-center justify-center rounded-full bg-warning">
          <Icon as={ClockIcon} size={14} className="text-white" />
        </View>
      )}
      <Text className={cn('text-base', !done && 'font-semibold')}>{label}</Text>
    </View>
  );
}
