import { MOVES, rest, speedAt, STOPS } from './moves';
import { mix, smooth } from './pose';

// The match as the 3D scene sees it. React starts moves; the scene plays them
// frame by frame and reports back through the callbacks.
export const match = {
  ready: false,
  page: 0,
  move: null,
  t: 0,
  now: null,
  leftBehind: null, // the beaten opponent stays on the pitch
  onWipe: null,
  onProgress: null,
  onDone: null,
};

let time = 0;
let fade = 1;
let before = null;

// Moves are written relative to the page they start from.
const placed = (state, base) => {
  const person = (p) => p && { ...p, f: p.f + base };
  return {
    player: person(state.player),
    defender: person(state.defender),
    keeper: person(state.keeper),
    ball: [state.ball[0], state.ball[1], state.ball[2] + base],
    camera: state.camera.map((v, i) => (i === 2 || i === 5 ? v + base : v)),
  };
};

export function play(index) {
  before = match.now;
  fade = 0;
  match.move = MOVES[index];
  match.index = index;
  match.t = 0;
}

// Go straight to a page, with nobody else on the pitch.
export function cutTo(page) {
  match.move = null;
  match.page = page;
  match.leftBehind = null;
  before = null;
  fade = 1;
}

export function advance(dt, still) {
  time += still ? 0 : dt;
  let state;
  if (match.move) {
    const { move, index } = match;
    match.t = Math.min(match.t + dt * speedAt(move, match.t), move.duration);
    match.onProgress?.(match.t, move);
    state = placed(move.sample(match.t), STOPS[index]);
    if (match.t >= move.duration && index > 0) {
      match.leftBehind = { defender: state.defender, keeper: state.keeper };
      match.move = null;
      match.page = index + 1;
      before = state;
      fade = 0;
      match.onDone?.();
    }
  } else {
    state = { ...placed(rest(match.page, time), STOPS[match.page]), ...match.leftBehind };
  }
  fade = Math.min(fade + dt / 0.4, 1);
  if (before && fade < 1) {
    const w = smooth(fade, 0, 1);
    state.player = mix(before.player, state.player, w);
    state.ball = state.ball.map((v, i) => before.ball[i] + (v - before.ball[i]) * w);
  }
  match.now = state;
}

// Lets you scrub a move from the browser console while developing.
if (import.meta.env.DEV) window.match = match;
