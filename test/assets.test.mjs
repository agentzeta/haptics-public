import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Browsers may keep old copies of the demo's scripts. Every asset URL carries the same
// ?v= stamp; change it in all places whenever anything in assets/ changes.
test('demo asset URLs share one version stamp', () => {
  const html = readFileSync('index.html', 'utf8');
  const app = readFileSync('assets/app.js', 'utf8');
  const stamps = [...html.matchAll(/assets\/app\.(?:css|js)\?v=([\w-]+)/g), ...app.matchAll(/from '\.\/\w+\.js\?v=([\w-]+)'/g)].map((m) => m[1]);
  assert.ok(stamps.length >= 4, `found ${stamps.length} stamps`);
  assert.equal(new Set(stamps).size, 1, `mixed stamps: ${stamps.join(', ')}`);
});

test('assets are revalidated, not cached for long', () => {
  const cfg = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const rule = cfg.headers.find((h) => h.source === '/assets/(.*)');
  assert.match(rule.headers[0].value, /max-age=0/);
});
