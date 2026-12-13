import { deliver } from './waitlist.js';
// Hero sole: concentric ripples set to a slow generated rhythm (visual only, no sound).
const SOLE = new Path2D('M 148 18 C 95 10 59 61 54 120 C 49 167 54 205 72 230 C 91 256 100 272 98 301 C 96 334 86 382 86 424 C 85 468 91 495 108 511 C 123 526 146 528 162 526 C 194 524 209 503 210 471 C 211 433 207 392 210 351 C 213 307 223 266 229 230 C 237 185 224 129 207 88 C 191 49 171 23 148 18 Z');
const POINTS = [
  { x: 123, y: 132, c: [229, 154, 140], every: 0.5, phase: 0.25 },
  { x: 189, y: 119, c: [229, 154, 140], every: 0.5, phase: 0.5 },
  { x: 150, y: 236, c: [164, 100, 224], every: 1, phase: 0.1 },
  { x: 168, y: 330, c: [164, 100, 224], every: 2, phase: 1.1 },
  { x: 134, y: 450, c: [56, 189, 210], every: 1, phase: 0 },
  { x: 178, y: 452, c: [56, 189, 210], every: 2, phase: 1 },
];

function startSole(canvas) {
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const beat = 60 / 64;
  const rings = [];
  const fired = new Map();
  let w = 0;
  let h = 0;
  let scale = 1;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    w = rect.width;
    h = rect.width * (640 / 560);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(w / 300, h / 560) * 0.95;
  }

  function roundRect(x, y, w2, h2, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w2, y, x + w2, y + h2, r);
    ctx.arcTo(x + w2, y + h2, x, y + h2, r);
    ctx.arcTo(x, y + h2, x, y, r);
    ctx.arcTo(x, y, x + w2, y, r);
    ctx.closePath();
  }

  // Two feet resting on the Listening Station pad, seen from above.
  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    const now = t / 1000;
    const padW = w * 0.9;
    const padH = padW * 0.74;
    const px = (w - padW) / 2;
    const py = (h - padH) / 2;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.05);
    ctx.translate(-w / 2, -h / 2);
    // pad body and cover
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    roundRect(px + 6, py + 14, padW, padH, padW * 0.12); ctx.fill();
    const body = ctx.createLinearGradient(px, py, px + padW, py + padH);
    body.addColorStop(0, '#7d6fb0'); body.addColorStop(1, '#5a4d8e');
    ctx.fillStyle = body; roundRect(px, py, padW, padH, padW * 0.12); ctx.fill();
    ctx.strokeStyle = 'rgba(241,237,247,0.45)'; ctx.setLineDash([5, 6]); ctx.lineWidth = 1.2;
    roundRect(px + padW * 0.04, py + padW * 0.04, padW * 0.92, padH - padW * 0.08, padW * 0.09); ctx.stroke(); ctx.setLineDash([]);
    // control strip
    ctx.fillStyle = '#2f2848'; roundRect(px + padW * 0.36, py + padH * 0.86, padW * 0.28, padH * 0.07, padH * 0.035); ctx.fill();
    ctx.fillStyle = '#e59a8c'; ctx.beginPath(); ctx.arc(px + padW * 0.4, py + padH * 0.895, padH * 0.02, 0, Math.PI * 2); ctx.fill();

    const s2 = (padH * 0.8) / 540;
    const feet = [{ x: px + padW * 0.5 - 250 * s2, mirror: true }, { x: px + padW * 0.5 + 10 * s2, mirror: false }];
    feet.forEach((foot, f) => {
      ctx.save();
      ctx.translate(foot.mirror ? foot.x + 284 * s2 : foot.x, py + padH * 0.05);
      ctx.scale(foot.mirror ? -s2 : s2, s2);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(SOLE);
      ctx.lineWidth = 1.4 / s2; ctx.strokeStyle = 'rgba(241,237,247,0.4)'; ctx.stroke(SOLE);
      POINTS.forEach((p, i) => {
        const key = f * 10 + i;
        const period = beat * p.every;
        const n = Math.floor((now - p.phase * beat) / period);
        if (!reduced && n !== fired.get(key)) { fired.set(key, n); rings.push({ p, f, born: now, life: 2.4 + p.every * 0.6 }); }
        const since = ((now - p.phase * beat) % period + period) % period;
        const glow = reduced ? 0.6 : Math.exp(-since * 3);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 44);
        g.addColorStop(0, `rgba(255,255,255,${0.3 + glow * 0.55})`);
        g.addColorStop(0.3, `rgba(${p.c},${0.25 + glow * 0.5})`);
        g.addColorStop(1, `rgba(${p.c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgb(${p.c})`; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5 + glow * 2, 0, Math.PI * 2); ctx.fill();
        if (reduced) [22, 40].forEach((r, k) => { ctx.strokeStyle = `rgba(${p.c},${0.5 - k * 0.2})`; ctx.lineWidth = 1.5 / s2 * 0.7; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke(); });
      });
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const r = rings[i];
        if (r.f !== f) continue;
        const k = (now - r.born) / r.life;
        if (k >= 1) { rings.splice(i, 1); continue; }
        const ease = 1 - (1 - k) ** 3;
        ctx.strokeStyle = `rgba(${r.p.c},${0.8 * (1 - k)})`;
        ctx.lineWidth = (2.4 * (1 - k * 0.7)) / s2 * 0.6;
        ctx.beginPath(); ctx.arc(r.p.x, r.p.y, 8 + ease * (60 + r.p.every * 18), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    });
    ctx.restore();
    if (!reduced) requestAnimationFrame(draw);
  }

  size();
  window.addEventListener('resize', size);
  requestAnimationFrame(draw);
}

