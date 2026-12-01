import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { FileTextIcon } from 'lucide-react-native';
import { Platform, View } from 'react-native';

import { UploadCard } from '@/components/driver/upload-card';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Text } from '@/components/ui/text';
import { DOCUMENT_UPLOADS_BY_TYPE } from '@/constants/driver-application';
import { ROUTES } from '@/constants/routes';
import { REGISTRATION_STATUS } from '@/constants/status';
import { useApiToken, useMyDriverApplication } from '@/hooks/use-driver-application';
import { useDriverDocuments } from '@/hooks/use-driver';
import { driverApplicationService } from '@/services/driver-application-service';
import type { DriverDocumentType } from '@/types/driver';

export function DriverDocumentsPage() {
  const { data: docs } = useDriverDocuments();
  const { data: application } = useMyDriverApplication();
  const token = useApiToken();
  const open = useMutation({
    mutationFn: async (type: string) => {
      const tab = Platform.OS === 'web' ? window.open('', '_blank') : null;
      try {
        const { url } = await driverApplicationService.getDocumentUrl(await token(), type);
        if (tab) tab.location.href = url;
        else await WebBrowser.openBrowserAsync(url);
      } catch (error) {
        tab?.close();
        throw error;
      }
    },
  });
  const status = application ? REGISTRATION_STATUS[application.status] : null;

  return (
    <Screen header={<ScreenHeader title="Documents" />}>
      {!docs ? (
        <LoadingState />
      ) : (
        <View className="gap-4 pt-2">
          <View className="flex-row items-center justify-between">
            <Text variant="muted">Registration status</Text>
            {status ? <StatusBadge label={status.label} tone={status.tone} /> : null}
          </View>
          {open.error ? (
            <Text className="text-xs text-destructive-strong">{open.error.message}</Text>
          ) : null}
          {docs.map((d) => (
            <UploadCard
              key={d.id}
              icon={DOCUMENT_UPLOADS_BY_TYPE[d.id as DriverDocumentType]?.icon ?? FileTextIcon}
              title={d.title}
              hint={d.hint}
              fileName={d.uploaded ? (open.isPending && open.variables === d.id ? 'Opening…' : 'Tap to view') : undefined}
              onPress={() =>
                d.uploaded ? open.mutate(d.id) : router.push(ROUTES.driverRegistrationCorrections)
              }
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
