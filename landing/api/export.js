import { storeConfig, redis, toCsv } from './_lib.js';
import { timingSafeEqual } from 'node:crypto';

// GET /api/export with header "Authorization: Bearer <WAITLIST_ADMIN_KEY>" → CSV of sign-ups.
// For a browser download you can also use /api/export?key=<WAITLIST_ADMIN_KEY>.
function allowed(req) {
  const expected = process.env.WAITLIST_ADMIN_KEY || '';
  if (expected.length < 16) return false;
  const header = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const given = header || String(req.query?.key || '');
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!allowed(req)) return res.status(401).json({ error: 'Not allowed.' });
  const store = storeConfig();
  if (!store) return res.status(503).json({ error: 'Storage is not connected.' });

  const [{ result: emails }] = await redis(store, [['SMEMBERS', 'waitlist:emails']]);
  const rows = [];
  for (let i = 0; i < emails.length; i += 200) {
    const batch = emails.slice(i, i + 200);
    const out = await redis(store, batch.map((e) => ['HGETALL', `waitlist:${e}`]));
    out.forEach(({ result }, j) => {
      const fields = {};
      for (let k = 0; k < (result?.length ?? 0); k += 2) fields[result[k]] = result[k + 1];
      rows.push({ email: batch[j], ...fields });
    });
  }
  rows.sort((a, b) => String(a.at).localeCompare(String(b.at)));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="soulsoothe-waitlist.csv"');
  return res.status(200).send(toCsv(rows));
}
