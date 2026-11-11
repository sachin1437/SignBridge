import { Notification } from '../models/Notification.js';
import { emitToUser } from '../sockets/io.js';
import { publicUser } from '../utils/serialize.js';

export async function notify({ recipient, sender, type, referenceId, message }) {
  const doc = await Notification.create({ recipient, sender, type, referenceId: referenceId ? String(referenceId) : undefined, message });
  const populated = await doc.populate('sender', 'name username profilePicture');
  const payload = serializeNotification(populated);
  emitToUser(String(recipient), 'notification:new', payload);
  return payload;
}

export const serializeNotification = (n) => ({
  id: String(n._id),
  type: n.type,
  message: n.message,
  referenceId: n.referenceId || null,
  isRead: n.isRead,
  createdAt: n.createdAt,
  sender: n.sender && n.sender.username ? publicUser(n.sender) : null,
});

export async function listNotifications(userId, { page, limit }) {
  const [items, total, unread] = await Promise.all([
    Notification.find({ recipient: userId }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate('sender', 'name username profilePicture settings'),
    Notification.countDocuments({ recipient: userId }),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);
  return { items: items.map(serializeNotification), total, unread, page, hasMore: page * limit < total };
}

export const unreadCount = (userId) => Notification.countDocuments({ recipient: userId, isRead: false });
