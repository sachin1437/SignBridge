import { asyncHandler } from '../utils/asyncHandler.js';
import * as messages from '../services/messageService.js';

export const list = asyncHandler(async (req, res) => res.json({ success: true, conversations: await messages.listConversations(req.user._id) }));
export const unreadCount = asyncHandler(async (req, res) => res.json({ success: true, count: await messages.totalUnread(req.user._id) }));
export const create = asyncHandler(async (req, res) => {
  const convo = await messages.findOrCreateConversation(req.user, req.body.friendId);
  res.status(201).json({ success: true, conversation: await messages.getConversation(req.user._id, convo._id) });
});
export const getOne = asyncHandler(async (req, res) => res.json({ success: true, conversation: await messages.getConversation(req.user._id, req.params.conversationId) }));
export const listMessages = asyncHandler(async (req, res) => res.json({ success: true, ...(await messages.listMessages(req.user._id, req.params.conversationId, req.query)) }));
export const send = asyncHandler(async (req, res) => {
  const { message, duplicate } = await messages.sendMessage(req.user._id, req.params.conversationId, req.body);
  res.status(duplicate ? 200 : 201).json({ success: true, message });
});
export const markRead = asyncHandler(async (req, res) => res.json({ success: true, ...(await messages.markRead(req.user._id, req.params.conversationId)) }));
