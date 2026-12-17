/**
 * Illustrated wearables and their touch points. Positions are illustrative only.
 * Each wearable has its own soothing palette and responds to music on its own.
 */

export const PALETTES = Object.freeze({
  soles: { name: 'Sunset', low: '#38bdd2', mid: '#a464e0', high: '#ff7a8a', fill: ['#f6f2fb', '#e4dcf0'] },
  wrist: { name: 'Lagoon', low: '#2fb39a', mid: '#5fa8e8', high: '#9ee6c9', fill: ['#f1faf7', '#d8ece6'] },
  head: { name: 'Blossom', low: '#e77fa6', mid: '#f2a65a', high: '#c49be8', fill: ['#fcf4f8', '#efdce7'] },
});

const SOLE_PATH = 'M 148 18 C 95 10 59 61 54 120 C 49 167 54 205 72 230 C 91 256 100 272 98 301 C 96 334 86 382 86 424 C 85 468 91 495 108 511 C 123 526 146 528 162 526 C 194 524 209 503 210 471 C 211 433 207 392 210 351 C 213 307 223 266 229 230 C 237 185 224 129 207 88 C 191 49 171 23 148 18 Z';
const SOLE_POINTS = [
  ['high', 123, 132], ['high', 189, 119],
  ['mid', 150, 236], ['mid', 168, 330],
  ['low', 134, 450], ['low', 178, 452],
];

/** Point layout for one view, in canvas coordinates (900 x 560). */
export function layout(view) {
  const items = [];
  const add = (device, side, band, x, y) => items.push({ device, side, band, x, y, id: `${device}-${side}-${band}-${items.length}` });

  const soles = (ox, oy, s) => {
    for (const side of ['left', 'right']) {
      const mirror = side === 'left';
      for (const [band, px, py] of SOLE_POINTS) {
        const x = mirror ? 300 - px : px;
        add('soles', side, band, ox + (side === 'right' ? 280 * s : 0) + x * s, oy + py * s);
      }
    }
  };
  const wrist = (cx, cy, s) => {
    const spots = [['low', -150, 0], ['mid', -50, 0], ['mid', 50, 0], ['high', 150, 0]];
    for (const [band, dx, dy] of spots) add('wrist', dx < 0 ? 'left' : 'right', band, cx + dx * s, cy + dy * s);
  };
  const head = (cx, cy, s) => {
    const n = 8;
    for (let i = 0; i < n; i += 1) {
      const a = Math.PI + (i / (n - 1)) * Math.PI;
      const band = i === 0 || i === n - 1 ? 'low' : i === 1 || i === n - 2 ? 'mid' : 'high';
      add('head', i < n / 2 ? 'left' : 'right', band, cx + Math.cos(a) * 190 * s, cy + Math.sin(a) * 150 * s);
    }
  };

  if (view === 'soles') soles(170, 15, 1);
  if (view === 'wrist') wrist(450, 290, 1.6);
  if (view === 'head') head(450, 360, 1.2);
  if (view === 'all') {
    soles(40, 110, 0.75);
    wrist(690, 430, 0.8);
    head(690, 230, 0.6);
  }
  return items;
}

