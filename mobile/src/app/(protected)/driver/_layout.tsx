import { useAuth } from '@clerk/expo';
import { Redirect, Stack, usePathname } from 'expo-router';

import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { HOME_BY_ROLE, ROUTES } from '@/constants/routes';
import { useMyDriverApplication } from '@/hooks/use-driver-application';
import { useAuthStore } from '@/store/auth-store';

const REGISTRATION_ROUTES: string[] = [ROUTES.driverRegistrationStatus, ROUTES.driverRegistrationCorrections];

export default function DriverLayout() {
  const role = useAuthStore((s) => s.session?.role);
  const { isLoaded, isSignedIn } = useAuth();
  const application = useMyDriverApplication();
  const pathname = usePathname();

  if (role && role !== 'driver') return <Redirect href={HOME_BY_ROLE[role]} />;
  if (isLoaded && !isSignedIn) return <Redirect href={ROUTES.login} />;

  const onRegistrationRoute = REGISTRATION_ROUTES.includes(pathname);
  if (!onRegistrationRoute) {
    if (!isLoaded || application.isPending) {
      return (
        <Screen>
          <LoadingState />
        </Screen>
      );
    }
    if (application.data?.status !== 'approved') return <Redirect href={ROUTES.driverRegistrationStatus} />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
