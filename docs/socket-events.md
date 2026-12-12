# Socket.IO events

Connection: cookie-authenticated handshake; the server joins each socket to room `user:<id>`. Client events use acknowledgements: `{ok:true,...}` or `{ok:false, code, message}`. All payloads are validated with Zod; sender ids are never read from payloads.

## Presence (server → client)
`presence:update {userId, online, lastSeen}` to the user's friends. A user is offline only when their last socket disconnects. (Covers the logical `user:online`/`user:offline` events.)

## Friends and notifications (server → client)
`friend:request`, `friend:accepted`, `friend:rejected` (own tabs), `friend:cancelled`, `friend:removed`, `notification:new`, `notification:read`.

## Messaging
| Direction | Event | Payload |
|---|---|---|
| C→S | message:send | `{conversationId, content, clientMsgId}` ack `{message, duplicate}` |
| C→S | message:read | `{conversationId}` |
| C→S | typing | `{conversationId}` |
| S→C | message:new | message |
| S→C | message:delivered | `{conversationId, messageId}` (recipient online) |
| S→C | message:read | `{conversationId, readerId}` |
| S→C | typing | `{conversationId, userId}` |

## Calls
| Direction | Event | Notes |
|---|---|---|
| C→S | call:invite / group:call:create | `{calleeIds[], callType}` ack `{callId, invited[], unavailable[]}`. Friends only; offline/busy are reported. |
| S→C | call:incoming | `{callId, callType, caller, maxParticipants}` |
| C→S | call:accept / group:call:join | `{callId}` ack `{participants[], callType}`. **The joiner sends offers to everyone listed.** |
| S→C | group:participant:joined | `{callId, user}` to existing participants |
| C→S | call:reject | `{callId}` → S→C `call:rejected {callId,userId}` |
| C→S | call:leave / group:call:leave | leave; 1:1 ends the call |
| C→S | call:end | ends 1:1 (or group, if caller); otherwise leaves |
| C→S | group:call:invite | `{callId, userIds[]}` by a participant |
| C→S | call:rejoin | after a socket reconnect (10 s grace) |
| S→C | group:participant:left, call:missed, call:busy, call:dismiss, call:ended `{callId, reason}` | |

Unanswered calls time out after `CALL_RING_TIMEOUT_SEC` and create a missed-call notification.

## WebRTC signaling (relay only)
C→S `webrtc:offer {callId,to,sdp}`, `webrtc:answer {callId,to,sdp}`, `webrtc:ice-candidate {callId,to,candidate}`.
S→C same event with `{callId, from, sdp|candidate}`. Rejected unless sender and `to` are both in that call.

### Flow (1:1)
1. A emits `call:invite` → B gets `call:incoming` (+ persisted notification).
2. B emits `call:accept` (ack lists A) → A gets `group:participant:joined`.
3. B (joiner) creates the offer → `webrtc:offer` → A answers → ICE candidates both ways.
4. Either side `call:end`; the other receives `call:ended`; both close peer connections and stop tracks.
