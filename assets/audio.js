/**
 * Audio for the public demo: a built-in soothing track generated in the browser,
 * or the visitor's own file. Both are analysed into three bands per stereo side.
 * Nothing is recorded or sent anywhere.
 */

export const BANDS = Object.freeze({
  low: [30, 180],
  mid: [180, 2000],
  high: [2000, 9000],
});

/** Average magnitude (0..1) of an FFT byte spectrum between two frequencies. */
export function bandLevel(bytes, binHz, [from, to]) {
  const a = Math.max(1, Math.floor(from / binHz));
  const b = Math.min(bytes.length - 1, Math.ceil(to / binHz));
  let sum = 0;
  for (let i = a; i <= b; i += 1) sum += bytes[i];
  return b >= a ? sum / ((b - a + 1) * 255) : 0;
}

/** Follows a value quickly up and slowly down, so touch feels smooth. */
export function follow(previous, target, up = 0.45, down = 0.08) {
  return previous + (target - previous) * (target > previous ? up : down);
}

function makeContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  return new Ctx();
}

function analysers(context, source) {
  const splitter = context.createChannelSplitter(2);
  const up = context.createGain();
  up.channelCount = 2;
  up.channelCountMode = 'explicit';
  up.channelInterpretation = 'speakers';
  source.connect(up);
  up.connect(splitter);
  return [0, 1].map((ch) => {
    const a = context.createAnalyser();
    a.fftSize = 2048;
    a.smoothingTimeConstant = 0.6;
    splitter.connect(a, ch);
    return a;
  });
}

/** Wraps analysis so callers just ask for levels each frame. */
function reader(context, pair) {
  const bytes = new Uint8Array(pair[0].frequencyBinCount);
  const binHz = context.sampleRate / pair[0].fftSize;
  return () => {
    const out = {};
    ['left', 'right'].forEach((side, i) => {
      pair[i].getByteFrequencyData(bytes);
      out[side] = {
        low: bandLevel(bytes, binHz, BANDS.low),
        mid: bandLevel(bytes, binHz, BANDS.mid),
        high: bandLevel(bytes, binHz, BANDS.high),
      };
    });
    return out;
  };
}

/**
 * A slow, warm generated track: a soft pad, a gentle heartbeat-like kick,
 * a light shimmer panned right and a plucked melody drifting left and right.
 */
