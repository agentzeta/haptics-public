import { startDemoTrack, startFile, startTab, canShareTab, follow } from './audio.js?v=20261213b';
import { PALETTES, buildScene, spawnWave, stepWaves } from './scene.js?v=20261213b';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const stage = $('stage');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let view = 'soles';
let handle = buildScene(canvas, view);
let source = null;
let waves = [];
let frame = 0;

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

/** A faint, still glow while waiting, so it is never mistaken for a response to sound. */
const IDLE = { low: 0.05, mid: 0.05, high: 0.05 };
function idleLevels() {
  return { left: IDLE, right: IDLE };
}

function tick(now) {
  const live = Boolean(source);
  const levels = live ? source.read() : idleLevels();
  const calm = live && mode() === 'calm';
  for (const item of handle.items) {
    let target = levels[item.side][item.band];
    if (live) target = Math.min(1, target * (item.band === 'high' ? 2.2 : item.band === 'mid' ? 1.5 : 1.15));
    if (calm) target = Math.min(target, 0.7) * 0.6; // softer and slower, and dark in silence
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

let runToken = 0;
async function run(starter, label) {
  stop();
  const token = ++runToken;
  setStatus('Starting…', false);
  try {
    const started = await starter();
    if (token !== runToken) { started.stop(); return; } // a newer start or a stop won the race
    source = started;
    setStatus(typeof label === 'function' ? label(started) : label, true);
    document.getElementById('demo').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  } catch (error) {
    if (token !== runToken) return;
    source = null;
    const cancelled = error?.name === 'NotAllowedError' || error?.name === 'AbortError';
    setStatus(cancelled ? 'Sharing cancelled. Ready' : error.message || 'Could not start audio', false);
  }
}

function stop() {
  runToken += 1;
  if (source) source.stop();
  source = null;
  setStatus('Ready', false);
}

const startDemo = () => run(async () => startDemoTrack({ audible: $('sound').checked }), 'Demo playing');
$('start').addEventListener('click', startDemo);
$('hero-start').addEventListener('click', startDemo);
$('stop').addEventListener('click', stop);
$('choose').addEventListener('click', () => $('file').click());
if (canShareTab()) {
  $('tab').addEventListener('click', () => run(() => startTab({ onEnded: stop }), 'Listening to your shared audio'));
} else {
  $('tab').hidden = true;
  $('tab-help').textContent = 'Sharing audio from another tab works in Chrome, Edge and Brave on a computer. Here, use the demo track or your own file.';
}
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
// Coming back with the Back button can restore a frozen page: reset it cleanly.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) { stop(); cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); }
});
