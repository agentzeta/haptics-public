import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandLevel, follow, BANDS } from '../assets/audio.js';

test('band level averages only the bins in range', () => {
  const bytes = new Uint8Array(100);
  for (let i = 10; i < 20; i += 1) bytes[i] = 255;
  assert.equal(bandLevel(bytes, 10, [100, 190]), 1);
  assert.equal(bandLevel(bytes, 10, [300, 400]), 0);
});

test('band level stays inside 0..1 for any spectrum', () => {
  const bytes = new Uint8Array(1024).map(() => Math.floor(Math.random() * 256));
  for (const range of Object.values(BANDS)) {
    const v = bandLevel(bytes, 21.5, range);
    assert.ok(v >= 0 && v <= 1);
  }
});

test('follow rises faster than it falls', () => {
  const up = follow(0, 1) - 0;
  const down = 1 - follow(1, 0);
  assert.ok(up > down);
});
