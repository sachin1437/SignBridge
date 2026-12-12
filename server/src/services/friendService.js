import { User } from '../models/User.js';
import { FriendRequest } from '../models/FriendRequest.js';
import { AppError } from '../utils/AppError.js';
import { pairKey, publicUser } from '../utils/serialize.js';
import { runInTransaction } from '../config/db.js';
import { notify } from './notificationService.js';
import { emitToUser } from '../sockets/io.js';
import { isOnline } from '../sockets/presence.js';

/** Relationship of `me` to each user id: none | friends | request_sent | request_received. */
export async function getRelationships(me, userIds) {
  const friendSet = new Set(me.friends.map(String));
  const keys = userIds.map((id) => pairKey(me._id, id));
  const requests = await FriendRequest.find({ pairKey: { $in: keys }, status: 'pending' }).lean();
  const byKey = new Map(requests.map((r) => [r.pairKey, r]));
  const result = new Map();
  for (const id of userIds.map(String)) {
    if (friendSet.has(id)) { result.set(id, { status: 'friends' }); continue; }
    const req = byKey.get(pairKey(me._id, id));
    if (!req) result.set(id, { status: 'none' });
    else result.set(id, { status: String(req.sender) === String(me._id) ? 'request_sent' : 'request_received', requestId: String(req._id) });
  }
  return result;
}

export async function sendRequest(me, receiverId) {
  if (String(me._id) === String(receiverId)) throw new AppError(400, 'You cannot send a request to yourself.', 'SELF_REQUEST');
  const receiver = await User.findById(receiverId).select('blockedUsers name username profilePicture settings');
  if (!receiver) throw new AppError(404, 'User not found.', 'NOT_FOUND');
  const blocked = receiver.blockedUsers.some((id) => String(id) === String(me._id)) || me.blockedUsers.some((id) => String(id) === String(receiverId));
  if (blocked) throw new AppError(403, 'You cannot send a request to this user.', 'BLOCKED');
  if (me.friends.some((id) => String(id) === String(receiverId))) throw new AppError(409, 'You are already friends.', 'ALREADY_FRIENDS');

  const key = pairKey(me._id, receiverId);
  const existing = await FriendRequest.findOne({ pairKey: key });
  if (existing) {
    const theirs = String(existing.sender) !== String(me._id);
    throw new AppError(409, theirs ? 'This person already sent you a request. Accept it from Friend Requests.' : 'Request already sent.', theirs ? 'REQUEST_RECEIVED' : 'REQUEST_EXISTS');
  }
  let request;
  try {
    request = await FriendRequest.create({ sender: me._id, receiver: receiverId, pairKey: key });
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, 'Request already exists.', 'REQUEST_EXISTS');
    throw err;
  }
  const payload = { id: String(request._id), sender: publicUser(me, { online: true }), createdAt: request.createdAt };
  emitToUser(String(receiverId), 'friend:request', payload);
  await notify({ recipient: receiverId, sender: me._id, type: 'friend_request', referenceId: request._id, message: `${me.name} (@${me.username}) sent you a friend request.` });
  return { id: String(request._id), status: 'pending' };
}

export async function acceptRequest(me, requestId) {
  const request = await FriendRequest.findOne({ _id: requestId, receiver: me._id, status: 'pending' });
  if (!request) throw new AppError(404, 'Request not found or already handled.', 'NOT_FOUND');
  await runInTransaction(async (session) => {
    const opts = session ? { session } : {};
    request.status = 'accepted';
    await request.save(opts);
    await User.updateOne({ _id: request.sender }, { $addToSet: { friends: request.receiver } }, opts);
    await User.updateOne({ _id: request.receiver }, { $addToSet: { friends: request.sender } }, opts);
  });
  const payload = { requestId: String(request._id), user: publicUser(me, { online: true }) };
  emitToUser(String(request.sender), 'friend:accepted', payload);
  await notify({ recipient: request.sender, sender: me._id, type: 'friend_accepted', referenceId: request._id, message: `${me.name} (@${me.username}) accepted your friend request.` });
  return { status: 'accepted' };
}

// Policy: rejecting deletes the request silently (the sender is not notified) so they can't be pressured
// and the pair can request again later.
export async function rejectRequest(me, requestId) {
  const removed = await FriendRequest.findOneAndDelete({ _id: requestId, receiver: me._id, status: 'pending' });
  if (!removed) throw new AppError(404, 'Request not found or already handled.', 'NOT_FOUND');
  emitToUser(String(me._id), 'friend:rejected', { requestId: String(removed._id) }); // keeps this user's other tabs in sync
  return { status: 'rejected' };
}

export async function cancelRequest(me, requestId) {
  const removed = await FriendRequest.findOneAndDelete({ _id: requestId, sender: me._id, status: 'pending' });
  if (!removed) throw new AppError(404, 'Request not found or already handled.', 'NOT_FOUND');
  emitToUser(String(removed.receiver), 'friend:cancelled', { requestId: String(removed._id) });
  return { status: 'cancelled' };
}

export async function listRequests(me, direction, { page, limit }) {
  const filter = direction === 'received' ? { receiver: me._id, status: 'pending' } : { sender: me._id, status: 'pending' };
  const populateField = direction === 'received' ? 'sender' : 'receiver';
  const [items, total] = await Promise.all([
    FriendRequest.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate(populateField, 'name username profilePicture bio lastSeen settings'),
    FriendRequest.countDocuments(filter),
  ]);
  return {
    items: items.map((r) => ({ id: String(r._id), createdAt: r.createdAt, user: publicUser(r[populateField], { online: isOnline(r[populateField]._id) }) })),
    total, page, hasMore: page * limit < total,
  };
}

export async function listFriends(me) {
  const user = await User.findById(me._id).populate('friends', 'name username profilePicture bio lastSeen settings');
  return user.friends.map((f) => publicUser(f, { online: isOnline(f._id) }));
}

export async function removeFriend(me, friendId) {
  if (!me.friends.some((id) => String(id) === String(friendId))) throw new AppError(404, 'This person is not in your friends list.', 'NOT_FOUND');
  await runInTransaction(async (session) => {
    const opts = session ? { session } : {};
    await User.updateOne({ _id: me._id }, { $pull: { friends: friendId } }, opts);
    await User.updateOne({ _id: friendId }, { $pull: { friends: me._id } }, opts);
    await FriendRequest.deleteOne({ pairKey: pairKey(me._id, friendId) }, opts);
  });
  emitToUser(String(friendId), 'friend:removed', { userId: String(me._id) });
  emitToUser(String(me._id), 'friend:removed', { userId: String(friendId) });
}

export const areFriends = (me, otherId) => me.friends.some((id) => String(id) === String(otherId));
