import { z } from 'zod';

const digits = (value: string) => value.replace(/\D/g, '');

/** PH mobile number without +63: 10 digits starting with 9 (e.g. 912 345 6789). */
export const phoneField = z
  .string()
  .refine((v) => /^9\d{9}$/.test(digits(v)), 'Enter a valid mobile number (9XX XXX XXXX)');

export const birthDateField = z
  .string()
  .regex(/^(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/(19|20)\d{2}$/, 'Use MM/DD/YYYY');

const emailField = z.string().trim().email('Enter a valid email address');
const nameField = z.string().trim().min(2, 'Enter your full name');

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const phoneSignInSchema = z.object({ phone: phoneField });

export const otpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

export const forgotPasswordSchema = z.object({ email: emailField });

export const commuterPersonalSchema = z.object({
  fullName: nameField,
  email: emailField,
  phone: phoneField,
  birthDate: birthDateField,
  gender: z.string().min(1, 'Select your gender'),
});

export const passwordSchema = z
  .object({
    password: z.string().min(8, 'At least 8 characters'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((v) => v, 'Please accept the Terms and Privacy Policy'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const driverPersonalSchema = z.object({
  fullName: nameField,
  phone: phoneField,
  email: emailField,
  birthDate: birthDateField,
  licenseNumber: z
    .string()
    .trim()
    .regex(/^[A-Z]\d{2}-\d{2}-\d{6}$/i, 'Format: N01-23-456789'),
  licenseType: z.string().min(1, 'Select your license type'),
});

export const driverVehicleSchema = z.object({
  vehicleType: z.string().min(1, 'Select a vehicle type'),
  plateNumber: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}\s?\d{3,4}$/i, 'Format: ABC 1234'),
  model: z.string().trim().min(2, 'Enter the vehicle model'),
  capacity: z
    .string()
    .refine((v) => /^\d+$/.test(v) && +v >= 4 && +v <= 60, 'Enter seats (4–60)'),
});

export const GENDER_OPTIONS = ['Male', 'Female', 'Prefer not to say'];
export const LICENSE_TYPE_OPTIONS = ['Professional', 'Non-Professional'];
export const VEHICLE_TYPE_OPTIONS = ['Jeepney', 'Modern Jeepney', 'Bus', 'UV Express'];
