import { router } from 'expo-router';
import { View } from 'react-native';

import { KeyValueRow } from '@/components/shared/key-value-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { UserAvatar } from '@/components/shared/user-avatar';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useProfile } from '@/hooks/use-profile';

/** My Information — composed from key-value rows. */
export function DriverInformationPage() {
  const { data: p } = useProfile();

  return (
    <Screen
      header={<ScreenHeader title="My Information" />}
      footer={
        <Button variant="outline" onPress={() => router.push(ROUTES.driverEditProfile)}>
          <Text>Edit Information</Text>
        </Button>
      }>
      {!p ? (
        <LoadingState />
      ) : (
        <View className="gap-4 pt-2">
          <View className="items-center">
            <UserAvatar name={p.fullName} avatar={p.avatar} className="size-20" />
          </View>
          <View>
            <KeyValueRow label="Full Name" value={p.fullName} />
            <KeyValueRow label="Phone Number" value={`+63 ${p.phone}`} />
            <KeyValueRow label="Email Address" value={p.email} />
            <KeyValueRow label="Date of Birth" value={p.birthDate} />
            <KeyValueRow label="Driver's License" value="N01-23-456789" />
            <KeyValueRow label="License Type" value="Professional" last />
          </View>
        </View>
      )}
    </Screen>
  );
}
