import { asyncHandler } from '../utils/asyncHandler.js';
import * as friends from '../services/friendService.js';

export const sendRequest = asyncHandler(async (req, res) => res.status(201).json({ success: true, request: await friends.sendRequest(req.user, req.params.userId) }));
export const received = asyncHandler(async (req, res) => res.json({ success: true, ...(await friends.listRequests(req.user, 'received', req.query)) }));
export const sent = asyncHandler(async (req, res) => res.json({ success: true, ...(await friends.listRequests(req.user, 'sent', req.query)) }));
export const accept = asyncHandler(async (req, res) => res.json({ success: true, ...(await friends.acceptRequest(req.user, req.params.requestId)) }));
export const reject = asyncHandler(async (req, res) => res.json({ success: true, ...(await friends.rejectRequest(req.user, req.params.requestId)) }));
export const cancel = asyncHandler(async (req, res) => res.json({ success: true, ...(await friends.cancelRequest(req.user, req.params.requestId)) }));
export const list = asyncHandler(async (req, res) => res.json({ success: true, friends: await friends.listFriends(req.user) }));
export const remove = asyncHandler(async (req, res) => {
  await friends.removeFriend(req.user, req.params.friendId);
  res.json({ success: true });
});
