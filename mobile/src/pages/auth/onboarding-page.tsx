import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import {
  OnboardingSlide,
  SLIDE_CARD_ASPECT,
  SLIDE_DOTS_SPACE,
} from '@/components/auth/onboarding-slide';
import { PagerDots } from '@/components/auth/pager-dots';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ONBOARDING_SLIDES } from '@/constants/onboarding';
import { ROUTES } from '@/constants/routes';

const TOP_BAR = 48;

/**
 * Onboarding slides 1–4 (onboarding board): Skip at the top right, swipeable illustration
 * cards with a dot pager, and a Next button (added so the flow works without swiping).
 */
export function OnboardingPage() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollX = useSharedValue(0);

  // Card is as large as the screen allows while leaving room for text and the button.
  const cardHeight = Math.min((width - 48) / SLIDE_CARD_ASPECT, height * 0.46);
  const isLast = index === ONBOARDING_SLIDES.length - 1;

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  useAnimatedReaction(
    () => Math.round(scrollX.value / width),
    (current, previous) => {
      if (current !== previous) scheduleOnRN(setIndex, current);
    },
    [width]
  );

  const goToGetStarted = () => router.push(ROUTES.getStarted);

  const next = () => {
    if (isLast) {
      goToGetStarted();
      return;
    }
    scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true });
  };

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}>
      <View style={{ height: TOP_BAR }} className="flex-row items-center justify-end px-4">
        <Button variant="ghost" size="sm" onPress={goToGetStarted} accessibilityLabel="Skip onboarding">
          <Text>Skip</Text>
        </Button>
      </View>

      <View className="flex-1">
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}>
          {ONBOARDING_SLIDES.map((slide) => (
            <OnboardingSlide key={slide.key} slide={slide} width={width} cardHeight={cardHeight} />
          ))}
        </Animated.ScrollView>

        <View
          pointerEvents="none"
          className="absolute left-0 right-0 justify-center"
          style={{ top: cardHeight, height: SLIDE_DOTS_SPACE }}>
          <PagerDots count={ONBOARDING_SLIDES.length} scrollX={scrollX} pageWidth={width} />
        </View>
      </View>

      <View className="w-full max-w-md self-center px-6">
        <Button onPress={next}>
          <Text>{isLast ? 'Continue' : 'Next'}</Text>
        </Button>
      </View>
    </View>
  );
}
