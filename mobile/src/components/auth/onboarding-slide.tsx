import { Image } from 'expo-image';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { OnboardingSlide as Slide } from '@/constants/onboarding';

/** Illustration-card aspect (1122×1402 source scenes). */
export const SLIDE_CARD_ASPECT = 1122 / 1402;
/** Space reserved under the card for the pager dots. */
export const SLIDE_DOTS_SPACE = 48;

type OnboardingSlideProps = {
  slide: Slide;
  width: number;
  cardHeight: number;
};

/** One onboarding page: rounded illustration card, (dots space), title, body. */
export function OnboardingSlide({ slide, width, cardHeight }: OnboardingSlideProps) {
  return (
    <View style={{ width }} className="items-center px-6">
      <View style={{ height: cardHeight, width: cardHeight * SLIDE_CARD_ASPECT }}>
        <Image
          source={slide.image}
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
          accessible={false}
        />
      </View>
      <View style={{ height: SLIDE_DOTS_SPACE }} />
      <View className="max-w-sm gap-3">
        <Text variant="h1" className="text-2xl leading-8">
          {slide.title}
        </Text>
        <Text variant="muted" className="text-center text-base leading-6">
          {slide.body}
        </Text>
      </View>
    </View>
  );
}
