# Database schema (MongoDB / Mongoose)

| Collection | Fields | Indexes |
|---|---|---|
| users | name, username (lowercase), email, password (hash, `select:false`), profilePicture, bio, friends[], blockedUsers[], lastSeen, tokenVersion, welcomeEmailSentAt, settings{showOnlineStatus, showLastSeen}, timestamps | unique username, unique email, friends |
| pendingregistrations | name, username, email, hashedPassword, hashedOtp, otpExpiresAt, attempts, resendCount, resendAvailableAt, expiresAt | unique email, username, TTL on expiresAt (30 min) |
| passwordresets | email, hashedOtp, otpExpiresAt, attempts, resendAvailableAt, expiresAt | unique email, TTL |
| refreshtokens | user, tokenHash, family, expiresAt, revokedAt, userAgent | unique tokenHash, user, family, TTL |
| friendrequests | sender, receiver, pairKey, status (pending/accepted) | unique pairKey; (receiver,status,createdAt); (sender,status,createdAt) |
| conversations | participants[2], participantsKey, conversationType, latestMessage | unique participantsKey; (participants, updatedAt) |
| messages | conversation, sender, content ≤2000, messageType, readBy[], clientMsgId, createdAt | (conversation, _id desc); unique (sender, clientMsgId) partial |
| notifications | recipient, sender, type, referenceId, message, isRead, createdAt | (recipient, createdAt desc); (recipient, isRead) |
| calls | caller, participants[{user,status,joinedAt,leftAt}], callType, status, startedAt, endedAt, createdAt | (participants.user, createdAt desc); (caller, createdAt desc) |

Friend lists live on `users.friends` (kept in sync with `friendrequests` inside a transaction) so "is X my friend?" checks are one indexed read.
