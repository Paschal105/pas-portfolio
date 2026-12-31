// Stadium sound. Browsers only allow it after a click, so it starts at kick-off.
const FILES = ['crowd', 'cheer', 'siu', 'groan', 'whistle', 'kick'];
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

const during = (t, [from, until]) => t >= from && t < until;

// Quieter when it is only something he does while a page is being read.
export function followSound(t, move, idle = false) {
  const passed = (time) => last < time && t >= time;
  const level = idle ? 0.5 : 1;
  const { shot, touches, cues = [], loud = [], slow } = move;
  touches.forEach((time) => passed(time) && hit('kick', (time === shot?.strike ? 1 : 0.4) * level));
  cues.forEach(([time, name, volume]) => passed(time) && hit(name, volume * level));
  last = t;

  const shouting = cues.some(([time, name]) => name !== 'kick' && during(t, [time - 0.3, time + 0.9]));
  const swell = loud.find((range) => during(t, range));
  if (shot && t >= shot.goal) crowd(0.5 * level, (shouting ? 0.4 : 0.85) * level, 0.12);
  else if (shouting) crowd(0.4 * level, 0.1, 0.3);
  else if (swell) crowd(0.5 * level, swell[2] * level, 0.25);
  else if (slow && during(t, [slow[0], slow[1] + 0.8])) crowd(0.5, shot ? 0.3 : 0.6, 0.22);
  else crowd(idle ? QUIET : 0.4, idle ? 0 : 0.05, 0.5);
}

export function settleSound() {
  crowd(QUIET, 0, 1.1);
}
export function cutSound() {
  playing.forEach((source) => source.stop());
  settleSound();
}
