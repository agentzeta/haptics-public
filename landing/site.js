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

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate((w - 284 * scale) / 2 - 2 * scale, (h - 540 * scale) / 2 - 4 * scale);
    ctx.scale(scale, scale);
    const fill = ctx.createLinearGradient(60, 0, 230, 540);
    fill.addColorStop(0, 'rgba(255,255,255,0.10)');
    fill.addColorStop(1, 'rgba(255,255,255,0.03)');
    ctx.fillStyle = fill;
    ctx.fill(SOLE);
    ctx.lineWidth = 1.2 / scale * 1.4;
    ctx.strokeStyle = 'rgba(233,228,246,0.35)';
    ctx.stroke(SOLE);

    const now = t / 1000;
    POINTS.forEach((p, i) => {
      const period = beat * p.every;
      const n = Math.floor((now - p.phase * beat) / period);
      if (!reduced && n !== fired.get(i)) {
        fired.set(i, n);
        rings.push({ p, born: now, life: 2.6 + p.every * 0.6 });
      }
      const since = ((now - p.phase * beat) % period + period) % period;
      const glow = reduced ? 0.6 : Math.exp(-since * 3);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 46);
      g.addColorStop(0, `rgba(255,255,255,${0.35 + glow * 0.5})`);
      g.addColorStop(0.3, `rgba(${p.c},${0.25 + glow * 0.5})`);
      g.addColorStop(1, `rgba(${p.c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgb(${p.c})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5 + glow * 2, 0, Math.PI * 2);
      ctx.fill();
    });

    if (reduced) {
      POINTS.forEach((p) => [22, 40, 60].forEach((r, k) => {
        ctx.strokeStyle = `rgba(${p.c},${0.5 - k * 0.15})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }));
    }

    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const r = rings[i];
      const k = (now - r.born) / r.life;
      if (k >= 1) { rings.splice(i, 1); continue; }
      const ease = 1 - (1 - k) ** 3;
      ctx.strokeStyle = `rgba(${r.p.c},${0.8 * (1 - k)})`;
      ctx.lineWidth = 2.6 * (1 - k * 0.7);
      ctx.beginPath();
      ctx.arc(r.p.x, r.p.y, 8 + ease * (70 + r.p.every * 20), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    if (!reduced) requestAnimationFrame(draw);
  }

  size();
  window.addEventListener('resize', size);
  requestAnimationFrame(draw);
}

// Waitlist forms. Sign-ups are emailed to soulsoothebeta@proton.me through FormSubmit.
// After activating, FormSubmit sends a random string; put it here instead of the address
// to keep the inbox address out of the page source.
const INBOX = 'https://formsubmit.co/ajax/soulsoothebeta@proton.me';
const ROLE_NAMES = { listener: 'Listener', spa: 'Spa or studio', partner: 'Brand or partner', press: 'Press' };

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
    // 1. Email the sign-up to the Soulsoothe inbox.
    const response = await fetch(INBOX, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        email,
        role: ROLE_NAMES[role] || role,
        source,
        consent: 'Yes: email me about the Soulsoothe beta',
        _subject: `New Soulsoothe beta sign-up (${ROLE_NAMES[role] || role})`,
        _template: 'table',
        _captcha: 'false',
      }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || String(body.success) !== 'true') throw new Error('Sign-ups could not be sent just now. Try again in a minute, or email soulsoothebeta@proton.me.');
    // 2. Also keep a copy if a waitlist database is connected (optional, never blocks).
    fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role, consent: true, source }),
    }).catch(() => {});
    status.textContent = 'You are on the waitlist. We will email you when the beta opens.';
    status.classList.add('ok');
    form.reset();
    window.va?.('event', { name: 'waitlist_joined', source: form.dataset.source });
  } catch (error) {
    status.textContent = error.message;
    status.classList.add('err');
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
