import { FileTextIcon, FileUpIcon, IdCardIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { UploadCard } from '@/components/driver/upload-card';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Text } from '@/components/ui/text';
import { useDriverDocuments } from '@/hooks/use-driver';

const ICONS = { 'doc-license': IdCardIcon, 'doc-other': FileTextIcon, 'doc-vehicle': FileUpIcon } as const;

/** Documents — composed from the registration upload cards. */
export function DriverDocumentsPage() {
  const { data: docs } = useDriverDocuments();

  return (
    <Screen header={<ScreenHeader title="Documents" />}>
      {!docs ? (
        <LoadingState />
      ) : (
        <View className="gap-4 pt-2">
          <View className="flex-row items-center justify-between">
            <Text variant="muted">Verified by the administrator</Text>
            <StatusBadge label="Approved" tone="success" />
          </View>
          {docs.map((d) => (
            <UploadCard
              key={d.id}
              icon={ICONS[d.id as keyof typeof ICONS] ?? FileTextIcon}
              title={d.title}
              hint={d.hint}
              fileName={d.uploaded ? d.hint : undefined}
              onPress={() => {}}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
