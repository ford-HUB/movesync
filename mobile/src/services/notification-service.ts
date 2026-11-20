import { MOCK_NOTIFICATIONS } from '@/mocks/notifications';
import { mockResponse } from '@/services/mock-latency';

export const notificationService = {
  getNotifications: () => mockResponse(MOCK_NOTIFICATIONS),
};
