import { z } from 'zod';

import { LICENSE_TYPE_LABELS, VEHICLE_TYPE_LABELS } from '@/constants/driver-application';

const digits = (value: string) => value.replace(/\D/g, '');

/** PH mobile number without +63: 10 digits starting with 9 (e.g. 912 345 6789). */
export const phoneField = z
  .string()
  .refine((v) => /^9\d{9}$/.test(digits(v)), 'Enter a valid mobile number (9XX XXX XXXX)');

export const birthDateField = z
  .string()
  .regex(/^(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/(19|20)\d{2}$/, 'Use MM/DD/YYYY');

const emailField = z.string().trim().email('Enter a valid email address');
export const nameField = z.string().trim().min(2, 'Enter your full name');

export const PASSWORD_MIN_LENGTH = 15;

export const usernameField = z
  .string()
  .trim()
  .min(4, 'At least 4 characters')
  .max(64, 'At most 64 characters')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Use letters, numbers, - or _ only')
  .refine((v) => !/^\d+$/.test(v), 'Include at least one letter');

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your email or username'),
  password: z.string().min(1, 'Enter your password'),
});

export const otpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

export const forgotPasswordSchema = z.object({ email: emailField });

const genderField = z.string().min(1, 'Select your gender');

export const commuterPersonalSchema = z.object({
  fullName: nameField,
  username: usernameField,
  email: emailField,
  phone: phoneField,
  birthDate: birthDateField,
  gender: genderField,
});

export const commuterSsoProfileSchema = (requireUsername: boolean) =>
  z.object({
    username: requireUsername ? usernameField : z.string(),
    fullName: nameField,
    birthDate: birthDateField,
    gender: genderField,
  });

export const passwordSchema = z
  .object({
    password: z.string().min(PASSWORD_MIN_LENGTH, `At least ${PASSWORD_MIN_LENGTH} characters`),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((v) => v, 'Please accept the Terms and Privacy Policy'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const newPasswordSchema = z
  .object({
    password: z.string().min(PASSWORD_MIN_LENGTH, `At least ${PASSWORD_MIN_LENGTH} characters`),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const parseMmDdYyyy = (value: string) => {
  const [mm, dd, yyyy] = value.split('/').map(Number);
  return new Date(yyyy, mm - 1, dd);
};

export const licenseExpiryField = z
  .string()
  .regex(/^(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/20\d{2}$/, 'Use MM/DD/YYYY')
  .refine((v) => parseMmDdYyyy(v) >= startOfToday(), 'Your license has expired');

export const licenseNumberField = z
  .string()
  .trim()
  .regex(/^[A-Z]\d{2}-\d{2}-\d{6}$/i, 'Format: N01-23-456789');

export const addressField = z.string().trim().min(5, 'Enter your home address').max(200, 'At most 200 characters');

export const driverPersonalSchema = (resume: boolean) =>
  z.object({
    fullName: nameField,
    username: resume ? z.string() : usernameField,
    phone: phoneField,
    email: resume ? z.string() : emailField,
    birthDate: birthDateField,
    address: addressField,
    licenseNumber: licenseNumberField,
    licenseType: z.string().min(1, 'Select your license type'),
    licenseExpiry: licenseExpiryField,
  });

export const plateNumberField = z
  .string()
  .trim()
  .regex(/^[A-Z]{3}\s?\d{3,4}$/i, 'Format: ABC 1234');

export const capacityField = z
  .string()
  .refine((v) => /^\d+$/.test(v) && +v >= 4 && +v <= 60, 'Enter seats (4–60)');

export const driverVehicleSchema = z.object({
  vehicleType: z.string().min(1, 'Select a vehicle type'),
  plateNumber: plateNumberField,
  make: z.string().trim().min(2, 'Enter the vehicle make'),
  model: z.string().trim().min(1, 'Enter the vehicle model'),
  capacity: capacityField,
  experience: z.string().regex(/^(?:\d|[1-5]\d|60)?$/, 'Enter your years of driving experience (0-60)'),
  remarks: z
    .string()
    .trim()
    .max(500, 'Keep remarks under 500 characters')
    .refine((value) => value.length === 0 || value.length >= 2, 'Write at least 2 characters'),
});

export const GENDER_OPTIONS = ['Male', 'Female', 'Prefer not to say'];
export const LICENSE_TYPE_OPTIONS = Object.values(LICENSE_TYPE_LABELS);
export const VEHICLE_TYPE_OPTIONS = Object.values(VEHICLE_TYPE_LABELS);
