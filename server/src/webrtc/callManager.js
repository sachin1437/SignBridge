/**
 * In-memory call state + persistence. Signaling only: media flows peer-to-peer over WebRTC.
 * State lives in this process; running several server instances needs a shared store
 * (e.g. Redis + the Socket.IO Redis adapter). See docs/architecture.md.
 */
import { Call } from '../models/Call.js';
import { env } from '../config/env.js';
import { emitToUser, emitToSocket } from '../sockets/io.js';
import { notify } from '../services/notificationService.js';

const calls = new Map();    // callId -> room
const userCall = new Map(); // userId -> callId (ringing or joined: the user is "busy")
const GRACE_MS = 10_000;

export const getCallIdFor = (userId) => userCall.get(String(userId));
export const isBusy = (userId) => userCall.has(String(userId));
export const getRoom = (callId) => calls.get(String(callId));

const statusFor = { missed: 'missed', rejected: 'rejected', cancelled: 'cancelled' };

function broadcast(room, event, payload, exceptUserId) {
  for (const [uid, sid] of room.participants) if (uid !== exceptUserId) emitToSocket(sid, event, payload);
}

export async function createCall({ caller, socketId, callType, invitees }) {
  const doc = await Call.create({
    caller: caller._id, callType,
    participants: [{ user: caller._id, status: 'joined', joinedAt: new Date() }, ...invitees.map((u) => ({ user: u._id }))],
  });
  const room = {
    id: String(doc._id), type: callType, callerId: String(caller._id), callerName: caller.name,
    participants: new Map([[String(caller._id), socketId]]), invited: new Set(), timers: new Map(), grace: new Map(),
  };
  calls.set(room.id, room);
  userCall.set(String(caller._id), room.id);
  ringUsers(room, invitees);
  return room;
}

export function ringUsers(room, users) {
  for (const u of users) {
    const id = String(u._id);
    room.invited.add(id);
    userCall.set(id, room.id);
    room.timers.set(id, setTimeout(() => onRingTimeout(room.id, id), env.CALL_RING_TIMEOUT_SEC * 1000));
  }
}

async function onRingTimeout(callId, userId) {
  const room = calls.get(callId);
  if (!room?.invited.has(userId)) return;
  releaseInvite(room, userId);
  emitToUser(userId, 'call:dismiss', { callId });
  broadcast(room, 'call:missed', { callId, userId });
  await Call.updateOne({ _id: callId, 'participants.user': userId }, { $set: { 'participants.$.status': 'missed' } });
  await notify({ recipient: userId, sender: room.callerId, type: 'missed_call', referenceId: callId, message: `You missed a call from ${room.callerName}.` });
  await endIfEmpty(room, 'missed');
}

function releaseInvite(room, userId) {
  clearTimeout(room.timers.get(userId));
  room.timers.delete(userId);
  room.invited.delete(userId);
  userCall.delete(userId);
}

async function endIfEmpty(room, reason) {
  if (room.participants.size <= 1 && room.invited.size === 0) await endCall(room.id, reason);
}

export async function acceptCall(callId, userId, socketId) {
  const room = calls.get(callId);
  if (!room || !room.invited.has(userId)) return null;
  if (room.participants.size >= env.MAX_GROUP_PARTICIPANTS) return { full: true };
  releaseInvite(room, userId);
  userCall.set(userId, room.id);
  const existing = [...room.participants.keys()];
  room.participants.set(userId, socketId);
  await Call.updateOne({ _id: callId, 'participants.user': userId }, { $set: { 'participants.$.status': 'joined', 'participants.$.joinedAt': new Date() } });
  await Call.updateOne({ _id: callId, status: 'ringing' }, { status: 'active', startedAt: new Date() });
  return { room, existing };
}

export async function rejectCall(callId, userId) {
  const room = calls.get(callId);
  if (!room?.invited.has(userId)) return false;
  releaseInvite(room, userId);
  await Call.updateOne({ _id: callId, 'participants.user': userId }, { $set: { 'participants.$.status': 'declined' } });
  broadcast(room, 'call:rejected', { callId, userId });
  if (room.type === 'one-to-one') await endCall(callId, 'rejected');
  else await endIfEmpty(room, 'rejected');
  return true;
}

export async function leaveCall(callId, userId) {
  const room = calls.get(callId);
  if (!room?.participants.has(userId)) return;
  clearTimeout(room.grace.get(userId));
  room.grace.delete(userId);
  room.participants.delete(userId);
  userCall.delete(userId);
  await Call.updateOne({ _id: callId, 'participants.user': userId }, { $set: { 'participants.$.status': 'left', 'participants.$.leftAt': new Date() } });
  broadcast(room, 'group:participant:left', { callId, userId });
  const callerAloneRinging = userId === room.callerId && room.participants.size === 0;
  if (room.type === 'one-to-one' || room.participants.size === 0 || callerAloneRinging) {
    await endCall(callId, room.participants.size === 0 && room.invited.size > 0 ? 'cancelled' : 'ended');
  } else await endIfEmpty(room, 'ended');
}

export async function endCall(callId, reason = 'ended') {
  const room = calls.get(callId);
  if (!room) return;
  calls.delete(callId);
  for (const t of [...room.timers.values(), ...room.grace.values()]) clearTimeout(t);
  for (const userId of room.invited) {
    userCall.delete(userId);
    emitToUser(userId, 'call:dismiss', { callId });
    if (reason === 'cancelled' || reason === 'missed') {
      await notify({ recipient: userId, sender: room.callerId, type: 'missed_call', referenceId: callId, message: `You missed a call from ${room.callerName}.` });
    }
  }
  for (const [userId, socketId] of room.participants) {
    userCall.delete(userId);
    emitToSocket(socketId, 'call:ended', { callId, reason });
  }
  await Call.updateOne({ _id: callId }, { status: statusFor[reason] ?? 'ended', endedAt: new Date() });
}

/** Called when a socket drops. Gives the client a short window to reconnect before leaving the call. */
export function handleSocketDisconnect(userId, socketId) {
  const callId = userCall.get(userId);
  const room = callId && calls.get(callId);
  if (!room || room.participants.get(userId) !== socketId) return;
  room.grace.set(userId, setTimeout(() => leaveCall(callId, userId), GRACE_MS));
}

export function rejoin(callId, userId, newSocketId) {
  const room = calls.get(callId);
  if (!room?.participants.has(userId)) return null;
  clearTimeout(room.grace.get(userId));
  room.grace.delete(userId);
  room.participants.set(userId, newSocketId);
  return [...room.participants.keys()].filter((id) => id !== userId);
}

export function relay(callId, fromUserId, toUserId, event, payload) {
  const room = calls.get(callId);
  const toSocket = room?.participants.get(toUserId);
  if (!room || !room.participants.has(fromUserId) || !toSocket) return false;
  emitToSocket(toSocket, event, { callId, from: fromUserId, ...payload });
  return true;
}
