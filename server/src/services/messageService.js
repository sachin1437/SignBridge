import mongoose from 'mongoose';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { pairKey, publicUser } from '../utils/serialize.js';
import { emitToUser } from '../sockets/io.js';
import { isOnline } from '../sockets/presence.js';

const serializeMessage = (m) => ({
  id: String(m._id), conversationId: String(m.conversation), sender: String(m.sender), content: m.content,
  messageType: m.messageType, readBy: m.readBy.map(String), clientMsgId: m.clientMsgId || null, createdAt: m.createdAt,
});

async function loadMemberConversation(userId, conversationId) {
  const convo = await Conversation.findById(conversationId);
  if (!convo || !convo.participants.some((p) => String(p) === String(userId))) {
    throw new AppError(404, 'Conversation not found.', 'NOT_FOUND'); // same answer for "missing" and "not yours"
  }
  return convo;
}
const otherParticipant = (convo, userId) => convo.participants.find((p) => String(p) !== String(userId));

async function assertCanChat(userId, otherId) {
  const me = await User.findById(userId).select('friends blockedUsers');
  const other = await User.findById(otherId).select('blockedUsers');
  const friends = me?.friends.some((f) => String(f) === String(otherId));
  const blocked = other?.blockedUsers.some((b) => String(b) === String(userId)) || me?.blockedUsers.some((b) => String(b) === String(otherId));
  if (!friends || blocked) throw new AppError(403, 'You can only message your friends.', 'NOT_FRIENDS');
}

export async function findOrCreateConversation(me, friendId) {
  await assertCanChat(me._id, friendId);
  const key = pairKey(me._id, friendId);
  let convo = await Conversation.findOne({ participantsKey: key });
  if (!convo) {
    try {
      convo = await Conversation.create({ participants: [me._id, friendId], participantsKey: key });
    } catch (err) {
      if (err.code !== 11000) throw err;
      convo = await Conversation.findOne({ participantsKey: key });
    }
  }
  return convo;
}

export async function listConversations(userId) {
  const uid = new mongoose.Types.ObjectId(userId);
  const convos = await Conversation.find({ participants: uid, latestMessage: { $exists: true } })
    .sort({ updatedAt: -1 }).limit(100)
    .populate('participants', 'name username profilePicture lastSeen settings')
    .populate('latestMessage');
  const unread = await Message.aggregate([
    { $match: { conversation: { $in: convos.map((c) => c._id) }, sender: { $ne: uid }, readBy: { $ne: uid } } },
    { $group: { _id: '$conversation', count: { $sum: 1 } } },
  ]);
  const unreadMap = new Map(unread.map((u) => [String(u._id), u.count]));
  return convos.map((c) => {
    const other = c.participants.find((p) => String(p._id) !== String(userId));
    return {
      id: String(c._id),
      user: publicUser(other, { online: isOnline(other._id) }),
      latestMessage: c.latestMessage ? serializeMessage(c.latestMessage) : null,
      unreadCount: unreadMap.get(String(c._id)) ?? 0,
      updatedAt: c.updatedAt,
    };
  });
}

export async function totalUnread(userId) {
  const uid = new mongoose.Types.ObjectId(userId);
  const convoIds = await Conversation.find({ participants: uid }).distinct('_id');
  return Message.countDocuments({ conversation: { $in: convoIds }, sender: { $ne: uid }, readBy: { $ne: uid } });
}

export async function getConversation(userId, conversationId) {
  const convo = await loadMemberConversation(userId, conversationId);
  const other = await User.findById(otherParticipant(convo, userId)).select('name username profilePicture lastSeen settings');
  return { id: String(convo._id), user: publicUser(other, { online: isOnline(other._id) }) };
}

export async function listMessages(userId, conversationId, { before, limit }) {
  await loadMemberConversation(userId, conversationId);
  const filter = { conversation: conversationId, ...(before ? { _id: { $lt: before } } : {}) };
  const docs = await Message.find(filter).sort({ _id: -1 }).limit(limit + 1);
  const hasMore = docs.length > limit;
  const page = docs.slice(0, limit).reverse(); // oldest -> newest for display
  return { messages: page.map(serializeMessage), hasMore, nextCursor: hasMore ? String(page[0]._id) : null };
}

export async function sendMessage(userId, conversationId, { content, clientMsgId }) {
  const convo = await loadMemberConversation(userId, conversationId);
  const otherId = otherParticipant(convo, userId);
  await assertCanChat(userId, otherId);

  let message;
  let duplicate = false;
  try {
    message = await Message.create({ conversation: convo._id, sender: userId, content, clientMsgId, readBy: [userId] });
  } catch (err) {
    if (err.code === 11000 && clientMsgId) {
      message = await Message.findOne({ sender: userId, clientMsgId });
      duplicate = true;
    } else throw err;
  }
  const payload = serializeMessage(message);
  if (!duplicate) {
    await Conversation.updateOne({ _id: convo._id }, { latestMessage: message._id, updatedAt: new Date() });
    emitToUser(String(otherId), 'message:new', payload);
    emitToUser(String(userId), 'message:new', payload); // the sender's other tabs/devices
    if (isOnline(otherId)) emitToUser(String(userId), 'message:delivered', { conversationId: payload.conversationId, messageId: payload.id });
  }
  return { message: payload, duplicate };
}

export async function markRead(userId, conversationId) {
  const convo = await loadMemberConversation(userId, conversationId);
  const res = await Message.updateMany(
    { conversation: convo._id, sender: { $ne: userId }, readBy: { $ne: userId } },
    { $addToSet: { readBy: userId } }
  );
  if (res.modifiedCount > 0) {
    emitToUser(String(otherParticipant(convo, userId)), 'message:read', { conversationId: String(convo._id), readerId: String(userId) });
    emitToUser(String(userId), 'message:read', { conversationId: String(convo._id), readerId: String(userId) });
  }
  return { updated: res.modifiedCount };
}
