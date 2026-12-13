// Shared helpers for the waitlist functions. Files starting with "_" are not deployed as routes.

export const ROLES = ['listener', 'spa', 'partner', 'press'];

export function normaliseEmail(value) {
  const email = String(value ?? '').trim().toLowerCase();
  if (email.length < 6 || email.length > 254) return null;
  if (!/^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/.test(email)) return null;
  return email;
}

/** Checks a sign-up body. Returns { ok, entry } or { ok: false, status, error }. */
export function validateSignup(body, now = new Date()) {
  if (!body || typeof body !== 'object') return { ok: false, status: 400, error: 'Send the form as JSON.' };
  if (body.website) return { ok: false, status: 200, error: 'ignored', silent: true }; // honeypot
  const email = normaliseEmail(body.email);
  if (!email) return { ok: false, status: 400, error: 'Enter a valid email address.' };
  if (body.consent !== true) return { ok: false, status: 400, error: 'Tick the box so we can email you about the beta.' };
  const role = ROLES.includes(body.role) ? body.role : 'listener';
  const source = String(body.source ?? '').slice(0, 120);
  return { ok: true, entry: { email, role, source, at: now.toISOString() } };
}

export function storeConfig(env = process.env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

export async function redis(config, commands) {
  const response = await fetch(`${config.url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!response.ok) throw new Error(`Storage error ${response.status}`);
  return response.json();
}

export function toCsv(rows) {
  const cell = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s;
  };
  const head = ['email', 'role', 'source', 'at'];
  return [head.join(','), ...rows.map((r) => head.map((k) => cell(r[k])).join(','))].join('\n') + '\n';
}

export function readJson(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') {
    try { return Promise.resolve(JSON.parse(req.body)); } catch { return Promise.resolve(null); }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; if (raw.length > 4096) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(raw)); } catch { resolve(null); } });
    req.on('error', () => resolve(null));
  });
}
