import { View } from 'react-native';

import { BrandLogo } from '@/components/shared/brand-logo';
import { KeyValueRow } from '@/components/shared/key-value-row';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Text } from '@/components/ui/text';
import { BRAND } from '@/constants/brand';

/** About MoveSync — not on the boards; composed from existing patterns. */
export function AboutPage() {
  return (
    <Screen header={<ScreenHeader title="About MoveSync" />}>
      <View className="items-center gap-3 pt-4">
        <BrandLogo size={140} />
        <Text variant="h4" className="text-center">
          {BRAND.slogan}
        </Text>
        <Text variant="muted" className="text-center text-base leading-6">
          {BRAND.tagline}
        </Text>
      </View>
      <View className="mt-6">
        <KeyValueRow label="Version" value="1.0.0 (design preview)" />
        <KeyValueRow label="Service area" value="Metro Cebu" />
        <KeyValueRow label="Vehicles" value="Jeepney · Bus · UV Express" last />
      </View>
    </Screen>
  );
}
