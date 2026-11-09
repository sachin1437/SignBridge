import { User } from '../models/User.js';
import { emitToUser } from './io.js';
import { publicUser } from '../utils/serialize.js';

const connections = new Map(); // userId -> Set<socketId>

export const isOnline = (userId) => (connections.get(String(userId))?.size ?? 0) > 0;
export const onlineIds = () => new Set(connections.keys());

async function broadcast(userId, online) {
  const user = await User.findById(userId).select('friends settings lastSeen name username profilePicture');
  if (!user) return;
  const payload = { userId: String(userId), online: publicUser(user, { online }).online, lastSeen: publicUser(user, { online }).lastSeen };
  for (const friendId of user.friends) emitToUser(String(friendId), 'presence:update', payload);
}

export async function userConnected(userId, socketId) {
  const id = String(userId);
  const set = connections.get(id) ?? new Set();
  const first = set.size === 0;
  set.add(socketId);
  connections.set(id, set);
  if (first) await broadcast(id, true);
}

/** Marks the user offline only when their last socket (tab/device) is gone. */
export async function userDisconnected(userId, socketId) {
  const id = String(userId);
  const set = connections.get(id);
  if (!set) return;
  set.delete(socketId);
  if (set.size > 0) return;
  connections.delete(id);
  await User.updateOne({ _id: id }, { lastSeen: new Date() });
  await broadcast(id, false);
}
