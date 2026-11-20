import type { AppNotification } from '@/types/transit';

export const MOCK_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n-1',
    kind: 'approaching',
    title: 'Vehicle 04B is approaching',
    body: 'Arriving in 2 min at Mactan Market',
    minutesAgo: 0,
  },
  {
    id: 'n-2',
    kind: 'route_update',
    title: 'Route Update',
    body: 'Jeepney 17C is now on its way',
    minutesAgo: 5,
  },
  {
    id: 'n-3',
    kind: 'delay',
    title: 'Trip Delay',
    body: 'Bus 12 delayed by 3 min',
    minutesAgo: 12,
  },
  {
    id: 'n-4',
    kind: 'new_route',
    title: 'New Route Available',
    body: 'Route to Cordova is now active',
    minutesAgo: 60,
  },
];
