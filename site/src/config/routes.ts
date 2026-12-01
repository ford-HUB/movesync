export const ROUTES = {
  signIn: "/sign-in",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  dashboard: "/dashboard",
  applications: "/applications",
  application: (id: string) => `/applications/${id}`,
  vehicleRequests: "/vehicle-requests",
  drivers: "/drivers",
  driver: (id: string) => `/drivers/${id}`,
  vehicles: "/vehicles",
  vehicle: (id: string) => `/vehicles/${id}`,
  subscriptions: "/subscriptions",
  routes: "/routes",
  route: (id: string) => `/routes/${id}`,
  liveFleet: "/live-fleet",
  trips: "/trips",
  trip: (id: string) => `/trips/${id}`,
  analytics: "/analytics",
  settings: "/settings",
} as const;

export const PUBLIC_AUTH_ROUTES = [ROUTES.signIn, ROUTES.forgotPassword, ROUTES.resetPassword];
