import { asyncHandler } from '../utils/asyncHandler.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { listNotifications, unreadCount } from '../services/notificationService.js';
import { emitToUser } from '../sockets/io.js';

export const list = asyncHandler(async (req, res) => res.json({ success: true, ...(await listNotifications(req.user._id, req.query)) }));

export const markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.notificationId, recipient: req.user._id }, { isRead: true });
  if (!n) throw new AppError(404, 'Notification not found.', 'NOT_FOUND');
  emitToUser(String(req.user._id), 'notification:read', { id: req.params.notificationId });
  res.json({ success: true, unread: await unreadCount(req.user._id) });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
  emitToUser(String(req.user._id), 'notification:read', { all: true });
  res.json({ success: true, unread: 0 });
});
