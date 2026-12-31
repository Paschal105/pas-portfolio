import { chooseIdle, IDLES } from './idles';
import { alive, forget } from './flesh';
import { rest, speedAt, STOPS } from './moves';
import { choose, PLAYS } from './plays';
import { mix, smooth } from './pose';

// The match as the 3D scene sees it. React starts moves; the scene plays them
// frame by frame and reports back through the callbacks.
export const match = {
  ready: false,
  page: 0,
  move: null,
  idle: false, // the move is something he does while someone reads the page
  t: 0,
  now: null,
  after: 'goal', // how the last attack ended, which decides what they do on the last page
  leftBehind: null, // everyone else stays on the pitch
  onWipe: null,
  onProgress: null,
  onDone: null,
};

let time = 0;
let fade = 1;
let before = null;

const OTHERS = ['defender', 'second', 'third', 'keeper', 'mate'];

// Moves are written relative to the page they start from.
const placed = (state, base) => {
  const out = {
    ball: [state.ball[0], state.ball[1], state.ball[2] + base],
    camera: state.camera.map((v, i) => (i === 2 || i === 5 ? v + base : v)),
  };
  for (const role of ['player', ...OTHERS]) if (state[role]) out[role] = { ...state[role], f: state[role].f + base };
  return out;
};
const others = (state) => Object.fromEntries(OTHERS.filter((role) => state[role]).map((role) => [role, state[role]]));

function begin(move, index, idle) {
  before = match.now;
  fade = 0;
  match.move = move;
  match.index = index;
  match.idle = idle;
  match.t = 0;
}
export const play = (index) => begin(choose(index), index, false);
export const playIdle = () => begin(chooseIdle(match.page, match.after), match.page, true);

// Go straight to a page, with nobody else on the pitch.
export function cutTo(page, after = 'goal') {
  match.move = null;
  match.idle = false;
  match.page = page;
  match.after = after;
  match.leftBehind = null;
  before = null;
  fade = 1;
  forget();
}

export function advance(dt, still) {
  time += still ? 0 : dt;
  let state;
  if (match.move) {
    const { move, index, idle } = match;
    match.t = Math.min(match.t + dt * speedAt(move, match.t), move.duration);
    match.onProgress?.(match.t, move);
    state = placed(move.sample(match.t), STOPS[index]);
    if (match.t >= move.duration && (idle || index > 0)) {
      if (!idle) {
        match.page = index + 1;
        match.leftBehind = others(state);
        match.after = move.after ?? 'goal';
      } else {
        match.after = move.after ?? match.after;
        if (match.leftBehind) delete match.leftBehind.mate;
      }
      match.move = null;
      match.idle = false;
      before = state;
      fade = 0;
      match.onDone?.();
    }
    if (idle) state = { ...match.leftBehind, ...state };
  } else {
    state = { ...match.leftBehind, ...placed(rest(match.page, time, match.after), STOPS[match.page]) };
  }
  fade = Math.min(fade + dt / 0.45, 1);
  if (before && fade < 1) {
    const w = smooth(fade, 0, 1);
    for (const role of ['player', 'mate']) if (state[role] && before[role]) state[role] = mix(before[role], state[role], w);
    for (const key of ['ball', 'camera']) {
      const old = before[key];
      state[key] = state[key].map((v, i) => old[i] + (v - old[i]) * w);
    }
  }
  const pace = still ? 0 : dt * (match.move ? speedAt(match.move, match.t) : 1);
  match.now = { ...state };
  for (const role of ['player', ...OTHERS]) if (state[role]) match.now[role] = alive(role, state[role], pace);
}

// Lets you start and scrub any move from the browser console while developing.
if (import.meta.env.DEV) {
  window.match = match;
  window.stage = (name, index) => (IDLES[name] ? begin(IDLES[name], index, true) : begin(PLAYS[name], index, false));
}
