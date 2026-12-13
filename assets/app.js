import { startDemoTrack, startFile, follow } from './audio.js';
import { PALETTES, buildScene, spawnWave, stepWaves } from './scene.js';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const stage = $('stage');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let view = 'soles';
let handle = buildScene(canvas, view);
let source = null;
let waves = [];
let frame = 0;
let idlePhase = 0;

function setStatus(text, live) {
  $('status').textContent = text;
  document.body.classList.toggle('is-live', Boolean(live));
  $('stop').hidden = !live;
}

function describePalette() {
  const names = view === 'all'
    ? Object.entries(PALETTES).map(([k, p]) => `${k === 'soles' ? 'Soles' : k === 'wrist' ? 'Wristband' : 'Headband'}: ${p.name}`).join(' · ')
    : `${PALETTES[view].name} palette · deep sound ${view === 'soles' ? 'at the heel' : 'at the edges'}, bright sound ${view === 'soles' ? 'at the toes' : 'in the centre'}`;
  $('palette').textContent = names;
}

function select(next) {
  view = next;
  for (const tab of document.querySelectorAll('[role="tab"]')) tab.setAttribute('aria-selected', String(tab.dataset.view === next));
  stage.dataset.view = next;
  waves.forEach((w) => w.el.remove());
  waves = [];
  handle = buildScene(canvas, next);
  describePalette();
}

function mode() {
  return document.querySelector('input[name="mode"]:checked').value;
}

/** Gentle idle shimmer so the page never looks dead before the demo starts. */
function idleLevels(t) {
  idlePhase = t / 1000;
  const wobble = (k) => 0.12 + 0.08 * Math.sin(idlePhase * 0.9 + k);
  return { left: { low: wobble(0), mid: wobble(1.3), high: wobble(2.6) }, right: { low: wobble(0.6), mid: wobble(1.9), high: wobble(3.2) } };
}

function tick(now) {
  const live = Boolean(source);
  const levels = live ? source.read() : idleLevels(now);
  const calm = live && mode() === 'calm';
  for (const item of handle.items) {
    let target = levels[item.side][item.band];
    if (live) target = Math.min(1, target * (item.band === 'high' ? 2.2 : item.band === 'mid' ? 1.5 : 1.15));
    if (calm) target = 0.12 + Math.min(target, 0.7) * 0.55;
    item.level = calm ? follow(item.level, target, 0.06, 0.03) : follow(item.level, target);
    item.node.style.setProperty('--level', item.level.toFixed(3));
    const gap = calm ? 900 : 200 + (1 - item.level) * 300;
    if (live && !reduced && item.level > (calm ? 0.25 : 0.32) && now - item.lastWave > gap) {
      waves.push(spawnWave(handle, item, item.level, now));
      item.lastWave = now;
    }
  }
  waves = stepWaves(waves, now);
  frame = requestAnimationFrame(tick);
}

async function run(starter, label) {
  stop();
  try {
    source = await starter();
    setStatus(label, true);
    document.getElementById('demo').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  } catch (error) {
    source = null;
    setStatus(error.message || 'Could not start audio', false);
  }
}

function stop() {
  if (source) source.stop();
  source = null;
  setStatus('Ready', false);
}

const startDemo = () => run(async () => startDemoTrack({ audible: $('sound').checked }), 'Demo playing');
$('start').addEventListener('click', startDemo);
$('hero-start').addEventListener('click', startDemo);
$('stop').addEventListener('click', stop);
$('choose').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  if (file) run(() => startFile(file, { audible: $('sound').checked, onEnded: stop }), `Playing ${file.name}`);
  event.target.value = '';
});
$('sound').addEventListener('change', (event) => source?.setAudible(event.target.checked));
for (const tab of document.querySelectorAll('[role="tab"]')) tab.addEventListener('click', () => select(tab.dataset.view));

const params = new URLSearchParams(location.search);
if (['soles', 'wrist', 'head', 'all'].includes(params.get('view'))) select(params.get('view'));
else select('soles');
frame = requestAnimationFrame(tick);
window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); stop(); });
