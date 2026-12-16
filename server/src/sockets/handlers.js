import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { User } from '../models/User.js';
import { publicUser } from '../utils/serialize.js';
import { emitToUser } from './io.js';
import { isOnline } from './presence.js';
import * as S from '../validators/schemas.js';
import * as messages from '../services/messageService.js';
import { notify } from '../services/notificationService.js';
import { env } from '../config/env.js';
import * as cm from '../webrtc/callManager.js';

/** Wraps a handler: validates the payload, converts errors to acks, never trusts client identity. */
const handle = (schema, fn) => async (payload, ack) => {
  const reply = typeof ack === 'function' ? ack : () => {};
  try {
    const data = schema ? schema.parse(payload ?? {}) : {};
    reply({ ok: true, ...((await fn(data)) ?? {}) });
  } catch (err) {
    if (err instanceof ZodError) return reply({ ok: false, code: 'VALIDATION_ERROR', message: err.issues[0].message });
    if (err instanceof AppError) return reply({ ok: false, code: err.code, message: err.message });
    console.error('socket handler error:', err);
    reply({ ok: false, code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.' });
  }
};

export function registerHandlers(socket) {
  const me = socket.data.user; // authenticated on the handshake; the only identity we ever use
  const myId = String(me._id);

  // ---------- messaging ----------
  socket.on('message:send', handle(S.sockSendMessage, async ({ conversationId, content, clientMsgId }) => {
    const { message, duplicate } = await messages.sendMessage(myId, conversationId, { content, clientMsgId });
    return { message, duplicate };
  }));
  socket.on('message:read', handle(S.sockConversation, async ({ conversationId }) => messages.markRead(myId, conversationId)));
  socket.on('typing', handle(S.sockConversation, async ({ conversationId }) => {
    const convo = await messages.getConversation(myId, conversationId);
    emitToUser(convo.user.id, 'typing', { conversationId, userId: myId });
  }));

  // ---------- calls ----------
  const invite = (forceGroup) => handle(S.sockInvite, async ({ calleeIds, callType }) => {
    const type = forceGroup ? 'group' : callType;
    if (type === 'one-to-one' && calleeIds.length !== 1) throw new AppError(400, 'A one-to-one call needs exactly one person.', 'BAD_REQUEST');
    if (cm.isBusy(myId)) throw new AppError(409, 'You are already in a call.', 'ALREADY_IN_CALL');
    const unique = [...new Set(calleeIds)].filter((id) => id !== myId);
    if (!unique.length) throw new AppError(400, 'Choose someone to call.', 'BAD_REQUEST');
    if (unique.length + 1 > env.MAX_GROUP_PARTICIPANTS) throw new AppError(400, `Group calls support up to ${env.MAX_GROUP_PARTICIPANTS} people.`, 'CALL_FULL');

    const fresh = await User.findById(myId).select('friends blockedUsers');
    const candidates = await User.find({ _id: { $in: unique } }).select('name username profilePicture settings lastSeen blockedUsers');
    const unavailable = [];
    const ring = [];
    for (const u of candidates) {
      const id = String(u._id);
      const friend = fresh.friends.some((f) => String(f) === id);
      const blocked = u.blockedUsers.some((b) => String(b) === myId);
      if (!friend || blocked) throw new AppError(403, 'You can only call your friends.', 'NOT_FRIENDS');
      if (!isOnline(id)) unavailable.push({ userId: id, reason: 'offline' });
      else if (cm.isBusy(id)) unavailable.push({ userId: id, reason: 'busy' });
      else ring.push(u);
    }
    if (candidates.length !== unique.length) throw new AppError(404, 'User not found.', 'NOT_FOUND');
    if (!ring.length) {
      const first = unavailable[0];
      if (first.reason === 'busy') emitToUser(myId, 'call:busy', { userId: first.userId });
      throw new AppError(409, type === 'one-to-one'
        ? (first.reason === 'busy' ? 'They are on another call.' : 'They are offline right now.')
        : 'No one you invited is available right now.', first.reason === 'busy' ? 'USER_BUSY' : 'USER_OFFLINE');
    }
    const room = await cm.createCall({ caller: me, socketId: socket.id, callType: type, invitees: ring });
    const callerPublic = publicUser(me, { online: true });
    for (const u of ring) {
      emitToUser(String(u._id), 'call:incoming', { callId: room.id, callType: type, caller: callerPublic, maxParticipants: env.MAX_GROUP_PARTICIPANTS });
      await notify({ recipient: u._id, sender: myId, type: type === 'group' ? 'group_call_invite' : 'incoming_call', referenceId: room.id,
        message: type === 'group' ? `${me.name} invited you to a group call.` : `${me.name} is calling you.` });
    }
    return { callId: room.id, callType: type, invited: ring.map((u) => publicUser(u, { online: true })), unavailable };
  });
  socket.on('call:invite', invite(false));
  socket.on('group:call:create', invite(true));

  const accept = handle(S.sockCall, async ({ callId }) => {
    const result = await cm.acceptCall(callId, myId, socket.id);
    if (!result) throw new AppError(410, 'This call has already ended.', 'CALL_GONE');
    if (result.full) throw new AppError(409, 'This call is full.', 'CALL_FULL');
    const { room, existing } = result;
    const users = await User.find({ _id: { $in: existing } }).select('name username profilePicture settings lastSeen');
    const joiner = publicUser(me, { online: true });
    for (const id of existing) cm.relay(callId, myId, id, 'group:participant:joined', { user: joiner });
    socket.to(`user:${myId}`).emit('call:dismiss', { callId }); // ring stops on this user's other tabs
    return { participants: users.map((u) => publicUser(u, { online: isOnline(u._id) })), callType: room.type };
  });
  socket.on('call:accept', accept);
  socket.on('group:call:join', accept);

  socket.on('call:reject', handle(S.sockCall, async ({ callId }) => { await cm.rejectCall(callId, myId); }));

  const leave = handle(S.sockCall, async ({ callId }) => { await cm.leaveCall(callId, myId); });
  socket.on('call:leave', leave);
  socket.on('group:call:leave', leave);
  socket.on('call:end', handle(S.sockCall, async ({ callId }) => {
    const room = cm.getRoom(callId);
    if (!room?.participants.has(myId)) return;
    if (room.type === 'group' && room.callerId !== myId) await cm.leaveCall(callId, myId);
    else if (room.type === 'group') await cm.endCall(callId, 'ended');
    else await cm.leaveCall(callId, myId);
  }));

  socket.on('group:call:invite', handle(S.sockGroupInvite, async ({ callId, userIds }) => {
    const room = cm.getRoom(callId);
    if (!room?.participants.has(myId)) throw new AppError(403, 'You are not in this call.', 'FORBIDDEN');
    if (room.type !== 'group') throw new AppError(400, 'Only group calls can add people.', 'BAD_REQUEST');
    const fresh = await User.findById(myId).select('friends');
    const targets = await User.find({ _id: { $in: userIds } }).select('name username profilePicture settings lastSeen blockedUsers');
    const ring = []; const unavailable = [];
    for (const u of targets) {
      const id = String(u._id);
      if (!fresh.friends.some((f) => String(f) === id) || u.blockedUsers.some((b) => String(b) === myId)) continue;
      if (room.participants.has(id) || room.invited.has(id)) continue;
      if (room.participants.size + room.invited.size + ring.length >= env.MAX_GROUP_PARTICIPANTS) { unavailable.push({ userId: id, reason: 'full' }); continue; }
      if (!isOnline(id)) unavailable.push({ userId: id, reason: 'offline' });
      else if (cm.isBusy(id)) unavailable.push({ userId: id, reason: 'busy' });
      else ring.push(u);
    }
    cm.ringUsers(room, ring);
    for (const u of ring) {
      emitToUser(String(u._id), 'call:incoming', { callId, callType: 'group', caller: publicUser(me, { online: true }), maxParticipants: env.MAX_GROUP_PARTICIPANTS });
      await notify({ recipient: u._id, sender: myId, type: 'group_call_invite', referenceId: callId, message: `${me.name} invited you to a group call.` });
    }
    return { invited: ring.map((u) => publicUser(u, { online: true })), unavailable };
  }));

  socket.on('call:rejoin', handle(S.sockCall, async ({ callId }) => {
    const peers = cm.rejoin(callId, myId, socket.id);
    if (!peers) throw new AppError(410, 'This call has ended.', 'CALL_GONE');
    return { peers };
  }));

  // ---------- WebRTC signaling (relay only; both ends must be in the same call) ----------
  const relayHandler = (schema, event, pick) => handle(schema, async (d) => {
    if (!cm.relay(d.callId, myId, d.to, event, pick(d))) throw new AppError(403, 'Not allowed in this call.', 'FORBIDDEN');
  });
  socket.on('webrtc:offer', relayHandler(S.sockSdp, 'webrtc:offer', (d) => ({ sdp: d.sdp })));
  socket.on('webrtc:answer', relayHandler(S.sockSdp, 'webrtc:answer', (d) => ({ sdp: d.sdp })));
  socket.on('webrtc:ice-candidate', relayHandler(S.sockCandidate, 'webrtc:ice-candidate', (d) => ({ candidate: d.candidate })));

  // ---------- sign recognition captions (text only; video never leaves the device) ----------
  socket.on('caption:send', handle(S.sockCaption, async ({ callId, text }) => {
    const room = cm.getRoom(callId);
    if (!room?.participants.has(myId)) return;
    for (const id of room.participants.keys()) {
      if (id !== myId) cm.relay(callId, myId, id, 'caption:recv', { text });
    }
  }));

  socket.on('disconnect', () => cm.handleSocketDisconnect(myId, socket.id));
}