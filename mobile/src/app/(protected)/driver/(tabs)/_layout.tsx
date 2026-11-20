import { AppTabs } from '@/components/navigation/app-tab-bar';
import { DRIVER_TABS } from '@/config/navigation';

export default function DriverTabsLayout() {
  return <AppTabs tabs={DRIVER_TABS} />;
}
