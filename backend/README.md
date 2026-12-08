# LocalKit backend (optional, Cloudflare Workers + D1)

The site works 100% static without this. Deploying this adds: cross-device anonymous
aggregate stats and real server-side admin authentication. Free tier is enough.

## What it stores (privacy rules)
- Stats events: tool name, category, kind, milliseconds, ok flag, day (no time). No IP,
  no cookies, no user id. Stats still require the visitor's consent in the site notice.
- Admin: one salted PBKDF2-SHA-256 (210k iterations) password hash. The plain password
  never appears in code, the repo, or any client file.
- Sessions: random 128-bit id in an HttpOnly + Secure + SameSite=Strict cookie, stored
  hashed, 12 h expiry. Login rate limit: 5 failures = 15 min block (the IP row lives only
  for that window and is never logged).

## Deploy steps (what Ryad does, about 10 minutes)
1. Install Node 20+, then in this folder: `npm i -g wrangler` and `npx wrangler login`
   (opens Cloudflare in the browser; sign in to your Cloudflare account, or create a free one).
2. Create the database: `npx wrangler d1 create localkit`
   Copy the `database_id` it prints into `wrangler.toml` (replace PASTE_DATABASE_ID_HERE).
3. Create the tables: `npx wrangler d1 execute localkit --file=schema.sql`
4. Deploy: `npx wrangler deploy`  -> you get a URL like https://localkit-backend.<you>.workers.dev
5. Set the admin password once (choose a strong one, 10+ chars):
   `curl -X POST https://YOUR-WORKER/api/admin/setup -H 'content-type: application/json' -d '{"password":"YOUR PASSWORD"}'`
   This endpoint closes itself forever after the first password exists.
6. Point the site at it: in analytics.js set `AN.backend = 'https://YOUR-WORKER'`
   (one line, marked at the top of that file), and in the private admin page set the same
   URL where marked. Redeploy the site (push to GitHub).

## Endpoints
- `POST /api/event` anonymous stats event `{tool, cat, kind: use|run|drop|search-none, ms, ok}`
- `POST /api/admin/setup` one-time password creation (closes after first use)
- `POST /api/admin/login` -> session cookie (rate limited)
- `POST /api/admin/logout`
- `POST /api/admin/password` change password (needs session + current password; closes all sessions)
- `GET /api/stats?days=30` aggregates only (needs session)

## Notes
- Tested: worker syntax validated, D1 schema reviewed. The live deploy itself needs a
  Cloudflare account and the steps above, which only Ryad can complete
  (wrangler login opens his own browser).
- If the worker is ever unreachable, the site keeps working; stats events are simply skipped.
