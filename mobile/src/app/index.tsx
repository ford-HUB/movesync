import { SplashPage } from '@/pages/auth/splash-page';

// App opener: splash on every launch, then onboarding (first launch) or Entry.
export default function IndexRoute() {
  return <SplashPage />;
}
