import { dive } from './falls';
import { atFeet, BALL, runner, shoot, siuuu, travel } from './gait';
import { bump, clamp, lerp, mix, POSES, reach, smooth, toLocal, track } from './pose';

export const GOAL = { width: 7.32, height: 2.44, depth: 2, f: 52.5 };

// Where the player waits on each page, in metres up the pitch from the centre spot.
export const STOPS = [0, 6, 15, 24, 33, 33];
export const STEP = 9;
export const CELEBRATE = 13.4;

// Camera: [x, y, f, look x, look y, look f, lens angle]
export const REST = [0.9, 1.25, 4.7, 0, 0.92, 0, 34];
export const shifted = (f) => REST.map((v, i) => (i === 2 || i === 5 ? v + f : v));
export const FINALE = [-0.9, 1.2, CELEBRATE - 5.7, 0.1, 1.25, CELEBRATE, 38];

export const mixBall = (a, b, w) => a.map((v, i) => lerp(v, b[i] ?? 0, w));

// At rest the right boot sits on top of the ball.
export const PARKED = [0.17, BALL, 0.34];
export const park = (player, ball, w) => {
  const [x, , f] = toLocal(player, ball);
  return reach({ ...player, toeR: lerp(player.toeR, -0.25, w) }, 'footR', [x, BALL * 2 + 0.075, f - 0.08], w);
};

/* ---------- Page poses ---------- */

// Looks somewhere, holds it, then looks somewhere else.
const glance = (time) => {
  const n = Math.floor(time / 2.3);
  const spot = (k) => Math.sin(k * 12.9898) * 0.42;
  return lerp(spot(n - 1), spot(n), smooth(time - n * 2.3, 0, 0.45));
};
// Standing with the weight drifting from one leg to the other.
export const breathe = (time) => {
  const sway = Math.sin(time * 0.62) * 0.75 + Math.sin(time * 0.97 + 1) * 0.25;
  const breath = Math.sin(time * 1.9);
  return {
    ...POSES.idle,
    hip: 0.925 - 0.006 * Math.abs(sway), hipX: 0.028 * sway, pelvis: [0, 0.03 * sway, 0.045 * sway],
    lean: 0.035 + 0.012 * breath, roll: -0.03 * sway, twist: 0.04 * Math.sin(time * 0.5),
    footL: [-0.15, 0.08, -0.06], kneeL: 0.18, kneeR: 0.18,
    armL: [0.04 + 0.04 * Math.sin(time * 0.8), 0.17 + 0.012 * breath, 0.32, 0.3], armR: [0.02 - 0.04 * Math.sin(time * 0.7), 0.17 + 0.012 * breath, 0.36, -0.3],
    headYaw: glance(time), headPitch: 0.03 * Math.sin(time * 0.7),
  };
};

function waiting(time) {
  const player = breathe(time);
  return { player: park(player, PARKED, 1), ball: PARKED };
}

// Keep-ups, one foot then the other.
export function juggling(time) {
  const beat = time / 0.62;
  const n = Math.floor(beat);
  const s = beat - n;
  const side = n % 2 ? 1 : -1;
  const kick = (left) => Math.max(0, 1 - Math.abs(left) / 0.34);
  const ease = (v) => v * v * (3 - 2 * v);
  const nowUp = ease(kick(s));
  const nextUp = ease(kick(1 - s));
  const up = { [side]: nowUp, [-side]: nextUp };
  let player = { ...breathe(time), hip: 0.86, headPitch: -0.35, headYaw: 0, armL: [0.1, 0.65, 0.5], armR: [0.1, 0.65, 0.5] };
  player = reach(player, 'footL', [-0.13, 0.4, 0.36], up[-1]);
  player = reach(player, 'footR', [0.13, 0.4, 0.36], up[1]);
  return { player, ball: [lerp(side, -side, s) * 0.13, 0.62 + 2.6 * s * (1 - s), 0.46] };
}

// Holding the landing of the "siuuu", chest out and breathing hard.
export function celebrating(time) {
  const breath = Math.sin(time * 3.2);
  const player = {
    ...POSES.siu, f: CELEBRATE, yaw: Math.PI, hip: POSES.siu.hip + 0.006 * breath, lean: POSES.siu.lean - 0.02 * breath,
    armL: [-0.5, 0.62 + 0.03 * breath, 0.08], armR: [-0.5, 0.62 + 0.03 * breath, 0.08], headYaw: 0.12 * Math.sin(time * 0.7),
  };
  return { player };
}

