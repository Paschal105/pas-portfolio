// Turns a path across the pitch into a person walking, jogging or sprinting along
// it, using the recorded strides in mocap.js.
import { CHANNELS, GAITS, JUMP } from './mocap';
import { bump, clamp, lerp, mix, mixAngle, POSES, smooth, toWorld, track } from './pose';

const at = Object.fromEntries(CHANNELS.map((name, i) => [name, i]));
const toPose = (v) => {
  const c = (name) => v[at[name]] / 1000;
  const limb = (S) => ({
    [`foot${S}`]: [c(`f${S}x`), c(`f${S}y`), c(`f${S}f`)], [`toe${S}`]: c(`toe${S}`), [`knee${S}`]: c(`knee${S}`),
    [`arm${S}`]: [c(`a${S}s`), c(`a${S}o`), c(`a${S}e`), c(`a${S}t`)],
  });
  return {
    ...POSES.idle, hip: c('hip'), hipX: c('hipX'), hipF: c('hipF'), pelvis: [c('pelP'), c('pelY'), c('pelR')],
    lean: c('lean'), twist: c('twist'), roll: c('roll'), ...limb('L'), ...limb('R'),
  };
};

// Smooth curve through equally spaced frames.
function frameAt(frames, where, loops) {
  const n = frames.length;
  const pick = (i) => frames[loops ? ((i % n) + n) % n : clamp(i, 0, n - 1)];
  const i = Math.floor(where);
  const s = where - i;
  const [a, b, c, d] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2)];
  return b.map((v, k) => v + 0.5 * s * (c[k] - a[k] + s * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + s * (3 * (v - c[k]) + d[k] - a[k]))));
}

const FASTEST = GAITS.at(-1)[0];
const shorter = (speed) => Math.max(0.45, Math.sqrt(Math.min(speed / GAITS[0][0], 1)));
const blendAt = (speed) => {
  let i = 0;
  while (i < GAITS.length - 2 && speed > GAITS[i + 1][0]) i++;
  return [GAITS[i], GAITS[i + 1], clamp((speed - GAITS[i][0]) / (GAITS[i + 1][0] - GAITS[i][0]))];
};
// Metres covered by two steps. Slow walks take shorter steps, sprints longer ones.
function strideAt(speed) {
  const [a, b, w] = blendAt(speed);
  return lerp(a[1], b[1], w) * shorter(speed) * Math.max(1, Math.sqrt(speed / FASTEST));
}
// phase 0 to 1 is one full stride; going is the direction of travel seen by the player.
function gait(phase, speed, going) {
  const [a, b, w] = blendAt(speed);
  const one = frameAt(a[2], phase * a[2].length, true);
  const two = frameAt(b[2], phase * b[2].length, true);
  const pose = toPose(one.map((v, i) => lerp(v, two[i], w)));
  const size = shorter(speed);
  const ahead = Math.cos(going);
  const across = Math.sin(going);
  const step = ([x, y, f]) => [x - f * size * across, lerp(0.08, y, size), f * size * ahead];
  // Leans into the run, more so when sprinting, but not when going backwards.
  const lean = (pose.lean + clamp((speed - FASTEST) * 0.06, 0, 0.16)) * lerp(0.35, 1, Math.max(ahead, 0));
  return { ...pose, lean, footL: step(pose.footL), footR: step(pose.footR) };
}

// For someone who decides where to go as he goes: moves his legs on by dt and
// gives the pose for his speed (vx, vf), with weight behind every change of pace.
export function stride(man, stand, dt) {
  const { x, f, yaw, vx, vf, ax, af } = man;
  const speed = Math.hypot(vx, vf);
  man.phase += (speed * dt) / strideAt(speed);
  const place = { x, f, yaw, phase: man.phase };
  if (speed < 0.05) return { ...stand, ...place };
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const pose = mix(stand, gait(man.phase, speed, Math.atan2(-(vx * c + vf * s), vf * c - vx * s)), smooth(speed, 0.1, 1.1));
  return { ...pose, ...place, lean: pose.lean + clamp((af * c - ax * s) * 0.028, -0.2, 0.2), tilt: clamp(ax * 0.035, -0.2, 0.2) };
}

