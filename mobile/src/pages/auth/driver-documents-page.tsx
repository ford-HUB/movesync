import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DocumentUploadField } from '@/components/driver/document-upload-field';
import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { StepIndicator } from '@/components/shared/step-indicator';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { DRIVER_DOCUMENT_UPLOADS } from '@/constants/driver-application';
import { ROUTES } from '@/constants/routes';
import { useRegistrationStore } from '@/store/registration-store';

export function DriverDocumentsPage() {
  const docs = useRegistrationStore((s) => s.driverDocs);
  const setDoc = useRegistrationStore((s) => s.setDriverDoc);
  const [showErrors, setShowErrors] = useState(false);

  const complete = DRIVER_DOCUMENT_UPLOADS.every(({ type }) => !!docs[type]);

  return (
    <AuthScreen
      footer={
        <>
          {showErrors && !complete && (
            <Text className="text-center text-xs text-destructive-strong">Upload all three documents to continue.</Text>
          )}
          <Button onPress={() => (complete ? router.push(ROUTES.driverRegVehicle) : setShowErrors(true))}>
            <Text>Next</Text>
          </Button>
        </>
      }>
      <View className="gap-6">
        <StepIndicator total={3} current={2} />
        <AuthTitle title="Upload Documents" subtitle="Step 2 of 3: Required Documents" />
        <View className="gap-4">
          {DRIVER_DOCUMENT_UPLOADS.map((upload) => (
            <DocumentUploadField
              key={upload.type}
              upload={upload}
              file={docs[upload.type]}
              onChange={(file) => setDoc(upload.type, file)}
              error={showErrors && !docs[upload.type] ? `Upload your ${upload.title}` : undefined}
            />
          ))}
        </View>
      </View>
    </AuthScreen>
  );
}