// Letting each other have it after a miss.
export function arguing(time) {
  const mine = smooth(Math.sin(time * 0.9), -0.25, 0.25); // whose turn it is
  const jab = Math.sin(time * 7);
  const stand = (x, side) => ({
    ...POSES.idle, x, f: CELEBRATE, yaw: side * 1.95, hip: 0.92, lean: 0.07,
    hipX: 0.03 * Math.sin(time * 1.1 + side), pelvis: [0, 0, 0.05 * Math.sin(time * 1.1 + side)],
    armL: [-0.35, 0.62, 1.35], armR: [-0.35, 0.62, 1.35],
  });
  const talk = (pose, w) => mix(pose, {
    ...pose, lean: 0.17, headPitch: 0.06 * jab, armR: [1.15 + 0.3 * jab, 0.2, 0.55], armL: [0.35 + 0.1 * jab, 0.45, 1.2],
  }, w);
  const doubt = (pose, w) => ({ ...pose, headYaw: 0.3 * Math.sin(time * 4.5) * w });
  return { player: doubt(talk(stand(0.52, 1), mine), 1 - mine), mate: doubt(talk(stand(-0.52, -1), 1 - mine), mine) };
}

// Two of them bouncing, arms round each other.
export function together(time) {
  const hop = Math.abs(Math.sin(time * 4.4));
  const one = (x, inner, outer) => ({
    ...POSES.idle, x, y: 0.16 * hop, f: CELEBRATE, yaw: Math.PI, toeL: 0.6 * hop, toeR: 0.6 * hop,
    [inner]: [-0.25, 1.5, 0.35], [outer]: [0.2, 2.5 + 0.15 * Math.sin(time * 8.8), 0.2], headPitch: 0.08,
  });
  // Facing the camera, his left arm is on the camera's left.
  return { player: one(0.36, 'armR', 'armL'), mate: one(-0.36, 'armL', 'armR') };
}

export const WIDE_BALL = [7.4, BALL, GOAL.f - STOPS[5] + 5.5]; // where a miss ends up
const AFTER = { goal: celebrating, argue: arguing, team: together };
export const IN_NET = [2.35, BALL, GOAL.f - STOPS[5] + 1.5];

export function rest(page, time, after = 'goal') {
  if (page === 5) return { ball: after === 'argue' ? WIDE_BALL : IN_NET, ...AFTER[after](time), camera: FINALE };
  return { ...(page === 2 ? juggling(time) : waiting(time)), camera: REST };
}

/* ---------- Moves between pages ---------- */

// Every move starts from the waiting pose and, unless it is the shot, ends in it.
export const settle = (t, end, player, ball) => {
  const started = smooth(t, 0, 0.3);
  const done = smooth(t, end - 0.45, end);
  const parked = [PARKED[0], BALL, PARKED[2] + STEP];
  let b = mixBall(PARKED, ball, started);
  b = mixBall(b, parked, done);
  const w = Math.max(1 - started, done);
  return { player: w > 0 ? park(player, b, w) : player, ball: b };
};

export const NET = GOAL.f - STOPS[5];
const SHOT = { strike: 2.2, goal: 3.0, target: [2.6, 1.85, NET + 1.75] };

export const siuuuCamera = (jump) => [
  [jump - 0.52, [2.6, 1, 8.6, 0.6, 1.1, 14, 46]],
  [jump + 0.28, [0.7, 0.7, CELEBRATE - 4.8, 0, 1.6, CELEBRATE, 48]],
  [jump + 1.88, [0.1, 0.65, CELEBRATE - 4.4, 0, 1.65, CELEBRATE, 48]],
  [jump + 2.78, FINALE],
];

// A ball that has hit the net: drops, bounces once and rests.
export const inNet = (target, goal) => (t) => {
  const s = Math.max(t - goal, 0);
  const fall = Math.sqrt((target[1] - BALL) / 4);
  const drop = target[1] - 4 * s * s;
  return [
    target[0] * lerp(1, 0.9, smooth(s, 0, 0.8)),
    drop > BALL ? drop : BALL + 0.3 * Math.max(0, Math.sin(clamp((s - fall) / 0.4) * Math.PI)),
    target[2] - 0.25 * smooth(s, 0.05, 0.6),
  ];
};

