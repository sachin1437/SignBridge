# Architecture

## Overview
```
Browser (React) ── REST (axios, cookies) ──► Express ──► Mongoose ──► MongoDB
      │                                         │
      └── Socket.IO (cookie-authenticated) ─────┘   signaling, presence, chat, notifications
      └── WebRTC media (peer to peer, via STUN/TURN) ── other browsers
```
Media never passes through the server. Socket.IO only relays SDP offers/answers and ICE candidates.

## Server layers
`routes → controllers (thin) → services (business rules) → models`. Socket handlers (`sockets/handlers.js`) call the same services as REST, so rules such as "only friends can message" exist once. `webrtc/callManager.js` owns call state.

## Client
Routes are lazy-loaded. Redux holds only cross-page state: the signed-in user, unread counters, presence, and a `friendsVersion` counter that tells lists to refetch after real-time friend events. Everything else is local component state. `CallContext` owns the call state machine (`idle → preparing → ringing → connecting → connected → ended`), local media and the transport.

## Key decisions
| Decision | Why |
|---|---|
| Access JWT (15 min) + rotating refresh token, both HTTP-only cookies | No token in JS-readable storage. Refresh tokens are stored hashed; re-use of a rotated token revokes the whole family. `tokenVersion` on the user invalidates all sessions after a password change/reset. |
| Socket identity from the handshake cookie | Client-sent user ids are never trusted. |
| OTP = HMAC-SHA256(secret, email:otp), single-use via atomic delete | Plain OTPs are never stored; concurrent submissions cannot both succeed. |
| Unique indexes for username/email/friend pair/conversation pair | Correctness under concurrent requests; duplicate-key errors are mapped to 409. |
| Friend pair stored once (`pairKey`) | Prevents A→B and B→A duplicates. Reject/cancel deletes the document so the pair can request again. |
| Transactions with standalone fallback | Friend accept/remove touch three documents. Needs a replica set; on a standalone DB the helper runs without a session. |
| Idempotent message send (`clientMsgId`) | A retried or duplicated event never creates two messages. |
| Calls are started over Socket.IO, not `POST /api/calls` | Starting a call needs presence/busy checks and acks. REST exposes history, one call, and ICE config. |
| Perfect negotiation in `MeshTransport` | Glare and ICE restarts resolve without duplicate peer connections. The joiner creates offers to existing participants. |

## Mesh limits (read before raising `MAX_GROUP_PARTICIPANTS`)
Each participant uploads one video stream per other participant. With N people that is N−1 uploads and N−1 downloads each, and N−1 encoders/decoders. Default limit is 4. The transport lowers the per-peer video bitrate as peers are added (2.5 → 1.2 → 0.8 Mbps). Beyond roughly 4–6 people, use an SFU.

## Replacing mesh with an SFU (e.g. LiveKit)
`CallContext` only talks to the transport through `connectTo`, `handleSignal`, `replaceTrack`, `closePeer`, `closeAll` plus the `onRemoteStream`/`onPeerState` callbacks. Implement the same surface in a `LiveKitTransport`, mint room tokens in a new server route, and keep `callManager` for ringing and invitations.

## Scaling out
Presence maps and call rooms are in memory. For multiple instances: Socket.IO Redis adapter, presence in Redis (sets with TTL heartbeats), and call state in Redis hashes. Single instance is correct and simplest for a first release.