// Waitlist forms (delivery logic lives in waitlist.js).
let configPromise = null;
const config = () => (configPromise ??= fetch('/api/config').then((r) => (r.ok ? r.json() : {})).catch(() => ({})));

async function submit(form) {
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type="submit"]');
  const data = new FormData(form);
  const email = String(data.get('email') || '').trim();
  status.className = 'form-status';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    status.textContent = 'Enter a valid email address.';
    status.classList.add('err');
    form.querySelector('input[type="email"]').focus();
    return;
  }
  if (!form.querySelector('input[name="consent"]').checked) {
    status.textContent = 'Tick the box so we can email you about the beta.';
    status.classList.add('err');
    return;
  }
  if (data.get('website')) { form.reset(); return; } // bot trap
  button.disabled = true;
  status.textContent = 'Joining…';
  const role = data.get('role') || 'listener';
  const source = `${form.dataset.source}${location.search}`.slice(0, 120);
  try {
    const { web3formsKey } = await config();
    const venue = String(data.get('venue') || '').trim().slice(0, 120);
    const result = await deliver({ email, role, source, venue }, { web3formsKey });
    if (!result.ok) {
      console.warn('Waitlist delivery failed:', result.notes.join(' | '));
      status.innerHTML = 'We could not add you just now. Please email <a href="mailto:soulsoothebeta@proton.me?subject=Soulsoothe%20beta%20waitlist">soulsoothebeta@proton.me</a> and we will add you by hand.';
      status.classList.add('err');
      return;
    }
    status.textContent = role === 'spa'
      ? 'Thank you. We will be in touch about a studio audition.'
      : 'You are on the waitlist. We will email you when the beta opens.';
    status.classList.add('ok');
    form.reset();
    window.va?.('event', { name: 'waitlist_joined', source: form.dataset.source, via: result.via });
  } finally {
    button.disabled = false;
  }
}

document.querySelectorAll('form.signup').forEach((form) => {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit(form);
  });
});
const canvas = document.getElementById('sole');
if (canvas) startSole(canvas);
