import { router } from 'expo-router';
import { CarFrontIcon, FactoryIcon, HashIcon, MessageSquareTextIcon, TimerIcon, UsersIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { DocumentUploadField } from '@/components/driver/document-upload-field';
import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { FormInput } from '@/components/shared/form-input';
import { SelectField } from '@/components/shared/select-field';
import { StepIndicator } from '@/components/shared/step-indicator';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { VEHICLE_DOCUMENT_UPLOADS, VEHICLE_MODEL_UPLOAD } from '@/constants/driver-application';
import { ROUTES } from '@/constants/routes';
import { useSubmitDriverApplication } from '@/hooks/use-driver-application';
import { useZodForm } from '@/hooks/use-zod-form';
import { ApiError } from '@/services/api-client';
import { useRegistrationStore } from '@/store/registration-store';
import type { DriverDocumentType } from '@/types/driver';
import { driverVehicleSchema, VEHICLE_TYPE_OPTIONS } from '@/validators/auth-schema';

const FORM_FIELD_BY_PATH = {
  vehicleType: 'vehicleType',
  plateNumber: 'plateNumber',
  vehicleMake: 'make',
  vehicleModel: 'model',
  passengerCapacity: 'capacity',
  experienceYears: 'experience',
  remarks: 'remarks',
} as const;

const VEHICLE_DOCUMENT_TYPES = new Set<string>([...VEHICLE_DOCUMENT_UPLOADS, VEHICLE_MODEL_UPLOAD].map((u) => u.type));

export function DriverVehiclePage() {
  const draft = useRegistrationStore((s) => s.driver);
  const docs = useRegistrationStore((s) => s.driverDocs);
  const setDoc = useRegistrationStore((s) => s.setDriverDoc);
  const submitApplication = useSubmitDriverApplication();
  const [showDocErrors, setShowDocErrors] = useState(false);
  const [docErrors, setDocErrors] = useState<Partial<Record<DriverDocumentType, string>>>({});
  const [otherErrors, setOtherErrors] = useState<string[]>([]);
  const form = useZodForm(driverVehicleSchema, {
    vehicleType: draft.vehicleType ?? '',
    plateNumber: draft.plateNumber ?? '',
    make: draft.make ?? '',
    model: draft.model ?? '',
    capacity: draft.capacity ?? '',
    experience: draft.experience ?? '',
    remarks: draft.remarks ?? '',
  });

  const showServerErrors = (error: Error) => {
    if (!(error instanceof ApiError) || error.errors.length === 0) {
      return setOtherErrors([error.message]);
    }
    const nextDocErrors: Partial<Record<DriverDocumentType, string>> = {};
    const fieldErrors: Partial<Record<(typeof FORM_FIELD_BY_PATH)[keyof typeof FORM_FIELD_BY_PATH], string>> = {};
    const rest: string[] = [];
    for (const { path, message } of error.errors) {
      if (path in FORM_FIELD_BY_PATH) {
        fieldErrors[FORM_FIELD_BY_PATH[path as keyof typeof FORM_FIELD_BY_PATH]] = message;
      } else if (VEHICLE_DOCUMENT_TYPES.has(path)) {
        nextDocErrors[path as DriverDocumentType] = message;
      } else {
        rest.push(message);
      }
    }
    form.setErrors(fieldErrors);
    setDocErrors(nextDocErrors);
    setOtherErrors(rest);
  };

  const submit = form.handleSubmit((values) => {
    setOtherErrors([]);
    setDocErrors({});
    const missingDocs = VEHICLE_DOCUMENT_UPLOADS.some(({ type }) => !docs[type]);
    if (missingDocs) return setShowDocErrors(true);
    useRegistrationStore.getState().setDriver(values);
    submitApplication.mutate(
      { draft: useRegistrationStore.getState().driver, documents: useRegistrationStore.getState().driverDocs },
      { onSuccess: () => router.replace(ROUTES.registrationSubmitted), onError: showServerErrors }
    );
  });

  return (
    <AuthScreen
      footer={
        <>
          {otherErrors.map((message) => (
            <Text key={message} className="text-center text-xs text-destructive-strong">
              {message}
            </Text>
          ))}
          <Button onPress={submit} disabled={submitApplication.isPending}>
            <Text>{submitApplication.isPending ? 'Submitting…' : 'Submit Registration'}</Text>
          </Button>
        </>
      }>
      <View className="gap-6">
        <StepIndicator total={3} current={3} />
        <AuthTitle title="Register Vehicle" subtitle="Step 3 of 3: Vehicle Information" />
        <View className="gap-3">
          <SelectField
            icon={CarFrontIcon}
            placeholder="Vehicle Type"
            options={VEHICLE_TYPE_OPTIONS}
            value={form.values.vehicleType}
            onChange={(v) => form.setValue('vehicleType', v)}
            error={form.errors.vehicleType}
          />
          <FormInput
            icon={HashIcon}
            placeholder="Plate Number"
            value={form.values.plateNumber}
            onChangeText={(v) => form.setValue('plateNumber', v.toUpperCase())}
            error={form.errors.plateNumber}
            autoCapitalize="characters"
            maxLength={8}
          />
          <FormInput
            icon={FactoryIcon}
            placeholder="Vehicle Make (e.g., Isuzu)"
            value={form.values.make}
            onChangeText={(v) => form.setValue('make', v)}
            error={form.errors.make}
          />
          <FormInput
            icon={CarFrontIcon}
            placeholder="Vehicle Model"
            value={form.values.model}
            onChangeText={(v) => form.setValue('model', v)}
            error={form.errors.model}
          />
          <FormInput
            icon={UsersIcon}
            placeholder="Passenger Capacity"
            value={form.values.capacity}
            onChangeText={(v) => form.setValue('capacity', v.replace(/\D/g, ''))}
            error={form.errors.capacity}
            keyboardType="number-pad"
            maxLength={2}
          />
          <FormInput
            icon={TimerIcon}
            placeholder="Years of Driving Experience (optional)"
            value={form.values.experience}
            onChangeText={(v) => form.setValue('experience', v.replace(/\D/g, ''))}
            error={form.errors.experience}
            keyboardType="number-pad"
            maxLength={2}
          />
          <FormInput
            icon={MessageSquareTextIcon}
            placeholder="Remarks for the administrator (optional)"
            value={form.values.remarks}
            onChangeText={(v) => form.setValue('remarks', v)}
            error={form.errors.remarks}
            maxLength={500}
          />
        </View>
        <View className="gap-4">
          <Text className="text-base font-semibold">Vehicle Documents</Text>
          {VEHICLE_DOCUMENT_UPLOADS.map((upload) => (
            <DocumentUploadField
              key={upload.type}
              upload={upload}
              file={docs[upload.type]}
              onChange={(file) => {
                setDocErrors((prev) => ({ ...prev, [upload.type]: undefined }));
                setDoc(upload.type, file);
              }}
              error={
                docErrors[upload.type] ??
                (showDocErrors && !docs[upload.type] ? `Upload your ${upload.title}` : undefined)
              }
            />
          ))}
          <DocumentUploadField
            upload={VEHICLE_MODEL_UPLOAD}
            file={docs.vehicle_model}
            onChange={(file) => {
              setDocErrors((prev) => ({ ...prev, vehicle_model: undefined }));
              setDoc('vehicle_model', file);
            }}
            error={docErrors.vehicle_model}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