export const BALL = 0.13;
// Ball at the feet: pushed ahead, caught up with, pushed again.
export const atFeet = (player) => {
  const p = player.phase ?? 0;
  return toWorld(player, [0.08, BALL, 0.55 + 0.32 * Math.sin(Math.PI * (p - Math.floor(p)))]);
};

const DT = 0.02;
// path(t) gives [x, f, yaw]. Works out every step once, so any moment can be shown.
export function walk(path, end, sync = []) {
  const count = Math.ceil(end / DT) + 3;
  const spots = Array.from({ length: count }, (_, i) => path(i * DT));
  const spot = (i) => spots[clamp(i, 0, count - 1)];
  const soften = (list, reach) => list.map((_, i) => {
    let x = 0;
    let f = 0;
    let sum = 0;
    for (let k = -reach; k <= reach; k++) {
      const w = reach + 1 - Math.abs(k);
      const v = list[clamp(i + k, 0, count - 1)];
      x += v[0] * w;
      f += v[1] * w;
      sum += w;
    }
    return [x / sum, f / sum];
  });
  const velocity = soften(spots.map((_, i) => [(spot(i + 1)[0] - spot(i - 1)[0]) / (2 * DT), (spot(i + 1)[1] - spot(i - 1)[1]) / (2 * DT)]), 3);
  const push = soften(velocity.map((_, i) => {
    const a = velocity[Math.max(i - 1, 0)];
    const b = velocity[Math.min(i + 1, count - 1)];
    return [(b[0] - a[0]) / (2 * DT), (b[1] - a[1]) / (2 * DT)];
  }), 8);
  let phase = 0.1;
  const steps = velocity.map(([vx, vf], i) => {
    const speed = Math.hypot(vx, vf);
    phase += (speed * DT) / strideAt(speed);
    return [phase, speed, push[i][0], push[i][1], vx, vf];
  });
  // Lines the steps up with a trick: right before it, and again right after it.
  // The jump from one to the other is halfway, where the trick hides it.
  const offsets = sync.map(([t, wanted]) => wanted - steps[Math.round(t / DT)][0]);
  steps.forEach((step, i) => {
    const which = sync.findIndex(([t], k) => k === sync.length - 1 || i * DT < (t + sync[k + 1][0]) / 2);
    if (which >= 0) step[0] += offsets[which] + 20;
  });
  const moment = (t) => {
    const where = clamp(t / DT, 0, count - 1.001);
    const i = Math.floor(where);
    return steps[i].map((v, k) => lerp(v, steps[i + 1][k], where - i));
  };
  return (t, stand = POSES.idle) => {
    const [x, f, yaw] = path(t);
    const [phase, speed, ax, af, vx, vf] = moment(t);
    const place = { x, f, yaw, phase };
    if (speed < 0.05) return { ...stand, ...place };
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const going = Math.atan2(-(vx * c + vf * s), vf * c - vx * s);
    const pose = mix(stand, gait(phase, speed, going), smooth(speed, 0.1, 1.1));
    // Weight: leans forward to speed up, back to brake, and into every turn.
    const lean = pose.lean + clamp((af * c - ax * s) * 0.028, -0.2, 0.2);
    return { ...pose, ...place, lean, tilt: clamp(ax * 0.035, -0.2, 0.2) };
  };
}

// Rounds off a path so nobody changes speed in an instant.
function flowing(path, end) {
  const REACH = 9;
  const spots = Array.from({ length: Math.ceil(end / DT) + 2 }, (_, i) => {
    const sum = [0, 0];
    for (let k = -REACH; k <= REACH; k++) path((i + k) * DT).forEach((v, n) => (sum[n] += v * (REACH + 1 - Math.abs(k))));
    return sum.map((v) => v / (REACH + 1) ** 2);
  });
  return (t) => {
    const where = clamp(t / DT, 0, spots.length - 1.001);
    const i = Math.floor(where);
    return spots[i].map((v, k) => lerp(v, spots[i + 1][k], where - i));
  };
}

