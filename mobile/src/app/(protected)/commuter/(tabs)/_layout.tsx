import { AppTabs } from '@/components/navigation/app-tab-bar';
import { COMMUTER_TABS } from '@/config/navigation';

export default function CommuterTabsLayout() {
  return <AppTabs tabs={COMMUTER_TABS} />;
}
