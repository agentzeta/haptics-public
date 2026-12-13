import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout, PALETTES } from '../assets/scene.js';

test('every view places points inside the canvas', () => {
  for (const view of ['soles', 'wrist', 'head', 'all']) {
    const points = layout(view);
    assert.ok(points.length > 0, view);
    for (const p of points) {
      assert.ok(p.x > 0 && p.x < 900 && p.y > 0 && p.y < 560, `${view} ${p.id} ${p.x},${p.y}`);
    }
  }
});

test('each wearable has its own palette', () => {
  const names = new Set(Object.values(PALETTES).map((p) => p.name));
  assert.equal(names.size, 3);
});

test('the combined view shows all three wearables', () => {
  const devices = new Set(layout('all').map((p) => p.device));
  assert.deepEqual([...devices].sort(), ['head', 'soles', 'wrist']);
});

test('soles use deep sound at the heel and bright sound at the toes', () => {
  const soles = layout('soles');
  const y = (band) => Math.min(...soles.filter((p) => p.band === band).map((p) => p.y));
  assert.ok(y('high') < y('mid') && y('mid') < y('low'));
});
