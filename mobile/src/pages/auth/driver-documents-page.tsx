import { router } from 'expo-router';
import { FilesIcon, IdCardIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { UploadCard } from '@/components/driver/upload-card';
import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { StepIndicator } from '@/components/shared/step-indicator';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useRegistrationStore, type DriverDocKey } from '@/store/registration-store';

/** Upload Documents — step 2 of 3: Required Documents (driver board). Mock uploads. */
export function DriverDocumentsPage() {
  const docs = useRegistrationStore((s) => s.driverDocs);
  const setDoc = useRegistrationStore((s) => s.setDriverDoc);
  const [showErrors, setShowErrors] = useState(false);

  const toggle = (key: DriverDocKey, fileName: string) => setDoc(key, docs[key] ? undefined : fileName);
  const complete = !!docs.license && !!docs.other;

  return (
    <AuthScreen
      footer={
        <>
          {showErrors && !complete && (
            <Text className="text-center text-xs text-destructive-strong">
              Upload both documents to continue.
            </Text>
          )}
          <Button
            onPress={() => (complete ? router.push(ROUTES.driverRegVehicle) : setShowErrors(true))}>
            <Text>Next</Text>
          </Button>
        </>
      }>
      <View className="gap-6">
        <StepIndicator total={3} current={2} />
        <AuthTitle title="Upload Documents" subtitle="Step 2 of 3: Required Documents" />
        <View className="gap-4">
          <UploadCard
            icon={IdCardIcon}
            title="Driver's License"
            hint="Upload a clear photo of your valid driver's license."
            fileName={docs.license}
            error={showErrors}
            onPress={() => toggle('license', 'drivers-license.jpg')}
          />
          <UploadCard
            icon={FilesIcon}
            title="Other Requirement"
            hint="(e.g., OR/CR, NBI, etc.) Upload additional required document."
            fileName={docs.other}
            error={showErrors}
            onPress={() => toggle('other', 'nbi-clearance.pdf')}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
