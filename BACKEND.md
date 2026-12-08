# Optional backend (Cloudflare) - proposal, not wired yet

The app works 100% static. This backend is only needed for: cross-device aggregated stats,
real admin authentication, and server-side rate limiting. Nothing here runs until Ryad approves.

## Pieces (all free tier)
- **Cloudflare Pages** - hosts the static app (already static-ready).
- **Pages Function** `POST /api/event` - receives one anonymous stats event
  `{tool, cat, kind, ms, ok, day}` (no IP storage, no cookies, no user id), writes to **D1** (SQLite).
- **Pages Function** `GET /api/stats` - aggregated reads for the admin panel.
- **Pages Function** `POST /api/admin/login` / `POST /api/admin/logout` / `POST /api/admin/password`.

## Admin authentication (server-side, the real protection)
- Password stored in D1 as a **salted Argon2id hash** (or PBKDF2-SHA-256, 210k iterations, via WebCrypto in the Function). The plain password never touches client code or the repo.
- First deploy: Ryad sets the initial password through a one-time setup endpoint that closes itself
  after the first password is created (or a one-time secret delivered privately, never committed).
- Login returns an **HttpOnly + Secure + SameSite=Strict session cookie** (random 128-bit id, stored hashed in **KV** with 12 h expiry). The browser never sees the password or the session secret in JS.
- **Rate limiting**: login attempts limited per IP (5 fails = 15 min block) using KV counters.
- Change-password endpoint requires the current password and a valid session.
- Admin page keeps its unguessable path + `noindex`; with the backend, its HTML can additionally be
  served only when the session cookie is valid (Pages middleware), so the page itself is not public.

## Static-only interim (what ships today)
- Unguessable admin path (kept out of the public repo; deployed privately, not linked anywhere, `noindex,nofollow`).
- Client-side PBKDF2 gate with lockout: convenience layer only. It hides the panel from casual
  visitors; anyone determined who finds the URL can read the page source. That is stated honestly
  inside the admin page itself. Stats data is per-browser localStorage until the backend exists,
  so no cross-user data is exposed by this limitation.

## Consent
Analytics stays anonymous and local-only until the backend is approved. When it ships, the
"online service" consent pattern already in the app covers the stats endpoint too.