// Someone running through [time, x, f] points. They look where they run, unless
// face says otherwise: [from, until, direction] or [from, until, direction, let go, done].
// turn adds a spin on top, flow rounds off every change of speed, and sync is
// [time, phase] pairs that say which foot is down when.
export function runner({ stand = POSES.idle, from = 0, face = [], turn = () => 0, sync, flow = false }, ...keys) {
  const keyed = track(...keys.map(([t, x, f]) => [t, [x, f]]));
  const end = keys.at(-1)[0];
  const count = Math.ceil(end / DT) + 2;
  const path = flow ? flowing(keyed, end) : keyed;
  // Heading, held while standing and smoothed so nobody snaps round.
  let heading = from;
  const raw = Array.from({ length: count }, (_, i) => {
    const [xa, fa] = path((i - 1) * DT);
    const [xb, fb] = path((i + 1) * DT);
    if (Math.hypot(xb - xa, fb - fa) / (2 * DT) > 0.9) heading = mixAngle(heading, Math.atan2(xa - xb, fb - fa), 1);
    return heading;
  });
  const yaws = raw.map((_, i) => {
    let sum = 0;
    let all = 0;
    for (let k = -11; k <= 11; k++) {
      sum += raw[Math.min(Math.max(i + k, 0), count - 1)] * (12 - Math.abs(k));
      all += 12 - Math.abs(k);
    }
    return sum / all;
  });
  const yawAt = (t) => {
    const where = Math.min(Math.max(t / DT, 0), count - 1.001);
    const i = Math.floor(where);
    const own = yaws[i] + (yaws[i + 1] - yaws[i]) * (where - i);
    return face.reduce((yaw, [a, b, to, c, d]) => mixAngle(yaw, to, smooth(t, a, b) * (c === undefined ? 1 : 1 - smooth(t, c, d))), own) + turn(t);
  };
  const steps = walk((t) => [...path(t), yawAt(t)], end, sync);
  const pose = (t) => steps(t, stand);
  pose.feet = (t) => atFeet(pose(t)); // where the ball is while they dribble it
  return pose;
}

const walks = new Map();
// The same, for a path made with track().
export function travel(path, t, stand) {
  const id = JSON.stringify(path.keys);
  if (!walks.has(id)) walks.set(id, walk(path, path.keys.at(-1)[0]));
  return walks.get(id)(t, stand);
}

/* ---------- Whole-body moves ---------- */

// Poses on a timeline, joined by one smooth curve instead of stop and start.
export function film(...keys) {
  const full = keys.map(([t, pose]) => [t, { ...POSES.idle, ...pose }]);
  const curves = Object.keys(POSES.idle).map((name) => {
    const wide = (v) => (name.startsWith('arm') ? [0, 1, 2, 3].map((i) => v[i] ?? 0) : v);
    return [name, track(...full.map(([t, pose]) => [t, wide(pose[name])]))];
  });
  return (t) => Object.fromEntries(curves.map(([name, curve]) => [name, curve(t)]));
}

