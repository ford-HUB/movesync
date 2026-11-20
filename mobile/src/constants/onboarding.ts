import { ILLUSTRATIONS } from '@/constants/illustrations';

/** Copy for the four first-launch slides (onboarding board, row 1). */
export const ONBOARDING_SLIDES = [
  {
    key: 'wait',
    image: ILLUSTRATIONS.personWithApp,
    title: 'Where should I wait?',
    body: 'Find the designated stop or appropriate boarding location and correct travel direction.',
  },
  {
    key: 'ride',
    image: ILLUSTRATIONS.appMarkMap,
    title: 'Where is my ride?',
    body: "See the vehicle's current location on the map in real time.",
  },
  {
    key: 'arrive',
    image: ILLUSTRATIONS.jeepWithEta,
    title: 'When will it arrive?',
    body: 'Check the estimated time of arrival (ETA) at your selected stop.',
  },
  {
    key: 'occupancy',
    image: ILLUSTRATIONS.vehicleInside,
    title: 'Can I still ride?',
    body: "Check the vehicle's occupancy status: Available, Nearly Full, or Full.",
  },
] as const;

export type OnboardingSlide = (typeof ONBOARDING_SLIDES)[number];

/** "Let's get started!" role options. Lucide has no steering wheel; CarFront stands in. */
export const ROLE_OPTIONS = [
  {
    role: 'commuter',
    title: "I'm a Commuter",
    description: 'Find and track public transportation.',
  },
  {
    role: 'driver',
    title: "I'm a Driver",
    description: 'Register, manage trips, and share your location.',
  },
] as const;
