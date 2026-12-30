import { SHOT } from './moves';

// Stadium sound. Browsers only allow it after a click, so it starts at kick-off.
const FILES = ['crowd', 'cheer', 'siu', 'whistle', 'kick'];
const SEAM = 0.25; // the loops repeat this much at both ends, so they join cleanly
const KEY = 'match-sound';

let on = true;
try {
  on = localStorage.getItem(KEY) !== 'off';
} catch { /* storage is blocked: start with sound on */ }

let context;
let master;
let ambience;
let cheers;
let files;
let last = 0;
const buffers = {};
const playing = new Set();

const load = () => {
  files ??= FILES.map((name) => [name, fetch(`/sounds/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))]);
  files.forEach(([, file]) => file.catch(() => {})); // no sound is fine
  return files;
};
export const preloadSound = () => { if (on) load(); };

function loop(name, volume) {
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.connect(master);
  const source = context.createBufferSource();
  source.buffer = buffers[name];
  source.loop = true;
  source.loopStart = SEAM / 2;
  source.loopEnd = source.buffer.duration - SEAM * 1.5;
  source.connect(gain);
  source.start(0, SEAM / 2);
  gain.gain.setTargetAtTime(volume, context.currentTime, 0.5);
  return gain;
}

// Must run inside a click the first time.
export function wakeSound() {
  if (!on) return;
  if (context) {
    context.resume();
    return;
  }
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (!Context) return;
  context = new Context();
  master = context.createGain();
  master.gain.value = 0.8;
  const limit = context.createDynamicsCompressor();
  master.connect(limit).connect(context.destination);
  load().forEach(([name, file]) => file
    .then((data) => context.decodeAudioData(data))
    .then((buffer) => {
      buffers[name] = buffer;
      if (name === 'crowd') ambience = loop('crowd', QUIET);
      if (name === 'cheer') cheers = loop('cheer', 0);
    })
    .catch(() => {}));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) context.suspend();
    else if (on) context.resume();
  });
}

export const soundOn = () => on;
export function setSound(next) {
  on = next;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch { /* not remembered, still works */ }
  if (on) wakeSound();
  else context?.suspend();
}

function hit(name, volume) {
  if (!on || !buffers[name]) return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.value = volume;
  source.buffer = buffers[name];
  source.connect(gain).connect(master);
  source.onended = () => playing.delete(source);
  playing.add(source);
  source.start();
}

// How loud the crowd is, from a murmur while you read to a full roar.
const QUIET = 0.16;
function crowd(murmur, roar, seconds) {
  if (!context) return;
  ambience?.gain.setTargetAtTime(murmur, context.currentTime, seconds);
  cheers?.gain.setTargetAtTime(roar, context.currentTime, seconds);
}

export function startSound(index) {
  last = 0;
  if (index === 0) hit('whistle', 0.35);
}

export function followSound(t, move) {
  const passed = (time) => last < time && t >= time;
  move.touches.forEach((time) => passed(time) && hit('kick', time === SHOT.strike && move.goal ? 1 : 0.4));
  if (move.shout && passed(move.shout)) hit('siu', 1);
  last = t;

  if (move.goal && t >= move.goal) crowd(0.5, t < move.shout - 0.3 || t > move.shout + 0.9 ? 0.85 : 0.4, 0.12);
  else if (move.slow && t >= move.slow[0] && t < move.slow[1] + 0.8) crowd(0.5, move.goal ? 0.3 : 0.6, 0.22);
  else crowd(0.4, 0.05, 0.5);
}

export function settleSound() {
  crowd(QUIET, 0, 1.1);
}
export function cutSound() {
  playing.forEach((source) => source.stop());
  settleSound();
}
