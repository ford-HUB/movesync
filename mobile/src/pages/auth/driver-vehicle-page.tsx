import { router } from 'expo-router';
import { CarFrontIcon, FileUpIcon, HashIcon, UsersIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { UploadCard } from '@/components/driver/upload-card';
import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { FormInput } from '@/components/shared/form-input';
import { SelectField } from '@/components/shared/select-field';
import { StepIndicator } from '@/components/shared/step-indicator';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useRegisterDriver } from '@/hooks/use-auth';
import { useZodForm } from '@/hooks/use-zod-form';
import { useAuthStore } from '@/store/auth-store';
import { useRegistrationStore } from '@/store/registration-store';
import { driverVehicleSchema, VEHICLE_TYPE_OPTIONS } from '@/validators/auth-schema';

/** Register Vehicle — step 3 of 3: Vehicle Information (driver board). */
export function DriverVehiclePage() {
  const draft = useRegistrationStore((s) => s.driver);
  const vehicleDocs = useRegistrationStore((s) => s.driverDocs.vehicle);
  const register = useRegisterDriver();
  const [docError, setDocError] = useState(false);
  const form = useZodForm(driverVehicleSchema, {
    vehicleType: draft.vehicleType ?? '',
    plateNumber: draft.plateNumber ?? '',
    model: draft.model ?? '',
    capacity: draft.capacity ?? '',
  });

  const submit = form.handleSubmit((values) => {
    if (!vehicleDocs) return setDocError(true);
    useRegistrationStore.getState().setDriver(values);
    register.mutate(
      { fullName: draft.fullName ?? '', plateNumber: values.plateNumber },
      {
        onSuccess: () => {
          useAuthStore.getState().markDriverRegistrationSubmitted();
          router.replace(ROUTES.registrationSubmitted);
        },
      }
    );
  });

  return (
    <AuthScreen
      footer={
        <Button onPress={submit} disabled={register.isPending}>
          <Text>{register.isPending ? 'Submitting…' : 'Submit Registration'}</Text>
        </Button>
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
          <UploadCard
            icon={FileUpIcon}
            title="Upload Vehicle Documents"
            hint="(OR/CR, LTFRB, etc.)"
            fileName={vehicleDocs}
            error={docError}
            onPress={() => {
              setDocError(false);
              useRegistrationStore.getState().setDriverDoc('vehicle', vehicleDocs ? undefined : 'or-cr-ltfrb.pdf');
            }}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
