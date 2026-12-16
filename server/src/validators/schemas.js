import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const name = z.string().trim().min(2, 'Name must be at least 2 characters').max(60);
export const username = z
  .string().trim().toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(20, 'Username must be at most 20 characters')
  .regex(/^[a-z0-9_.]+$/, 'Use only letters, numbers, dots and underscores');
const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);

// bcrypt only uses the first 72 bytes, so cap the length instead of silently truncating.
export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(64, 'Password must be at most 64 characters')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/\d/, 'Include a number');

const otp = z.string().regex(/^\d{6}$/, 'Enter the 6-digit code');

export const registerSchema = z
  .object({ name, username, email, password, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const verifyOtpSchema = z.object({ email, otp });
export const resendOtpSchema = z.object({ email });
export const loginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(3).max(254),
  password: z.string().min(1).max(200),
});
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ email, otp, newPassword: password });

export const searchSchema = z.object({
  q: z.string().trim().toLowerCase().min(1).max(20),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(30).default(12),
});

export const updateProfileSchema = z.object({
  name: name.optional(),
  username: username.optional(),
  bio: z.string().trim().max(200).optional(),
  removeAvatar: z.enum(['true', 'false']).optional(),
});

export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(200), newPassword: password });
export const settingsSchema = z.object({
  showOnlineStatus: z.boolean().optional(),
  showLastSeen: z.boolean().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const messagesQuerySchema = z.object({
  before: objectId.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  clientMsgId: z.string().min(8).max(64).optional(),
});

export const createConversationSchema = z.object({ friendId: objectId });

// ---- socket payloads ----
export const sockSendMessage = sendMessageSchema.extend({ conversationId: objectId });
export const sockConversation = z.object({ conversationId: objectId });
export const sockInvite = z.object({
  calleeIds: z.array(objectId).min(1).max(7),
  callType: z.enum(['one-to-one', 'group']),
});
export const sockCall = z.object({ callId: objectId });
export const sockCaption = z.object({ callId: objectId, text: z.string().trim().min(1).max(120) });
export const sockGroupInvite = z.object({ callId: objectId, userIds: z.array(objectId).min(1).max(7) });
export const sockSdp = z.object({ callId: objectId, to: objectId, sdp: z.string().min(1).max(30000) });
export const sockCandidate = z.object({
  callId: objectId,
  to: objectId,
  candidate: z.object({
    candidate: z.string().max(2000),
    sdpMid: z.string().max(100).nullable().optional(),
    sdpMLineIndex: z.number().int().nullable().optional(),
    usernameFragment: z.string().max(100).nullable().optional(),
  }),
});