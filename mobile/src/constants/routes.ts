import type { Href } from 'expo-router';

import type { UserRole } from '@/types/user';

export const ROUTES = {
  splash: '/',
  // first launch
  welcome: '/welcome',
  onboarding: '/onboarding',
  getStarted: '/get-started',
  // auth
  entry: '/entry',
  login: '/login',
  phoneSignIn: '/phone-sign-in',
  verifyOtp: '/verify-otp',
  forgotPassword: '/forgot-password',
  createAccount: '/create-account',
  commuterPersonal: '/register/commuter',
  commuterPassword: '/register/commuter-password',
  commuterVerify: '/register/commuter-verify',
  accountCreated: '/register/account-created',
  driverPersonal: '/register/driver',
  driverRegDocuments: '/register/driver-documents',
  driverRegVehicle: '/register/driver-vehicle',
  registrationSubmitted: '/register/submitted',
  // commuter app
  commuterHome: '/commuter/home',
  commuterMap: '/commuter/map',
  commuterRoutes: '/commuter/routes',
  commuterProfile: '/commuter/profile',
  commuterSearch: '/commuter/search',
  commuterNearbyStops: '/commuter/nearby-stops',
  commuterNotifications: '/commuter/notifications',
  commuterSettings: '/commuter/settings',
  commuterEditProfile: '/commuter/edit-profile',
  commuterChangePassword: '/commuter/change-password',
  commuterHelp: '/commuter/help',
  commuterAbout: '/commuter/about',
  commuterSavedPlaces: '/commuter/saved-places',
  commuterPlanResults: '/commuter/plan/results',
  // driver app
  driverHome: '/driver/home',
  driverTrips: '/driver/trips',
  driverVehicle: '/driver/vehicle',
  driverProfile: '/driver/profile',
  driverStartTrip: '/driver/start-trip',
  driverOngoingTrip: '/driver/ongoing-trip',
  driverEndTrip: '/driver/end-trip',
  driverTripCompleted: '/driver/trip-completed',
  driverRegistrationStatus: '/driver/registration-status',
  driverDocuments: '/driver/documents',
  driverInformation: '/driver/information',
  driverAssignedRoute: '/driver/assigned-route',
  driverSettings: '/driver/settings',
  driverEditProfile: '/driver/edit-profile',
  driverChangePassword: '/driver/change-password',
  driverHelp: '/driver/help',
  driverAbout: '/driver/about',
} as const satisfies Record<string, Href>;

/** Routes with params. */
export const routeTo = {
  vehicle: (id: string): Href => ({ pathname: '/commuter/vehicle/[id]/details', params: { id } }),
  vehicleRoute: (id: string): Href => ({ pathname: '/commuter/vehicle/[id]/route', params: { id } }),
  vehicleOccupancy: (id: string): Href => ({
    pathname: '/commuter/vehicle/[id]/occupancy',
    params: { id },
  }),
  tracking: (id: string): Href => ({ pathname: '/commuter/tracking/[id]', params: { id } }),
  tripDetails: (id: string): Href => ({ pathname: '/commuter/trip/[id]', params: { id } }),
  commuterSearch: (params: { type?: string; routeId?: string; q?: string } = {}): Href => ({
    pathname: '/commuter/search',
    params,
  }),
  /** `next: 'results'` = open trip results once a destination is set (else go back). */
  planPlace: (field: 'from' | 'to', next?: 'results'): Href => ({
    pathname: '/commuter/plan/place',
    params: next ? { field, next } : { field },
  }),
  planPick: (field: 'from' | 'to', next?: 'results'): Href => ({
    pathname: '/commuter/plan/pick',
    params: next ? { field, next } : { field },
  }),
  planTrip: (optionId: string): Href => ({ pathname: '/commuter/plan/trip/[id]', params: { id: optionId } }),
  transitRoute: (id: string): Href => ({ pathname: '/commuter/route/[id]', params: { id } }),
  driverTrip: (id: string): Href => ({ pathname: '/driver/trip/[id]', params: { id } }),
  verifyOtp: (phone: string): Href => ({ pathname: '/verify-otp', params: { phone } }),
};

/** Where a signed-in user of each role lands. */
export const HOME_BY_ROLE: Record<UserRole, Href> = {
  commuter: ROUTES.commuterHome,
  driver: ROUTES.driverHome,
};
