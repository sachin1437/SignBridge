import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter, otpLimiter } from '../middleware/rateLimit.js';
import { avatarUpload } from '../middleware/upload.js';
import * as S from '../validators/schemas.js';
import * as auth from '../controllers/authController.js';
import * as users from '../controllers/userController.js';
import * as friends from '../controllers/friendController.js';
import * as convos from '../controllers/conversationController.js';
import * as notifications from '../controllers/notificationController.js';
import * as calls from '../controllers/callController.js';

const idParam = (name) => z.object({ [name]: S.objectId });
const router = Router();

// ---- auth (public) ----
const a = Router();
a.post('/register', authLimiter, validate({ body: S.registerSchema }), auth.register);
a.post('/verify-otp', otpLimiter, validate({ body: S.verifyOtpSchema }), auth.verifyOtp);
a.post('/resend-otp', otpLimiter, validate({ body: S.resendOtpSchema }), auth.resendOtp);
a.post('/login', authLimiter, validate({ body: S.loginSchema }), auth.login);
a.post('/refresh', authLimiter, auth.refresh);
a.post('/logout', auth.logout);
a.post('/forgot-password', authLimiter, validate({ body: S.forgotPasswordSchema }), auth.forgotPassword);
a.post('/reset-password', otpLimiter, validate({ body: S.resetPasswordSchema }), auth.resetPassword);
a.get('/me', requireAuth, auth.me);
router.use('/auth', a);

// everything below needs a signed-in user
router.use(requireAuth);

const u = Router();
u.get('/search', validate({ query: S.searchSchema }), users.search);
u.patch('/profile', avatarUpload, validate({ body: S.updateProfileSchema }), users.updateProfile);
u.patch('/password', authLimiter, validate({ body: S.changePasswordSchema }), users.updatePassword);
u.patch('/settings', validate({ body: S.settingsSchema }), users.updateSettings);
u.post('/block/:userId', validate({ params: idParam('userId') }), users.blockUser);
u.delete('/block/:userId', validate({ params: idParam('userId') }), users.unblockUser);
u.get('/:username', validate({ params: z.object({ username: S.username }) }), users.getProfile);
router.use('/users', u);

const f = Router();
f.get('/', friends.list);
f.get('/requests/received', validate({ query: S.paginationSchema }), friends.received);
f.get('/requests/sent', validate({ query: S.paginationSchema }), friends.sent);
f.post('/request/:userId', validate({ params: idParam('userId') }), friends.sendRequest);
f.patch('/requests/:requestId/accept', validate({ params: idParam('requestId') }), friends.accept);
f.patch('/requests/:requestId/reject', validate({ params: idParam('requestId') }), friends.reject);
f.delete('/requests/:requestId/cancel', validate({ params: idParam('requestId') }), friends.cancel);
f.delete('/:friendId', validate({ params: idParam('friendId') }), friends.remove);
router.use('/friends', f);

const c = Router();
c.get('/', convos.list);
c.get('/unread-count', convos.unreadCount);
c.post('/', validate({ body: S.createConversationSchema }), convos.create);
c.get('/:conversationId', validate({ params: idParam('conversationId') }), convos.getOne);
c.get('/:conversationId/messages', validate({ params: idParam('conversationId'), query: S.messagesQuerySchema }), convos.listMessages);
c.post('/:conversationId/messages', validate({ params: idParam('conversationId'), body: S.sendMessageSchema }), convos.send);
c.patch('/:conversationId/read', validate({ params: idParam('conversationId') }), convos.markRead);
router.use('/conversations', c);

const n = Router();
n.get('/', validate({ query: S.paginationSchema }), notifications.list);
n.patch('/read-all', notifications.markAllRead);
n.patch('/:notificationId/read', validate({ params: idParam('notificationId') }), notifications.markRead);
router.use('/notifications', n);

// Calls are started over Socket.IO (they need presence + acks); REST serves config and history.
const k = Router();
k.get('/ice-config', calls.iceConfig);
k.get('/history', validate({ query: S.paginationSchema }), calls.history);
k.get('/:callId', validate({ params: idParam('callId') }), calls.getOne);
router.use('/calls', k);

export default router;
