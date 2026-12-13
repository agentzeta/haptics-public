import { validateSignup, storeConfig, redis, readJson } from './_lib.js';

// POST /api/subscribe  { email, role, consent: true, source }
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST.' });
  }
  const result = validateSignup(await readJson(req));
  if (!result.ok) {
    if (result.silent) return res.status(200).json({ ok: true });
    return res.status(result.status).json({ error: result.error });
  }
  const store = storeConfig();
  if (!store) return res.status(503).json({ error: 'The waitlist is not open yet. Email thushara@tinker-design.com to join.' });

  const { email, role, source, at } = result.entry;
  try {
    const [[, added]] = await redis(store, [
      ['SADD', 'waitlist:emails', email],
      ['HSETNX', `waitlist:${email}`, 'at', at],
      ['HSET', `waitlist:${email}`, 'role', role, 'source', source],
    ]).then((rows) => rows.map((r) => [null, r.result]));

    if (added === 1 && process.env.RESEND_API_KEY && process.env.WAITLIST_NOTIFY_TO) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.WAITLIST_FROM || 'Soulsoothe <onboarding@resend.dev>',
          to: process.env.WAITLIST_NOTIFY_TO,
          subject: `New beta sign-up (${role})`,
          text: `${email} joined the Soulsoothe beta waitlist as ${role} at ${at}.`,
        }),
      }).catch(() => {});
    }
    return res.status(200).json({ ok: true, alreadyJoined: added === 0 });
  } catch {
    return res.status(502).json({ error: 'We could not save your sign-up. Try again in a minute.' });
  }
}
