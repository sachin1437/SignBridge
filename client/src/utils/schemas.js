import { z } from 'zod';

export const usernameRule = z.string().trim().toLowerCase().min(3, 'At least 3 characters').max(20, 'At most 20 characters').regex(/^[a-z0-9_.]+$/, 'Use letters, numbers, dots and underscores only');
export const passwordRule = z.string().min(8, 'At least 8 characters').max(64, 'At most 64 characters').regex(/[a-z]/, 'Include a lowercase letter').regex(/[A-Z]/, 'Include an uppercase letter').regex(/\d/, 'Include a number');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(60),
  username: usernameRule,
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: passwordRule,
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const loginSchema = z.object({ identifier: z.string().trim().min(3, 'Enter your email or username'), password: z.string().min(1, 'Enter your password') });
export const otpSchema = z.object({ otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') });
export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email('Enter a valid email address') });
export const resetSchema = z.object({ otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'), newPassword: passwordRule, confirmPassword: z.string() })
  .refine((d) => d.newPassword === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });
export const profileSchema = z.object({ name: z.string().trim().min(2, 'Enter your name').max(60), username: usernameRule, bio: z.string().trim().max(200, 'At most 200 characters') });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: passwordRule, confirmPassword: z.string() })
  .refine((d) => d.newPassword === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });
