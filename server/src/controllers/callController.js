import { asyncHandler } from '../utils/asyncHandler.js';
import { Call } from '../models/Call.js';
import { AppError } from '../utils/AppError.js';
import { publicUser } from '../utils/serialize.js';
import { buildIceServers } from '../config/ice.js';
import { env } from '../config/env.js';

const serialize = (c, meId) => ({
  id: String(c._id),
  callType: c.callType,
  status: c.status,
  direction: String(c.caller._id ?? c.caller) === String(meId) ? 'outgoing' : 'incoming',
  caller: c.caller.username ? publicUser(c.caller) : null,
  participants: c.participants.map((p) => ({ user: p.user.username ? publicUser(p.user) : null, status: p.status })),
  startedAt: c.startedAt, endedAt: c.endedAt, createdAt: c.createdAt,
});

const populateCall = (q) => q.populate('caller', 'name username profilePicture settings').populate('participants.user', 'name username profilePicture settings');

export const iceConfig = asyncHandler(async (req, res) =>
  res.json({ success: true, iceServers: buildIceServers(req.user._id), maxParticipants: env.MAX_GROUP_PARTICIPANTS }));

export const history = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const filter = { 'participants.user': req.user._id };
  const [calls, total] = await Promise.all([
    populateCall(Call.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Call.countDocuments(filter),
  ]);
  res.json({ success: true, calls: calls.map((c) => serialize(c, req.user._id)), total, page, hasMore: page * limit < total });
});

export const getOne = asyncHandler(async (req, res) => {
  const call = await populateCall(Call.findOne({ _id: req.params.callId, 'participants.user': req.user._id }));
  if (!call) throw new AppError(404, 'Call not found.', 'NOT_FOUND');
  res.json({ success: true, call: serialize(call, req.user._id) });
});
