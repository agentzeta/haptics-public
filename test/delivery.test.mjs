import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deliver, routes } from '../landing/waitlist.js';

function fakeFetch(answers) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    const host = url.startsWith('/') ? 'store' : new URL(url).hostname;
    const a = answers[host];
    if (a === 'hang') return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
    if (a === 'down') throw new TypeError('Failed to fetch');
    return { ok: a.status < 400, status: a.status, json: async () => a.json };
  };
  return { impl, calls };
}
const entry = { email: 'ada@example.com', role: 'spa', source: 'hero' };

test('without a Web3Forms key the chain is FormSubmit then the store', () => {
  assert.deepEqual(routes({}).map((r) => r.name), ['formsubmit', 'store']);
  assert.deepEqual(routes({ web3formsKey: 'k' }).map((r) => r.name), ['web3forms', 'formsubmit', 'store']);
});

test('Web3Forms success stops the chain and keeps a store copy', async () => {
  const { impl, calls } = fakeFetch({ 'api.web3forms.com': { status: 200, json: { success: true } }, store: { status: 202, json: { ok: true, stored: false } } });
  const r = await deliver(entry, { web3formsKey: 'key-123', fetchImpl: impl });
  assert.equal(r.ok, true);
  assert.equal(r.via, 'web3forms');
  assert.equal(calls[0].body.access_key, 'key-123');
  assert.equal(calls[0].body.role, 'Spa or studio');
  assert.ok(!calls.some((c) => c.url.includes('formsubmit')));
});

test('falls through to FormSubmit when Web3Forms fails', async () => {
  const { impl } = fakeFetch({ 'api.web3forms.com': { status: 400, json: { success: false, message: 'Invalid key' } }, 'formsubmit.co': { status: 200, json: { success: 'true' } }, store: { status: 202, json: { ok: true } } });
  const r = await deliver(entry, { web3formsKey: 'bad', fetchImpl: impl });
  assert.equal(r.via, 'formsubmit');
  assert.match(r.notes[0], /Invalid key/);
});

test('FormSubmit awaiting activation plus a connected store still succeeds', async () => {
  const { impl } = fakeFetch({ 'formsubmit.co': { status: 200, json: { success: 'false', message: 'This form needs Activation.' } }, store: { status: 200, json: { ok: true, alreadyJoined: false } } });
  const r = await deliver(entry, { fetchImpl: impl });
  assert.equal(r.via, 'store');
  assert.match(r.notes[0], /Activation/);
});

test('everything down: clear failure, no hang', async () => {
  const { impl } = fakeFetch({ 'formsubmit.co': 'hang', store: { status: 202, json: { ok: true, stored: false } } });
  const t = Date.now();
  const r = await deliver(entry, { fetchImpl: impl, timeoutMs: 50 });
  assert.equal(r.ok, false);
  assert.ok(Date.now() - t < 1000);
  assert.deepEqual(r.notes.map((n) => n.split(':')[0]), ['formsubmit', 'store']);
  assert.match(r.notes[0], /timed out/);
});