function svg(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function gradients(defs) {
  defs.replaceChildren();
  for (const [device, p] of Object.entries(PALETTES)) {
    const fill = svg('linearGradient', { id: `fill-${device}`, x1: 0, y1: 0, x2: 1, y2: 1 });
    fill.append(svg('stop', { 'stop-color': p.fill[0] }), svg('stop', { offset: 1, 'stop-color': p.fill[1] }));
    defs.append(fill);
    for (const band of ['low', 'mid', 'high']) {
      const g = svg('radialGradient', { id: `glow-${device}-${band}` });
      g.append(
        svg('stop', { 'stop-color': '#ffffff', 'stop-opacity': 0.95 }),
        svg('stop', { offset: 0.3, 'stop-color': p[band], 'stop-opacity': 0.75 }),
        svg('stop', { offset: 1, 'stop-color': p[band], 'stop-opacity': 0 }),
      );
      defs.append(g);
    }
  }
}

function drawSoles(g, ox, oy, s) {
  for (const side of ['left', 'right']) {
    const t = side === 'left' ? `translate(${ox + 300 * s} ${oy}) scale(${-s} ${s})` : `translate(${ox + 280 * s} ${oy}) scale(${s})`;
    const foot = svg('g', { transform: t });
    foot.append(svg('path', { d: SOLE_PATH, class: 'outline', fill: 'url(#fill-soles)' }));
    g.append(foot);
  }
  const label = svg('text', { x: ox + 290 * s, y: oy + 555 * s, class: 'label' });
  label.textContent = 'Soles';
  g.append(label);
}

function drawWrist(g, cx, cy, s) {
  g.append(svg('rect', { x: cx - 210 * s, y: cy - 38 * s, width: 420 * s, height: 76 * s, rx: 38 * s, class: 'outline', fill: 'url(#fill-wrist)' }));
  g.append(svg('rect', { x: cx - 230 * s, y: cy - 22 * s, width: 30 * s, height: 44 * s, rx: 10 * s, class: 'outline-soft' }));
  const label = svg('text', { x: cx, y: cy + 80 * s, class: 'label' });
  label.textContent = 'Wristband';
  g.append(label);
}

function drawHead(g, cx, cy, s) {
  const rx = 190 * s;
  const ry = 150 * s;
  g.append(svg('path', {
    d: `M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`,
    fill: 'none', stroke: '#f0dde8', 'stroke-width': 46 * s, 'stroke-linecap': 'round',
  }));
  g.append(svg('path', {
    d: `M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`,
    fill: 'none', stroke: '#d9c6d4', 'stroke-width': 1.2, 'stroke-dasharray': '2 6',
  }));
  const label = svg('text', { x: cx, y: cy + 40 * s, class: 'label' });
  label.textContent = 'Headband';
  g.append(label);
}

/** Builds the view and returns handles for the animation loop. */
export function buildScene(canvas, view) {
  const defs = canvas.querySelector('#defs');
  const scene = canvas.querySelector('#scene');
  gradients(defs);
  scene.replaceChildren();
  const base = svg('g');
  if (view === 'soles') drawSoles(base, 170, 15, 1);
  if (view === 'wrist') drawWrist(base, 450, 290, 1.6);
  if (view === 'head') drawHead(base, 450, 360, 1.2);
  if (view === 'all') {
    drawSoles(base, 40, 110, 0.75);
    drawHead(base, 690, 230, 0.6);
    drawWrist(base, 690, 430, 0.8);
  }
  const waves = svg('g', { 'aria-hidden': 'true' });
  const points = svg('g', { 'aria-hidden': 'true' });
  scene.append(base, waves, points);

  const scale = view === 'all' ? 0.7 : view === 'wrist' ? 1.3 : 1;
  const items = layout(view).map((p) => {
    const colour = PALETTES[p.device][p.band];
    const node = svg('g', { class: 'pt', style: `--c:${colour}` });
    node.append(
      svg('circle', { class: 'glow', cx: p.x, cy: p.y, r: 52 * scale, fill: `url(#glow-${p.device}-${p.band})` }),
      svg('circle', { class: 'ring', cx: p.x, cy: p.y, r: 13 * scale }),
      svg('circle', { class: 'core', cx: p.x, cy: p.y, r: 5 * scale }),
    );
    points.append(node);
    return { ...p, node, colour, level: 0, lastWave: 0 };
  });
  return { items, waves, scale };
}

/** One expanding ring. Several in a row make the concentric ripple. */
export function spawnWave(handle, item, strength, now) {
  const c = svg('circle', {
    class: 'wave', cx: item.x, cy: item.y, r: 8 * handle.scale,
    stroke: item.colour, 'stroke-width': 2 + strength * 3, opacity: 0.85,
  });
  handle.waves.append(c);
  return { el: c, born: now, life: 1100 + strength * 900, reach: (40 + strength * 70) * handle.scale, width: 2 + strength * 3 };
}

export function stepWaves(list, now) {
  return list.filter((w) => {
    const t = (now - w.born) / w.life;
    if (t >= 1) {
      w.el.remove();
      return false;
    }
    const ease = 1 - (1 - t) ** 3;
    w.el.setAttribute('r', (8 + w.reach * ease).toFixed(1));
    w.el.setAttribute('opacity', (0.85 * (1 - t)).toFixed(3));
    w.el.setAttribute('stroke-width', (w.width * (1 - t * 0.7)).toFixed(2));
    return true;
  });
}