// A struck ball: long last stride, planted foot, hip opens, then thigh, shin and
// foot arrive one after the other. Time 0 is the moment of contact.
export const kick = film(
  [-0.44, { hip: 0.9, lean: 0.16, twist: 0.1, footL: [-0.1, 0.35, -0.3], toeL: 0.8, footR: [0.12, 0.08, 0.12], armL: [-0.4, 0.3, 1.2], armR: [0.4, 0.3, 1.2], headPitch: -0.2 }],
  [-0.26, { hip: 0.89, lean: 0.03, twist: -0.32, pelvis: [0, -0.3, 0], footL: [-0.16, 0.17, 0.42], toeL: -0.3, footR: [0.15, 0.24, -0.6], toeR: 1.05, armL: [0, 1.15, 0.4], armR: [0.35, 0.35, 0.9], headPitch: -0.3 }],
  [-0.13, { hip: 0.86, lean: -0.08, twist: -0.42, roll: 0.1, pelvis: [0.05, -0.32, -0.05], footL: [-0.17, 0.08, 0.24], footR: [0.24, 0.6, -0.58], toeR: 1.5, kneeR: 0.35, armL: [-0.45, 1.5, 0.3], armR: [0.5, 0.35, 0.8], headPitch: -0.35 }],
  [-0.055, { hip: 0.86, lean: 0.02, twist: -0.25, roll: 0.12, pelvis: [0, -0.1, -0.08], footL: [-0.17, 0.08, 0.12], footR: [0.24, 0.4, -0.24], toeR: 1.2, kneeR: 0.25, armL: [-0.2, 1.4, 0.3], armR: [0.1, 0.4, 0.8], headPitch: -0.35 }],
  [0, { hip: 0.88, lean: 0.14, twist: -0.02, roll: 0.12, pelvis: [-0.05, 0.12, -0.08], footL: [-0.17, 0.08, 0.02], footR: [0.13, 0.17, 0.42], toeR: 0.8, armL: [0.25, 1.15, 0.35], armR: [-0.35, 0.5, 0.6], headPitch: -0.35 }],
  [0.12, { hip: 0.92, lean: 0.2, twist: 0.24, roll: 0.06, pelvis: [-0.14, 0.3, 0], footL: [-0.15, 0.1, -0.12], toeL: 0.25, footR: [0, 0.56, 0.7], toeR: 0.65, armL: [0.85, 0.7, 0.5], armR: [-0.7, 0.55, 0.5], headPitch: -0.2 }],
  [0.25, { hip: 0.94, lean: 0.16, twist: 0.34, pelvis: [-0.16, 0.34, 0], footL: [-0.13, 0.13, -0.24], toeL: 0.6, footR: [-0.06, 0.7, 0.6], toeR: 0.4, kneeR: 0.05, armL: [0.95, 0.45, 0.7], armR: [-0.75, 0.5, 0.6] }],
  [0.44, { hip: 0.9, lean: 0.14, twist: 0.18, pelvis: [-0.05, 0.15, 0], footL: [-0.12, 0.2, -0.42], toeL: 0.9, footR: [0.05, 0.3, 0.44], armL: [0.4, 0.35, 0.9], armR: [-0.3, 0.35, 0.9] }],
  [0.62, { hip: 0.89, lean: 0.14, footL: [-0.12, 0.36, -0.3], toeL: 0.9, footR: [0.1, 0.09, 0.22], armL: [-0.2, 0.3, 1], armR: [0.2, 0.3, 1] }],
);
export const keepPlace = (pose, next) => ({ ...next, x: pose.x, f: pose.f, yaw: pose.yaw, tilt: pose.tilt, phase: pose.phase });
export const act = (pose, shape, w) => (w <= 0 ? pose : keepPlace(pose, mix(pose, shape, w)));
export const shoot = (pose, t, strike) => act(pose, kick(t - strike), bump(t, strike - 0.42, strike - 0.24, strike + 0.4, strike + 0.72));

// Run up, jump, half a turn in the air, and land facing the camera. The path must
// take off at (0, CELEBRATE - 0.75) and turn him by half a circle.
const AIR = 0.64;
const siuArms = film(
  [-0.25, { armL: [-0.7, 0.35, 0.5], armR: [-0.7, 0.35, 0.5] }],
  [0.02, { armL: [1.2, 0.9, 0.5], armR: [1.2, 0.9, 0.5] }],
  [0.3, { armL: [0.5, 2.3, 0.35], armR: [0.5, 2.3, 0.35], headPitch: 0.1 }],
  [0.5, { armL: [0.1, 1.75, 0.2], armR: [0.1, 1.75, 0.2] }],
  [0.68, { armL: [-0.45, 0.95, 0.1], armR: [-0.45, 0.95, 0.1], headPitch: -0.05 }],
  [0.95, { armL: [-0.52, 0.66, 0.08], armR: [-0.52, 0.66, 0.08], headPitch: 0.16 }],
);
const siuBody = film([0.2, POSES.leap], [0.6, POSES.land], [0.78, { ...POSES.land, hip: 0.66, lean: 0.24 }], [1.15, POSES.siu], [1.5, POSES.siu]);
export function siuuu(player, t, jump) {
  const s = t - jump;
  if (s < -0.32) return player;
  const { up, down, frames } = JUMP;
  const where = s < 0 ? up + s / 0.06 : s < AIR ? up + (s / AIR) * (down - up) : down + (s - AIR) / 0.06;
  const { armL, armR, headPitch } = siuArms(s);
  let pose = { ...toPose(frameAt(frames, where, false)), armL, armR, headPitch };
  pose = mix(pose, { ...siuBody(s), armL, armR, headPitch }, smooth(s, 0.18, 0.56)); // legs go wide on the way down
  const air = clamp(s / AIR);
  return { ...act(player, pose, smooth(s, -0.32, -0.08)), y: 4 * 0.5 * air * (1 - air) };
}
