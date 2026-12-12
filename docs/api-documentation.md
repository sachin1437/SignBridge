# REST API

Base path `/api`. JSON in/out. Auth uses HTTP-only cookies (`signbridge_at`, `signbridge_rt`). Errors: `{ success:false, code, message, errors? }`.
All routes except `/auth/*` (public) require a signed-in user. Validation failures return 400; unauthenticated 401; not allowed 403; missing 404; conflicts 409; rate limit 429.

## Auth
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | /auth/register | name, username, email, password, confirmPassword | Validates, stores a pending registration, emails an OTP. 202. No account is created yet. |
| POST | /auth/verify-otp | email, otp | Max 5 attempts, 5-min expiry, single use. Creates the user, sends the welcome email once, sets cookies. 201. |
| POST | /auth/resend-otp | email | 60 s cooldown, max 5 resends. |
| POST | /auth/login | identifier (email or username), password | Sets cookies. |
| POST | /auth/refresh | – | Rotates the refresh token. |
| POST | /auth/logout | – | Revokes the refresh token and clears cookies. |
| POST | /auth/forgot-password | email | Always the same response. |
| POST | /auth/reset-password | email, otp, newPassword | Invalidates all sessions. |
| GET | /auth/me | – | Current user (includes own email and settings). |

## Users
| GET | /users/search?q=&page=&limit= | Case-insensitive username prefix search, paginated, excludes you and users who blocked you. Each result has `relationship`. |
|---|---|---|
| GET | /users/:username | Public profile + relationship. No email. |
| PATCH | /users/profile | multipart: name, username, bio, avatar (jpeg/png/webp ≤ 2 MB, signature-checked), removeAvatar |
| PATCH | /users/password | currentPassword, newPassword. Signs out other devices. |
| PATCH | /users/settings | showOnlineStatus, showLastSeen |
| POST/DELETE | /users/block/:userId | Added beyond the spec because blocked users are referenced by it. Blocking removes any friendship/request. |

## Friends
| POST | /friends/request/:userId | 201. Rejects self, duplicates, existing friends, blocked users. |
|---|---|---|
| GET | /friends/requests/received, /friends/requests/sent | Paginated. |
| PATCH | /friends/requests/:id/accept | Receiver only. Transactional. |
| PATCH | /friends/requests/:id/reject | Receiver only. Deletes the request; sender is not notified (policy). |
| DELETE | /friends/requests/:id/cancel | Sender only. |
| GET | /friends | Friends with live online state. |
| DELETE | /friends/:friendId | Unfriend. |

## Conversations
| GET | /conversations | List with latest message and unread counts. |
|---|---|---|
| GET | /conversations/unread-count | Total unread (for the badge). |
| POST | /conversations | `{friendId}` find-or-create. Friends only. |
| GET | /conversations/:id | Conversation + other user. Members only (404 otherwise). |
| GET | /conversations/:id/messages?before=&limit= | Cursor pagination, oldest→newest within a page. |
| POST | /conversations/:id/messages | `{content, clientMsgId?}` REST fallback; the app sends over the socket. |
| PATCH | /conversations/:id/read | Marks incoming messages read. |

## Notifications
GET /notifications?page&limit (returns `unread`) · PATCH /notifications/:id/read · PATCH /notifications/read-all

## Calls
GET /calls/ice-config (STUN + short-lived TURN credentials, `maxParticipants`) · GET /calls/history · GET /calls/:callId (participants only).
Calls are created and controlled through Socket.IO (see `socket-events.md`).
