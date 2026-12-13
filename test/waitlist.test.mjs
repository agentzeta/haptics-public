import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseEmail, validateSignup, storeConfig, toCsv } from '../landing/api/_lib.js';
import subscribe from '../landing/api/subscribe.js';

function mockRes() {
  return {
    statusCode: 200, headers: {}, body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
    send(b) { this.body = b; return this; },
  };
}

test('emails are trimmed, lowercased and checked', () => {
  assert.equal(normaliseEmail('  Ada@Example.COM '), 'ada@example.com');
  assert.equal(normaliseEmail('not-an-email'), null);
  assert.equal(normaliseEmail('a@b'), null);
});

test('sign-up needs consent and a valid email', () => {
  assert.equal(validateSignup({ email: 'ada@example.com' }).ok, false);
  const ok = validateSignup({ email: 'ada@example.com', consent: true, role: 'spa' }, new Date('2026-12-13T00:00:00Z'));
  assert.deepEqual(ok.entry, { email: 'ada@example.com', role: 'spa', source: '', at: '2026-12-13T00:00:00.000Z' });
  assert.equal(validateSignup({ email: 'ada@example.com', consent: true, role: 'hacker' }).entry.role, 'listener');
});

test('honeypot is ignored quietly', () => {
  const r = validateSignup({ email: 'bot@example.com', consent: true, website: 'spam' });
  assert.equal(r.silent, true);
});

test('store config accepts both env names', () => {
  assert.equal(storeConfig({}), null);
  assert.equal(storeConfig({ KV_REST_API_URL: 'https://x/', KV_REST_API_TOKEN: 't' }).url, 'https://x');
  assert.ok(storeConfig({ UPSTASH_REDIS_REST_URL: 'https://y', UPSTASH_REDIS_REST_TOKEN: 't' }));
});

test('csv escapes quotes and blocks spreadsheet formulas', () => {
  const csv = toCsv([{ email: 'a@b.co', role: 'listener', source: '=HYPERLINK("x")', at: '2026' }]);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
});

test('subscribe saves to storage and reports repeats', async () => {
  const saved = [];
  const realFetch = globalThis.fetch;
  process.env.KV_REST_API_URL = 'https://redis.test';
  process.env.KV_REST_API_TOKEN = 'token';
  globalThis.fetch = async (url, init) => {
    const cmds = JSON.parse(init.body);
    const isNew = !saved.includes(cmds[0][2]);
    saved.push(cmds[0][2]);
    return { ok: true, json: async () => [{ result: isNew ? 1 : 0 }, { result: 1 }, { result: 2 }] };
  };
  try {
    const body = { email: 'ada@example.com', consent: true };
    const r1 = mockRes();
    await subscribe({ method: 'POST', body }, r1);
    assert.equal(r1.statusCode, 200);
    assert.equal(r1.body.alreadyJoined, false);
    const r2 = mockRes();
    await subscribe({ method: 'POST', body }, r2);
    assert.equal(r2.body.alreadyJoined, true);
    const r3 = mockRes();
    await subscribe({ method: 'GET' }, r3);
    assert.equal(r3.statusCode, 405);
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
  }
});

test('subscribe without storage accepts quietly', async () => {
  const r = mockRes();
  await subscribe({ method: 'POST', body: { email: 'ada@example.com', consent: true } }, r);
  assert.equal(r.statusCode, 202);
  assert.equal(r.body.stored, false);
});