export function startDemoTrack({ audible = true } = {}) {
  const context = makeContext();
  const master = context.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(audible ? 0.5 : 0, context.currentTime + 1.5);
  const out = context.createGain();
  master.connect(out);
  const speakers = context.createGain();
  speakers.gain.value = audible ? 1 : 0;
  out.connect(speakers).connect(context.destination);

  const bpm = 68;
  const beat = 60 / bpm;
  const chords = [[220, 277.18, 329.63], [196, 246.94, 293.66], [174.61, 220, 261.63], [196, 246.94, 329.63]];
  const melody = [659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25];
  let nextTime = context.currentTime + 0.1;
  let step = 0;
  const noise = context.createBuffer(1, context.sampleRate * 0.2, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;

  function pad(time, freqs) {
    const g = context.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(0.06, time + beat * 1.5);
    g.gain.linearRampToValueAtTime(0, time + beat * 4.2);
    const lp = context.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    g.connect(lp).connect(master);
    for (const f of freqs) {
      for (const detune of [-6, 6]) {
        const o = context.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        o.detune.value = detune;
        o.connect(g);
        o.start(time);
        o.stop(time + beat * 4.3);
      }
    }
  }
  function kick(time, pan) {
    const o = context.createOscillator();
    const g = context.createGain();
    const p = context.createStereoPanner();
    p.pan.value = pan;
    o.frequency.setValueAtTime(110, time);
    o.frequency.exponentialRampToValueAtTime(45, time + 0.25);
    g.gain.setValueAtTime(0.9, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.45);
    o.connect(g).connect(p).connect(master);
    o.start(time);
    o.stop(time + 0.5);
  }
  function shimmer(time, pan) {
    const s = context.createBufferSource();
    s.buffer = noise;
    const hp = context.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6000;
    const g = context.createGain();
    g.gain.setValueAtTime(0.18, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    const p = context.createStereoPanner();
    p.pan.value = pan;
    s.connect(hp).connect(g).connect(p).connect(master);
    s.start(time);
  }
  function pluck(time, freq, pan) {
    const o = context.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    const g = context.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(0.22, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, time + beat * 1.6);
    const p = context.createStereoPanner();
    p.pan.value = pan;
    o.connect(g).connect(p).connect(master);
    o.start(time);
    o.stop(time + beat * 1.7);
  }

  function schedule() {
    while (nextTime < context.currentTime + 0.3) {
      const bar = Math.floor(step / 4);
      if (step % 4 === 0) pad(nextTime, chords[bar % chords.length]);
      kick(nextTime, step % 2 ? 0.35 : -0.35);
      shimmer(nextTime + beat / 2, 0.7);
      if (step % 2 === 0) pluck(nextTime, melody[(step / 2) % melody.length], Math.sin(step / 3) * 0.7);
      nextTime += beat;
      step += 1;
    }
  }
  const timer = setInterval(schedule, 60);
  schedule();
  const read = reader(context, analysers(context, out));
  return {
    read,
    setAudible(on) {
      speakers.gain.setTargetAtTime(on ? 1 : 0, context.currentTime, 0.1);
      master.gain.setTargetAtTime(0.5, context.currentTime, 0.1);
    },
    stop() {
      clearInterval(timer);
      master.gain.setTargetAtTime(0, context.currentTime, 0.2);
      setTimeout(() => context.close(), 600);
    },
  };
}

/** True when this browser can capture another tab's or window's audio. */
export function canShareTab() {
  return Boolean(navigator.mediaDevices?.getDisplayMedia) && !/^((?!chrome|android|crios|edg).)*safari/i.test(navigator.userAgent);
}

/**
 * Audio from another browser tab or window (YouTube, Spotify web, SoundCloud…).
 * The browser shows its own picker listing open tabs and windows; the visitor chooses one
 * and ticks "Share tab audio". Only the audio is used; the video track is stopped at once.
 * The tab keeps playing through its own speakers, so nothing is routed out here.
 */
export async function startTab({ onEnded } = {}) {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: true,
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    preferCurrentTab: false,
    selfBrowserSurface: 'exclude',
    surfaceSwitching: 'include',
    systemAudio: 'include',
  });
  stream.getVideoTracks().forEach((t) => t.stop());
  const [track] = stream.getAudioTracks();
  if (!track) {
    stream.getTracks().forEach((t) => t.stop());
    throw new Error('No sound was shared. Choose a tab (not a window) and keep "Also share tab audio" on, then try again.');
  }
  const context = makeContext();
  const source = context.createMediaStreamSource(new MediaStream([track]));
  const read = reader(context, analysers(context, source));
  track.addEventListener('ended', () => onEnded?.());
  return {
    read,
    label: track.label || 'a browser tab',
    setAudible() {},
    stop() {
      track.stop();
      context.close();
    },
  };
}

/** The visitor's own track, played from a local file. */
export async function startFile(file, { audible = true, onEnded } = {}) {
  if (!file.type.startsWith('audio/')) throw new Error('Please choose an audio file.');
  const context = makeContext();
  const element = new Audio(URL.createObjectURL(file));
  element.crossOrigin = 'anonymous';
  const source = context.createMediaElementSource(element);
  const speakers = context.createGain();
  speakers.gain.value = audible ? 1 : 0;
  source.connect(speakers).connect(context.destination);
  const read = reader(context, analysers(context, source));
  element.addEventListener('ended', () => onEnded?.());
  await element.play();
  return {
    read,
    setAudible(on) {
      speakers.gain.setTargetAtTime(on ? 1 : 0, context.currentTime, 0.1);
    },
    stop() {
      element.pause();
      URL.revokeObjectURL(element.src);
      context.close();
    },
  };
}


import { perform, chime, songs } from './carol.js?v=20261217f';

export function startChristmas({ audible=true, onEnded, solo=false, song=songs[0] }) {
  const {beat,duration,score}=song;
  const ctx = makeContext();
  const bus = ctx.createGain();
  const speakers = ctx.createGain();
  speakers.gain.value = audible ? .72 : 0;
  bus.connect(speakers).connect(ctx.destination);
  const read = reader(ctx, analysers(ctx,bus));
  const epoch = ctx.currentTime + .08;
  let closed = false;
  if (!solo) {
    perform(ctx,bus,epoch,song);
    const end = ctx.createConstantSource();
    end.offset.value = 0;
    end.connect(bus);
    end.onended = () => { if(!closed) onEnded(); };
    end.start(epoch);
    end.stop(epoch+duration);
  }
  return {
    read, solo,
    playKey: key => chime(ctx,bus,key),
    position() {
      const elapsed=ctx.currentTime-epoch;
      const current=score.findLast(n=>n.at*beat<=elapsed);
      return {current, beats:Math.max(0,elapsed/beat), progress:Math.max(0,Math.min(1,elapsed/duration))};
    },
    stop() { closed=true; ctx.close(); },
    setAudible(on) { speakers.gain.setTargetAtTime(on ? .72 : 0,ctx.currentTime,.012); }
  };
}
