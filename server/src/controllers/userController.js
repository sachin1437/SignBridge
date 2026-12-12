import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/User.js';
import { FriendRequest } from '../models/FriendRequest.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, pairKey, privateUser, publicUser } from '../utils/serialize.js';
import { getRelationships, removeFriend, areFriends } from '../services/friendService.js';
import { changePassword, createSession } from '../services/authService.js';
import { isOnline } from '../sockets/presence.js';
import { saveAvatar, deleteAvatar } from '../middleware/upload.js';

export const search = asyncHandler(async (req, res) => {
  const { q, page, limit } = req.query;
  // Prefix match on the lowercase, indexed username. Escaped so users cannot inject regex.
  const filter = { username: { $regex: `^${escapeRegex(q)}` }, _id: { $ne: req.user._id }, blockedUsers: { $ne: req.user._id } };
  const [users, total] = await Promise.all([
    User.find(filter).sort({ username: 1 }).skip((page - 1) * limit).limit(limit).select('name username profilePicture bio lastSeen settings'),
    User.countDocuments(filter),
  ]);
  const rel = await getRelationships(req.user, users.map((u) => u._id));
  res.json({
    success: true, total, page, hasMore: page * limit < total,
    users: users.map((u) => ({ ...publicUser(u, { online: isOnline(u._id) }), relationship: rel.get(String(u._id)) })),
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username.toLowerCase() }).select('name username profilePicture bio lastSeen settings blockedUsers createdAt');
  if (!user || user.blockedUsers.some((id) => String(id) === String(req.user._id))) throw new AppError(404, 'User not found.', 'NOT_FOUND');
  const rel = await getRelationships(req.user, [user._id]);
  res.json({ success: true, user: { ...publicUser(user, { online: isOnline(user._id) }), relationship: rel.get(String(user._id)) } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, username, bio, removeAvatar } = req.body;
  const user = await User.findById(req.user._id);
  if (name !== undefined) user.name = name;
  if (bio !== undefined) user.bio = bio;
  if (username !== undefined && username !== user.username) {
    if (await User.exists({ username, _id: { $ne: user._id } })) throw new AppError(409, 'This username is already taken.', 'USERNAME_TAKEN');
    user.username = username;
  }
  const oldAvatar = user.profilePicture;
  if (req.file) user.profilePicture = await saveAvatar(req.file);
  else if (removeAvatar === 'true') user.profilePicture = '';
  await user.save(); // a racing duplicate username still hits the unique index (handled as 409)
  if (oldAvatar && oldAvatar !== user.profilePicture) await deleteAvatar(oldAvatar);
  res.json({ success: true, user: privateUser(user) });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const user = await changePassword(req.user, req.body);
  await createSession(res, user, req); // keep this device signed in with fresh tokens
  res.json({ success: true, message: 'Password updated. Other devices were signed out.' });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  for (const key of ['showOnlineStatus', 'showLastSeen']) if (req.body[key] !== undefined) user.settings[key] = req.body[key];
  await user.save();
  res.json({ success: true, user: privateUser(user) });
});

export const blockUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (userId === String(req.user._id)) throw new AppError(400, 'You cannot block yourself.', 'SELF_BLOCK');
  if (!(await User.exists({ _id: userId }))) throw new AppError(404, 'User not found.', 'NOT_FOUND');
  if (areFriends(req.user, userId)) await removeFriend(req.user, userId);
  await FriendRequest.deleteOne({ pairKey: pairKey(req.user._id, userId) });
  await User.updateOne({ _id: req.user._id }, { $addToSet: { blockedUsers: userId } });
  res.json({ success: true });
});

export const unblockUser = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { blockedUsers: req.params.userId } });
  res.json({ success: true });
});
