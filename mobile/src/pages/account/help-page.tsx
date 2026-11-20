import { MailIcon, MessageCircleQuestionIcon, PhoneIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { InfoRow } from '@/components/shared/info-row';
import { Card } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Text } from '@/components/ui/text';

const FAQ = [
  {
    q: 'How accurate is the ETA?',
    a: 'ETAs are predicted from the vehicle’s live GPS and recent trips on the same route.',
  },
  {
    q: 'What do Available, Nearly Full and Full mean?',
    a: 'Drivers update occupancy during the trip: Available (seats open), Nearly Full (few seats), Full (no seats).',
  },
  {
    q: 'How long does driver verification take?',
    a: 'An administrator reviews your documents, usually within 1–2 business days.',
  },
];

/** Help & Support — not on the boards; composed from card/list patterns. */
export function HelpPage() {
  return (
    <Screen header={<ScreenHeader title="Help & Support" />}>
      <View className="gap-4 pt-2">
        <Text variant="h3">Frequently Asked Questions</Text>
        {FAQ.map((f) => (
          <Card key={f.q} className="gap-1">
            <Text className="text-base font-semibold">{f.q}</Text>
            <Text variant="muted" className="leading-5">
              {f.a}
            </Text>
          </Card>
        ))}
        <Text variant="h3" className="mt-2">
          Contact Us
        </Text>
        <Card className="py-1">
          <InfoRow icon={MailIcon} label="Email" value="support@movesync.ph" />
          <InfoRow icon={PhoneIcon} label="Hotline" value="+63 32 888 1234" />
          <InfoRow icon={MessageCircleQuestionIcon} label="Hours" value="Mon–Sat, 7:00 AM – 7:00 PM" />
        </Card>
      </View>
    </Screen>
  );
}
