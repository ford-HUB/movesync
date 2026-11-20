import type { UserProfile, UserRole } from '@/types/user';

export const MOCK_COMMUTER: UserProfile = {
  id: 'u-commuter-1',
  fullName: 'Juan Dela Cruz',
  email: 'juan@email.com',
  phone: '912 345 6789',
  role: 'commuter',
  birthDate: '05/14/1998',
  avatar: null,
  signInMethod: 'email',
};

export const MOCK_DRIVER: UserProfile = {
  id: 'u-driver-1',
  fullName: 'Cris Dyford',
  email: 'cris.d@email.com',
  phone: '917 222 0101',
  role: 'driver',
  birthDate: '02/09/1990',
  avatar: null,
  signInMethod: 'email',
};

export const MOCK_GOOGLE_EMAILS: Record<UserRole, string> = {
  commuter: 'juan.delacruz@gmail.com',
  driver: 'cris.d.driver@gmail.com',
};
