import { router } from 'expo-router';
import {
  CalendarIcon,
  CarFrontIcon,
  FactoryIcon,
  HashIcon,
  HouseIcon,
  IdCardIcon,
  PaletteIcon,
  PhoneIcon,
  UserRoundIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { View, type KeyboardTypeOptions } from 'react-native';
import { z } from 'zod';

import { DocumentUploadField } from '@/components/driver/document-upload-field';
import { formatDateInput } from '@/components/shared/date-field';
import { FormInput } from '@/components/shared/form-input';
import { InfoCallout } from '@/components/shared/info-callout';
import { LoadingState } from '@/components/shared/misc';
import { formatPhPhone } from '@/components/shared/phone-input';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { SelectField } from '@/components/shared/select-field';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import {
  DOCUMENT_UPLOADS_BY_TYPE,
  LICENSE_TYPE_BY_LABEL,
  LICENSE_TYPE_LABELS,
  VEHICLE_TYPE_BY_LABEL,
  VEHICLE_TYPE_LABELS,
} from '@/constants/driver-application';
import { ROUTES } from '@/constants/routes';
import { useMyDriverApplication, useResubmitDriverApplication } from '@/hooks/use-driver-application';
import { useZodForm } from '@/hooks/use-zod-form';
import { fromIsoDate, fromPhE164, toIsoDate, toPhE164 } from '@/lib/registration-format';
import { ApiError } from '@/services/api-client';
import type { DriverApplication, DriverApplicationValues, DriverDocumentFiles, DriverDocumentType } from '@/types/driver';
import {
  addressField,
  birthDateField,
  capacityField,
  licenseExpiryField,
  licenseNumberField,
  nameField,
  phoneField,
  plateNumberField,
} from '@/validators/auth-schema';

type FieldInput = {
  icon: LucideIcon;
  placeholder: string;
  schema: z.ZodType<string>;
  read: (values: DriverApplicationValues) => string;
  write?: (value: string) => string | number;
  format?: (value: string) => string;
  options?: string[];
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
};

const text = (min: number, message: string) => z.string().trim().min(min, message);
const currentYear = new Date().getFullYear();

const FIELD_INPUTS: Record<string, FieldInput> = {
  fullName: { icon: UserRoundIcon, placeholder: 'Full Name', schema: nameField, read: (v) => v.fullName },
  phone: {
    icon: PhoneIcon,
    placeholder: 'Phone Number',
    schema: phoneField,
    read: (v) => fromPhE164(v.phone),
    write: toPhE164,
    format: formatPhPhone,
    keyboardType: 'phone-pad',
    maxLength: 12,
  },
  birthDate: {
    icon: CalendarIcon,
    placeholder: 'Date of Birth (MM/DD/YYYY)',
    schema: birthDateField,
    read: (v) => fromIsoDate(v.birthDate),
    write: toIsoDate,
    format: formatDateInput,
    keyboardType: 'number-pad',
    maxLength: 10,
  },
  address: { icon: HouseIcon, placeholder: 'Home Address', schema: addressField, read: (v) => v.address },
  licenseNumber: {
    icon: IdCardIcon,
    placeholder: "Driver's License Number",
    schema: licenseNumberField,
    read: (v) => v.licenseNumber,
    format: (value) => value.toUpperCase(),
    maxLength: 13,
  },
  licenseType: {
    icon: IdCardIcon,
    placeholder: 'License Type',
    schema: z.string().min(1, 'Select your license type'),
    read: (v) => LICENSE_TYPE_LABELS[v.licenseType],
    write: (label) => LICENSE_TYPE_BY_LABEL[label],
    options: Object.values(LICENSE_TYPE_LABELS),
  },
  licenseExpiry: {
    icon: CalendarIcon,
    placeholder: 'License Expiration Date (MM/DD/YYYY)',
    schema: licenseExpiryField,
    read: (v) => fromIsoDate(v.licenseExpiry),
    write: toIsoDate,
    format: formatDateInput,
    keyboardType: 'number-pad',
    maxLength: 10,
  },
  vehicleType: {
    icon: CarFrontIcon,
    placeholder: 'Vehicle Type',
    schema: z.string().min(1, 'Select a vehicle type'),
    read: (v) => VEHICLE_TYPE_LABELS[v.vehicleType],
    write: (label) => VEHICLE_TYPE_BY_LABEL[label],
    options: Object.values(VEHICLE_TYPE_LABELS),
  },
  plateNumber: {
    icon: HashIcon,
    placeholder: 'Plate Number',
    schema: plateNumberField,
    read: (v) => v.plateNumber,
    format: (value) => value.toUpperCase(),
    maxLength: 8,
  },
  vehicleMake: {
    icon: FactoryIcon,
    placeholder: 'Vehicle Make',
    schema: text(2, 'Enter the vehicle make'),
    read: (v) => v.vehicleMake,
  },
  vehicleModel: {
    icon: CarFrontIcon,
    placeholder: 'Vehicle Model',
    schema: text(1, 'Enter the vehicle model'),
    read: (v) => v.vehicleModel,
  },
  vehicleYear: {
    icon: CalendarIcon,
    placeholder: 'Vehicle Year',
    schema: z.string().refine((v) => /^\d{4}$/.test(v) && +v >= 1970 && +v <= currentYear + 1, 'Enter a valid year'),
    read: (v) => (v.vehicleYear ? String(v.vehicleYear) : ''),
    write: Number,
    format: (value) => value.replace(/\D/g, ''),
    keyboardType: 'number-pad',
    maxLength: 4,
  },
  vehicleColor: {
    icon: PaletteIcon,
    placeholder: 'Vehicle Color',
    schema: text(2, 'Enter the vehicle color'),
    read: (v) => v.vehicleColor ?? '',
  },
  passengerCapacity: {
    icon: UsersIcon,
    placeholder: 'Passenger Capacity',
    schema: capacityField,
    read: (v) => String(v.passengerCapacity),
    write: Number,
    format: (value) => value.replace(/\D/g, ''),
    keyboardType: 'number-pad',
    maxLength: 2,
  },
};

export function RegistrationCorrectionsPage() {
  const query = useMyDriverApplication();
  const application = query.data;

  return (
    <Screen header={<ScreenHeader title="Fix Your Registration" />}>
      {query.isPending ? (
        <LoadingState />
      ) : application?.status === 'correction_requested' ? (
        <CorrectionsForm application={application} />
      ) : (
        <View className="gap-4 pt-4">
          <InfoCallout>There are no corrections to make right now.</InfoCallout>
          <Button variant="outline" onPress={() => router.back()}>
            <Text>Back to Status</Text>
          </Button>
        </View>
      )}
    </Screen>
  );
}

function CorrectionsForm({ application }: { application: DriverApplication }) {
  const resubmit = useResubmitDriverApplication();
  const fieldCorrections = application.corrections.filter((c) => c.targetType === 'field' && c.target in FIELD_INPUTS);
  const documentCorrections = application.corrections.filter(
    (c) => c.targetType === 'document' && c.target in DOCUMENT_UPLOADS_BY_TYPE
  );

  const form = useZodForm(
    z.object(Object.fromEntries(fieldCorrections.map((c) => [c.target, FIELD_INPUTS[c.target].schema]))),
    Object.fromEntries(fieldCorrections.map((c) => [c.target, FIELD_INPUTS[c.target].read(application.values)]))
  );
  const [documents, setDocuments] = useState<DriverDocumentFiles>({});
  const [docErrors, setDocErrors] = useState<Partial<Record<string, string>>>({});
  const [generalError, setGeneralError] = useState<string>();

  const showServerErrors = (error: Error) => {
    if (!(error instanceof ApiError) || error.errors.length === 0) return setGeneralError(error.message);
    const fieldErrors: Record<string, string> = {};
    const nextDocErrors: Record<string, string> = {};
    const rest: string[] = [];
    for (const { path, message } of error.errors) {
      if (path in FIELD_INPUTS && path in form.values) fieldErrors[path] = message;
      else if (path in DOCUMENT_UPLOADS_BY_TYPE) nextDocErrors[path] = message;
      else rest.push(message);
    }
    form.setErrors(fieldErrors);
    setDocErrors(nextDocErrors);
    setGeneralError(rest.join('\n') || undefined);
  };

  const submit = form.handleSubmit((values) => {
    setGeneralError(undefined);
    const missing = Object.fromEntries(
      documentCorrections
        .filter((c) => !documents[c.target as DriverDocumentType])
        .map((c) => [c.target, `Upload a new ${c.targetLabel}`])
    );
    if (Object.keys(missing).length > 0) return setDocErrors(missing);

    const fields = Object.fromEntries(
      Object.entries(values as Record<string, string>).map(([key, value]) => {
        const write = FIELD_INPUTS[key].write;
        return [key, write ? write(value.trim()) : value.trim()];
      })
    );
    resubmit.mutate(
      { fields, documents },
      { onSuccess: () => router.replace(ROUTES.driverRegistrationStatus), onError: showServerErrors }
    );
  });

  return (
    <View className="gap-6 pt-2">
      <InfoCallout>
        Update the items your administrator flagged. Your registration goes back for review once you resubmit.
      </InfoCallout>

      {fieldCorrections.length > 0 && (
        <View className="gap-3">
          <Text className="text-base font-semibold">Details to update</Text>
          {fieldCorrections.map((correction) => {
            const input = FIELD_INPUTS[correction.target];
            const value = (form.values as Record<string, string>)[correction.target] ?? '';
            const error = (form.errors as Record<string, string | undefined>)[correction.target];
            const setValue = (next: string) => form.setValue(correction.target, input.format ? input.format(next) : next);
            return (
              <View key={correction.target} className="gap-1.5">
                <Text className="px-1 text-sm font-semibold">{correction.targetLabel}</Text>
                <Text variant="muted" className="px-1 text-xs leading-4">
                  {correction.reason}
                </Text>
                {input.options ? (
                  <SelectField
                    icon={input.icon}
                    placeholder={input.placeholder}
                    options={input.options}
                    value={value}
                    onChange={setValue}
                    error={error}
                  />
                ) : (
                  <FormInput
                    icon={input.icon}
                    placeholder={input.placeholder}
                    value={value}
                    onChangeText={setValue}
                    error={error}
                    keyboardType={input.keyboardType}
                    maxLength={input.maxLength}
                  />
                )}
              </View>
            );
          })}
        </View>
      )}

      {documentCorrections.length > 0 && (
        <View className="gap-4">
          <Text className="text-base font-semibold">Documents to replace</Text>
          {documentCorrections.map((correction) => {
            const type = correction.target as DriverDocumentType;
            return (
              <DocumentUploadField
                key={type}
                upload={DOCUMENT_UPLOADS_BY_TYPE[type]!}
                file={documents[type]}
                hint={correction.reason}
                error={docErrors[type]}
                onChange={(file) => {
                  setDocErrors((prev) => ({ ...prev, [type]: undefined }));
                  setDocuments((prev) => ({ ...prev, [type]: file }));
                }}
              />
            );
          })}
        </View>
      )}

      {!!generalError && <Text className="text-center text-xs text-destructive-strong">{generalError}</Text>}
      <Button onPress={submit} disabled={resubmit.isPending}>
        <Text>{resubmit.isPending ? 'Resubmitting…' : 'Resubmit for Review'}</Text>
      </Button>
    </View>
  );
}
