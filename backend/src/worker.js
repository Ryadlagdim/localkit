// LocalKit backend: anonymous aggregate stats + server-side admin auth.
// Privacy rules: no IP storage (only a 15-minute login rate-limit row), no cookies for stats,
// no user ids, day granularity only, aggregate reads only.
const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
async function pbkdf2(password, saltHex, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(saltHex), iterations: iter, hash: 'SHA-256' }, key, 256));
}
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...extra } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST,GET,OPTIONS', 'access-control-allow-headers': 'content-type' };
function cookie(name, value, maxAge) {
  return `${name}=${value}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
async function sessionOk(env, req) {
  const m = /lksession=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '');
  if (!m) return false;
  const h = hex(await crypto.subtle.digest('SHA-256', enc.encode(m[1])));
  const row = await env.DB.prepare('SELECT expires FROM sessions WHERE sid_hash = ?').bind(h).first();
  if (!row || row.expires < Date.now()) return false;
  return true;
}
const KINDS = new Set(['use', 'run', 'drop', 'search-none']);
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const fail = (msg, status = 400) => json({ error: msg }, status, CORS);
    try {
      // ---- anonymous stats event (no body log, validated and tiny)
      if (url.pathname === '/api/event' && req.method === 'POST') {
        const b = await req.json().catch(() => null);
        if (!b || typeof b.tool !== 'string' || !b.tool || b.tool.length > 80 || !KINDS.has(b.kind)) return fail('bad event');
        const day = new Date().toISOString().slice(0, 10);
        await env.DB.prepare('INSERT INTO events (day, tool, cat, kind, ms, ok) VALUES (?,?,?,?,?,?)')
          .bind(day, b.tool.slice(0, 80), String(b.cat || '').slice(0, 30), b.kind, Math.min(3600000, Math.max(0, b.ms | 0)), b.ok ? 1 : 0).run();
        return json({ ok: true }, 200, CORS);
      }
      // ---- one-time admin setup: works only while no password exists
      if (url.pathname === '/api/admin/setup' && req.method === 'POST') {
        const have = await env.DB.prepare('SELECT id FROM admin WHERE id = 1').first();
        if (have) return fail('setup already completed', 403);
        const b = await req.json().catch(() => null);
        if (!b || typeof b.password !== 'string' || b.password.length < 10) return fail('password must be at least 10 characters');
        const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
        const iter = 210000;
        const hash = await pbkdf2(b.password, salt, iter);
        await env.DB.prepare('INSERT INTO admin (id, hash, salt, iter, created) VALUES (1,?,?,?,?)')
          .bind(hash, salt, iter, new Date().toISOString()).run();
        return json({ ok: true }, 200, CORS);
      }
      // ---- login (rate limited per IP, counter row expires with the block)
      if (url.pathname === '/api/admin/login' && req.method === 'POST') {
        const ip = req.headers.get('cf-connecting-ip') || 'unknown';
        const now = Date.now();
        const rl = await env.DB.prepare('SELECT fails, blocked_until FROM logins WHERE ip = ?').bind(ip).first();
        if (rl && rl.blocked_until && rl.blocked_until > now) return fail('too many attempts, try again later', 429);
        const b = await req.json().catch(() => null);
        const admin = await env.DB.prepare('SELECT hash, salt, iter FROM admin WHERE id = 1').first();
        const good = admin && b && typeof b.password === 'string' && (await pbkdf2(b.password, admin.salt, admin.iter)) === admin.hash;
        if (!good) {
          const fails = (rl ? rl.fails : 0) + 1;
          const blocked = fails >= 5 ? now + 15 * 60 * 1000 : null;
          await env.DB.prepare('INSERT INTO logins (ip, fails, blocked_until) VALUES (?,?,?) ON CONFLICT(ip) DO UPDATE SET fails=excluded.fails, blocked_until=excluded.blocked_until')
            .bind(ip, blocked ? 0 : fails, blocked).run();
          return fail('wrong password', 401);
        }
        await env.DB.prepare('DELETE FROM logins WHERE ip = ?').bind(ip).run();
        const sid = hex(crypto.getRandomValues(new Uint8Array(32)));
        const sidHash = hex(await crypto.subtle.digest('SHA-256', enc.encode(sid)));
        await env.DB.prepare('INSERT INTO sessions (sid_hash, expires) VALUES (?,?)').bind(sidHash, now + 12 * 3600 * 1000).run();
        await env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now).run();
        return json({ ok: true }, 200, { ...CORS, 'set-cookie': cookie('lksession', sid, 12 * 3600) });
      }
      if (url.pathname === '/api/admin/logout' && req.method === 'POST') {
        const m = /lksession=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '');
        if (m) await env.DB.prepare('DELETE FROM sessions WHERE sid_hash = ?').bind(hex(await crypto.subtle.digest('SHA-256', enc.encode(m[1])))).run();
        return json({ ok: true }, 200, { ...CORS, 'set-cookie': cookie('lksession', '', 0) });
      }
      // ---- change password (needs session + current password)
      if (url.pathname === '/api/admin/password' && req.method === 'POST') {
        if (!await sessionOk(env, req)) return fail('not logged in', 401);
        const b = await req.json().catch(() => null);
        const admin = await env.DB.prepare('SELECT hash, salt, iter FROM admin WHERE id = 1').first();
        if (!b || (await pbkdf2(String(b.current || ''), admin.salt, admin.iter)) !== admin.hash) return fail('current password wrong', 401);
        if (typeof b.next !== 'string' || b.next.length < 10) return fail('new password must be at least 10 characters');
        const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
        await env.DB.prepare('UPDATE admin SET hash=?, salt=?, iter=? WHERE id=1').bind(await pbkdf2(b.next, salt, admin.iter), salt, admin.iter).run();
        await env.DB.prepare('DELETE FROM sessions').run();
        return json({ ok: true, note: 'password changed, all sessions closed' }, 200, { ...CORS, 'set-cookie': cookie('lksession', '', 0) });
      }
      // ---- aggregate stats for the admin panel
      if (url.pathname === '/api/stats' && req.method === 'GET') {
        if (!await sessionOk(env, req)) return fail('not logged in', 401);
        const days = Math.min(90, Math.max(1, +url.searchParams.get('days') || 30));
        const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
        const byTool = await env.DB.prepare('SELECT tool, cat, COUNT(*) n, SUM(ok) ok, AVG(ms) avgms FROM events WHERE day >= ? AND kind = \'run\' GROUP BY tool ORDER BY n DESC LIMIT 100').bind(since).all();
        const byDay = await env.DB.prepare('SELECT day, COUNT(*) n FROM events WHERE day >= ? GROUP BY day ORDER BY day').bind(since).all();
        const totals = await env.DB.prepare('SELECT COUNT(*) n, COUNT(DISTINCT day) days FROM events WHERE day >= ?').bind(since).first();
        return json({ since, totals, byTool: byTool.results, byDay: byDay.results }, 200, CORS);
      }
      return fail('not found', 404);
    } catch (e) {
      return json({ error: 'server error' }, 500, CORS);
    }
  }
};
