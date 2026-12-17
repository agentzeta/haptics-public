import { mountDance } from './dancers.js?v=20261217f';
import { notes, songs } from './carol.js?v=20261217f';
import { startChristmas, startDemoTrack, startFile, startTab, canShareTab, follow } from './audio.js?v=20261217f';
import { PALETTES, buildScene, spawnWave, stepWaves } from './scene.js?v=20261217f';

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

const dance = mountDance($('cast'));
for(let i=0;i<33;i++) {
  const star = document.createElement('i');
  star.style.cssText='left:'+(3+i*37%94)+'%;top:'+(4+i*23%72)+'%;animation-delay:-'+i*.34+'s;width:'+(5+i%5*2)+'px';
  $('stars').append(star);
}
const indicators = document.querySelectorAll('#zones i');
function tick(now) {
  const live = Boolean(source);
  const position=source?.position && !source.solo ? source.position() : null;
  showCarol(now,position);
  const levels = live ? source.read() : idleLevels();
  dance(now,levels,position?.beats,!live || reducedMotion.matches);
  const calm = live && mode() === 'calm';
  ['low','mid','high'].forEach((band,i)=>{
    const strength = Math.max(levels.left[band],levels.right[band]);
    indicators[i].style.setProperty('--power',live ? Math.min(1,strength*[1.6,3,8][i])*(calm ? .6 : 1) : 0);
  });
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
async function run(starter, label, scroll=true) {
  stop();
  const token = ++runToken;
  setStatus('Starting…', false);
  try {
    const started = await starter();
    if (token !== runToken) { started.stop(); return; } // a newer start or a stop won the race
    source = started;
    updateButtons();
    setStatus(typeof label === 'function' ? label(started) : label, true);
    if (scroll) document.getElementById('demo').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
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
  updateButtons();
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

const keys = Object.keys(notes);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const buttons = keys.map((key,index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = key;
  button.setAttribute('aria-label', 'Ring '+key+' (key '+(index+1)+')');
  button.addEventListener('click',()=>ring(key));
  $('keys').append(button);
  return button;
});
let pressed='', until=0, lastNote, lastLight;
let song=songs[0];
const choices=songs.map((item,index)=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=item.title;
  button.setAttribute('aria-pressed',String(index===0));
  button.onclick=()=>{
    song=item;
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    carol();
  };
  $('songs').append(button);
  return button;
});
function updateButtons() {
  const playing = source?.position && !source.solo;
  $('carol').textContent = (playing ? '■  Stop ' : 'Play ')+song.title;
  $('replay').textContent = (playing ? 'Restart ' : '')+song.title;
  if(!playing) {
    lastNote=undefined;
    $('verse').textContent='Your turn · Tap a bell or press 1–5';
    $('elapsed').style.width='0%';
  }
}
function ring(key) {
  if(!source?.playKey) {
    stop();
    try {
      source=startChristmas({solo:true,audible:$('sound').checked});
      setStatus('Playing your bells',true);
    } catch { setStatus('Audio unavailable',false); return; }
  }
  source.playKey(key);
  pressed=key;
  until=performance.now()+260;
}
window.addEventListener('keydown',event=>{
  if(event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.matches('input,textarea,select')) return;
  if(/^[1-5]$/.test(event.key)) ring(keys[Number(event.key)-1]);
  if(event.key==='Escape') stop();
});
function showCarol(now,position) {
  let note;
  if(position) {
    const {current,progress}=position;
    note=current;
    $('elapsed').style.width=(100*progress)+'%';
    if(note && note!==lastNote) {
      $('verse').textContent=song.lyrics[note.line];
      lastNote=note;
      if(!reducedMotion.matches) $('spark').animate([{opacity:.95},{opacity:.18}],{duration:410});
    }
  }
  const active=now<until?pressed:note?.key;
  if(active!==lastLight) {
    buttons.forEach((b,i)=>b.classList.toggle('lit',keys[i]===active));
    $('spark').style.background=['#9cf3db','#ffc884','#ff937c','#fff2ac','#b5e1ff'][keys.indexOf(active)] || '#ffdc98';
    lastLight=active;
  }
}
function carol() {
  run(()=>startChristmas({song,audible:$('sound').checked,onEnded:()=>{
    stop();
    $('verse').textContent='Merry Christmas! Play it again or try your own tune.';
  }}),song.title,false);
}
$('carol').onclick=()=>source?.position && !source.solo ? stop() : carol();
$('replay').onclick=carol;
$('mute').onclick=()=>$('sound').click();
$('sound').addEventListener('change',()=>{
  $('mute').textContent=$('sound').checked?'Mute':'Unmute';
  $('mute').setAttribute('aria-pressed',String(!$('sound').checked));
});
for(let i=0;i<54;i++){
  const dot=document.createElement('i');
  dot.style.cssText='left:'+((i*37)%100)+'%;animation-delay:-'+i*.76+'s;animation-duration:'+(6+i%7)+'s';
  $('snow').append(dot);
}

const params = new URLSearchParams(location.search);
if (['soles', 'wrist', 'head', 'all'].includes(params.get('view'))) select(params.get('view'));
else select('all');
frame = requestAnimationFrame(tick);
window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); stop(); });
// Coming back with the Back button can restore a frozen page: reset it cleanly.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) { stop(); cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); }
});