// The keeper comes off his line on his toes, then dives to one side.
const along = track([-0.1, 0], [0.1, 0.1], [0.28, 0.32], [0.55, 0.72], [0.8, 0.94], [1.15, 1.02]);
const over = track([-0.02, 0], [0.12, 0.12], [0.3, 0.62], [0.5, 1.2], [0.7, 1.46], [0.95, 1.5]);
const height = track([0.1, 0], [0.26, 0.24], [0.42, 0.5], [0.56, 0.42], [0.74, 0.12], [0.84, 0.16], [0.98, 0.12]);
const keepers = new Map();
export function keeping(t, { set, dive: at, side }) {
  if (!keepers.has(set)) {
    keepers.set(set, runner(
      { stand: POSES.keeper, from: Math.PI, face: [[0, 0.01, Math.PI]], flow: true },
      [0, 0.1, NET - 1], [set * 0.35, -0.22, NET - 1.6], [set * 0.7, 0.16, NET - 2.5], [set, 0, NET - 3], [set + 1, 0, NET - 3],
    ));
  }
  const pose = keepers.get(set)(t);
  // On his toes, low, hands ready.
  const bounce = Math.abs(Math.sin(t * 6)) * 0.02;
  const ready = {
    ...pose, hip: Math.min(pose.hip, 0.79) + bounce, lean: 0.33, twist: pose.twist * 0.4, armL: mixBall([...pose.armL], POSES.keeper.armL, 0.8), armR: mixBall([...pose.armR], POSES.keeper.armR, 0.8),
    footL: [pose.footL[0] - 0.08, pose.footL[1], pose.footL[2] * 0.7], footR: [pose.footR[0] + 0.08, pose.footR[1], pose.footR[2] * 0.7],
  };
  return dive(ready, t, at, side, { along, over, height });
}

export const oneOnOne = {
  name: 'One on one',
  duration: 7.5,
  slow: [2.05, 3.05],
  captions: [[0.5, 2, 'One on one'], [3.05, 4.6, 'GOAL!'], [5.34, 7.2, 'SIUUU!']],
  shot: SHOT,
  cues: [[5.32, 'siu', 1]], // the crowd joins in as he lands
  touches: [0.35, 0.9, 1.4, 2.2],
  sample(t) {
    const path = track(
      [0, [0, 0, 0]], [0.3, [0, 0.1, 0]], [1.1, [-0.3, 3.2, 0]], [1.8, [0.1, 6.6, 0]], [2.15, [0.15, 7.75, -0.12]],
      [2.6, [0.12, 8.2, -0.1]], [3.15, [0.1, 8.7, 0]], [4.7, [0.02, CELEBRATE - 0.75, 0]], [5.35, [0, CELEBRATE, -Math.PI]],
    );
    let player = travel(path, t);
    player = shoot(player, t, SHOT.strike);
    player = siuuu(player, t, 4.72);

    const { strike, goal, target } = SHOT;
    const spot = [0.22, BALL, 8.28];
    let ball = mixBall(PARKED, atFeet(player), smooth(t, 0, 0.3));
    ball = mixBall(ball, spot, smooth(t, 1.7, 2.1));
    if (t > strike) {
      const s = clamp((t - strike) / (goal - strike));
      ball = [
        lerp(spot[0], target[0], s) + 0.7 * Math.sin(Math.PI * s), // bends in from outside
        lerp(spot[1], target[1], s) + 0.55 * Math.sin(Math.PI * s),
        lerp(spot[2], target[2], s),
      ];
    }
    if (t > goal) ball = inNet(target, goal)(t);

    const keeper = keeping(t, { set: 1.9, dive: 2.36, side: 1 });

    const camera = track(
      [0, REST],
      [1, [2.6, 1.3, -1.2, 0, 1, 5, 42]],
      [1.9, [1.7, 0.75, 4.6, 0.3, 0.95, 10, 44]],
      [2.4, [1.6, 0.6, 5.9, 0.7, 1.1, 13, 46]],
      [2.95, [1.3, 0.8, 12.2, 1.5, 1.15, 19, 46]],
      [3.4, [1.4, 0.9, 12.6, 1.5, 1.1, 19, 44]],
      ...siuuuCamera(4.72),
    )(t);
    return { player, ball, keeper, camera };
  },
};

// Seconds of real time spent on a move: the middle runs in slow motion.
export const speedAt = (move, t) =>
  move.slow ? 1 - 0.38 * bump(t, move.slow[0] - 0.15, move.slow[0] + 0.1, move.slow[1] - 0.1, move.slow[1] + 0.15) : 1;
