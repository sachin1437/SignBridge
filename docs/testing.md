# Testing

## Automated (run with `npm test`)
Server (`node --test`): OTP generation/hash/verification, request validation (including NoSQL-operator injection and oversized SDP), public-user serialisation and privacy settings, pair keys.
Client (Vitest): time formatting, debounce, and `MeshTransport` using a fake `RTCPeerConnection` (single offer per peer, answers, ICE queueing, glare handling, cleanup).

## Not automated here — verify manually before release
Requires MongoDB, SMTP/dev mail and real browsers. Use two browser profiles.

| Area | Check |
|---|---|
| Registration | OTP email arrives; wrong code decrements attempts; 5th wrong code locks until resend; expired code (5 min) rejected; resend blocked for 60 s; same email/username twice → 409; two simultaneous verifications create one account. Welcome email arrives once, and not on later logins. |
| Login/session | Login by email and username; protected routes redirect; logout clears cookies; after 15 min the next request silently refreshes; changing password signs out the other profile. |
| Reset | Unknown email shows the same message; code resets password; old sessions die. |
| Friends | Add, cancel, accept, reject (sender not notified), duplicate request blocked, request to a friend blocked, unfriend. Real-time badge and list updates in the other profile. |
| Presence | Two tabs: closing one keeps online; closing both shows offline with last seen. Privacy toggles hide status. |
| Messages | Send/receive live; unread badge; read receipts; reload keeps history; "Earlier messages" paginates; kill network, send (shows Not sent + Retry), restore; user outside the conversation gets 404. |
| 1:1 call | Ring, accept, reject, ignore (30 s → missed notification), caller cancels, callee busy, callee offline, deny camera permission, no camera, end from either side, close tab mid-call. |
| Group call | 3–4 people join/leave in different orders; the 5th is refused; invite from inside the call; everyone's tiles clean up; no duplicate peers. |
| Network | Throttle to 3G in devtools; use "Data saver"; test across two networks with TURN configured and confirm relay candidates work. |
| Accessibility | Tab through every page; screen-reader labels on controls; 200% zoom; reduced-motion. |
| Security | Cookies are HttpOnly/SameSite; no email in search/profile responses; unauthorised conversation/call ids return 404/403; rate limits return 429. |

Suggested next step: add Supertest + a MongoDB test instance for REST integration tests, and Playwright with `--use-fake-device-for-media-stream` for two-browser call tests.
