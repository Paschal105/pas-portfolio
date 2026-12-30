// Poses are plain objects. Everything is in metres, relative to a player who
// stands at (x, f) and faces "forward": x = right, y = up, f = forward.

export const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
export const lerp = (a, b, w) => a + (b - a) * w;
export const smooth = (t, a, b) => {
  const s = clamp((t - a) / (b - a));
  return s * s * (3 - 2 * s);
};
// Rises between a and b, falls between c and d.
export const bump = (t, a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d));

const slope = (d0, d1) => (d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1));

function between(keys, i, s, pick) {
  const at = (k) => pick(keys[clamp(k, 0, keys.length - 1)]);
  const time = (k) => keys[clamp(k, 0, keys.length - 1)][0];
  const rate = (k) => (k < 0 || k >= keys.length - 1 ? 0 : (at(k + 1) - at(k)) / (time(k + 1) - time(k)));
  const h = time(i + 1) - time(i);
  const m0 = slope(rate(i - 1), rate(i)) * h;
  const m1 = slope(rate(i), rate(i + 1)) * h;
  const s2 = s * s;
  const s3 = s2 * s;
  return at(i) * (2 * s3 - 3 * s2 + 1) + m0 * (s3 - 2 * s2 + s) + at(i + 1) * (3 * s2 - 2 * s3) + m1 * (s3 - s2);
}

// Smooth curve through [time, value] keys that never overshoots. A value can
// be a number or a list of numbers.
export const track = (...keys) => (t) => {
  const last = keys.length - 1;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[last][0]) return keys[last][1];
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const s = (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
  const first = keys[0][1];
  return Array.isArray(first)
    ? first.map((_, n) => between(keys, i, s, (key) => key[1][n]))
    : between(keys, i, s, (key) => key[1]);
};

// Arms are [swing forward, out to the side, elbow bend]; feet are ankle points.
export const POSES = {
  idle: {
    x: 0, y: 0, f: 0, yaw: 0, tilt: 0,
    hip: 0.89, lean: 0.03, roll: 0, twist: 0,
    footL: [-0.13, 0.08, 0], footR: [0.13, 0.08, 0.02], toeL: 0, toeR: 0,
    armL: [0, 0.16, 0.2], armR: [0, 0.16, 0.2],
    headYaw: 0, headPitch: 0,
  },
};
const variant = (changes) => ({ ...POSES.idle, ...changes });

Object.assign(POSES, {
  defend: variant({
    hip: 0.76, lean: 0.38, footL: [-0.32, 0.08, 0.12], footR: [0.32, 0.08, -0.12],
    armL: [0.2, 0.7, 0.7], armR: [0.2, 0.7, 0.7], headPitch: -0.1,
  }),
  sit: variant({
    hip: 0.15, lean: -0.4, footL: [-0.24, 0.1, 0.78], footR: [0.22, 0.09, 0.55],
    toeL: -0.9, toeR: -0.5, armL: [-0.75, 0.35, 0.05], armR: [-0.75, 0.35, 0.05], headPitch: -0.3,
  }),
  lunge: variant({
    hip: 0.68, lean: 0.25, footL: [-0.15, 0.1, -0.5], footR: [0.12, 0.1, 0.62],
    toeR: -0.4, armL: [0.8, 0.5, 0.5], armR: [-0.7, 0.6, 0.5],
  }),
  keeper: variant({
    hip: 0.74, lean: 0.32, footL: [-0.34, 0.08, 0], footR: [0.34, 0.08, 0],
    armL: [0.35, 0.95, 0.5], armR: [0.35, 0.95, 0.5],
  }),
  dive: variant({
    hip: 0.92, lean: -0.05, footL: [-0.05, 0.3, -0.35], footR: [0.12, 0.1, -0.1],
    toeL: 0.9, toeR: 0.9, armL: [0.2, 2.85, 0.05], armR: [0.2, 2.85, 0.05],
  }),
  windUp: variant({
    hip: 0.84, lean: 0.12, roll: -0.12, twist: -0.4, footL: [-0.14, 0.08, 0.12], footR: [0.2, 0.52, -0.62],
    toeR: 1.1, armL: [0.7, 1.15, 0.2], armR: [-0.8, 0.4, 0.4],
  }),
  strike: variant({
    hip: 0.86, lean: 0.22, roll: -0.12, twist: 0.1, footL: [-0.16, 0.08, -0.05], footR: [0.06, 0.16, 0.42],
    toeR: 0.7, armL: [0.1, 1.2, 0.2], armR: [-0.2, 0.6, 0.3],
  }),
  follow: variant({
    hip: 0.9, lean: -0.08, roll: -0.05, twist: 0.45, footL: [-0.12, 0.1, -0.25], footR: [-0.12, 0.78, 0.66],
    toeL: 0.4, toeR: 0.5, armL: [-0.4, 0.9, 0.3], armR: [0.9, 0.5, 0.5],
  }),
  joy: variant({
    hip: 0.88, lean: -0.08, armL: [0.1, 2.55, 0.15], armR: [0.1, 2.55, 0.15], headPitch: 0.15,
  }),
  slide: variant({
    hip: 0.3, lean: -0.55, footL: [-0.2, 0.12, 0.35], footR: [0.12, 0.13, 0.98], toeL: -0.3, toeR: -0.3,
    armL: [-0.9, 0.5, 0.1], armR: [-0.5, 1.2, 0.3], headPitch: 0.1,
  }),
  trip: variant({
    hip: 0.62, lean: 0.95, footL: [-0.12, 0.38, -0.62], footR: [0.12, 0.3, -0.45], toeL: 1.2, toeR: 1.1,
    armL: [1.7, 0.4, 0.4], armR: [1.9, 0.4, 0.3], headPitch: 0.3,
  }),
  hurt: variant({
    hip: 0.15, lean: 0.35, footL: [-0.24, 0.1, 0.8], footR: [0.14, 0.09, 0.42],
    toeL: -0.8, toeR: -0.4, armL: [0.9, 0.1, 0.5], armR: [1.1, -0.05, 0.5], headPitch: -0.1,
  }),
  despair: variant({
    hip: 0.86, lean: -0.06, armL: [2.35, 0.55, 2.15], armR: [2.35, 0.55, 2.15], headPitch: -0.25,
  }),
  protest: variant({
    hip: 0.86, lean: 0.1, armL: [0.55, 0.45, 1.25], armR: [0.55, 0.45, 1.25],
  }),
  calling: variant({ hip: 0.86, armL: [0.2, 2.6, 0.2], armR: [0.4, 0.5, 0.9] }),
  wall: variant({ footL: [-0.1, 0.08, 0], footR: [0.1, 0.08, 0.02], armL: [0.4, -0.12, 0.45], armR: [0.4, -0.12, 0.45] }),
  leap: variant({
    hip: 0.93, lean: -0.1, footL: [-0.17, 0.24, -0.2], footR: [0.17, 0.2, -0.08], toeL: 0.9, toeR: 0.8,
    armL: [0.25, 2.5, 0.35], armR: [0.25, 2.5, 0.35], headPitch: 0.1,
  }),
  land: variant({
    hip: 0.7, lean: 0.16, footL: [-0.4, 0.08, 0.02], footR: [0.4, 0.08, 0.02],
    armL: [-0.5, 1.15, 0.1], armR: [-0.5, 1.15, 0.1], headPitch: 0,
  }),
  siu: variant({
    hip: 0.8, lean: -0.13, footL: [-0.42, 0.08, 0], footR: [0.42, 0.08, 0],
    armL: [-0.5, 0.62, 0.08], armR: [-0.5, 0.62, 0.08], headPitch: 0.16,
  }),
});

const mixAngle = (a, b, w) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * w;

export function mix(a, b, w) {
  if (w <= 0) return a;
  if (w >= 1) return b;
  const out = {};
  for (const key in a) {
    if (Array.isArray(a[key])) out[key] = a[key].map((v, i) => lerp(v, b[key][i], w));
    else out[key] = key === 'yaw' ? mixAngle(a.yaw, b.yaw, w) : lerp(a[key], b[key], w);
  }
  return out;
}

const STRIDE = 2.3; // metres covered by two steps
export const phaseAt = (distance) => distance / STRIDE;
const fraction = (v) => v - Math.floor(v);

function runningFoot(phase, side) {
  const p = fraction(phase);
  if (p < 0.38) {
    const s = p / 0.38; // on the ground, passing under the body
    return { foot: [side * 0.09, 0.08 + 0.07 * smooth(s, 0.6, 1), 0.42 - 0.87 * s], toe: 0.7 * smooth(s, 0.55, 1) - 0.2 * (1 - smooth(s, 0, 0.3)) };
  }
  const s = (p - 0.38) / 0.62; // swinging through
  const lift = Math.sin(Math.PI * s ** 0.75);
  return {
    foot: [side * 0.09, 0.08 + 0.07 * (1 - s) + 0.46 * lift, -0.45 + 0.87 * smooth(s, 0.05, 1)],
    toe: 1.3 * (1 - smooth(s, 0.35, 0.9)) - 0.2 * smooth(s, 0.8, 1),
  };
}

export function running(distance) {
  const phase = phaseAt(distance);
  const right = runningFoot(phase, 1);
  const left = runningFoot(phase + 0.5, -1);
  const swing = Math.cos(phase * Math.PI * 2);
  return variant({
    hip: 0.85 + 0.035 * Math.cos(phase * Math.PI * 4 - 2.6),
    lean: 0.26, roll: 0.05 * Math.sin(phase * Math.PI * 2), twist: 0.2 * swing,
    footL: left.foot, footR: right.foot, toeL: left.toe, toeR: right.toe,
    armL: [0.85 * swing, 0.2, 1.35], armR: [-0.85 * swing, 0.2, 1.35],
    headPitch: 0.1,
  });
}

// A player following a path, with the gait matched to their speed.
export function travel(path, t, standing = POSES.idle) {
  const [x, f, yaw] = path(t);
  const [xa, fa] = path(t - 0.04);
  const [xb, fb] = path(t + 0.04);
  const speed = Math.hypot(xb - xa, fb - fa) / 0.08;
  return { ...mix(standing, running(f + Math.abs(x) * 0.5), smooth(speed, 0.3, 3.2)), x, f, yaw };
}

export const toLocal = (pose, [x, y, f]) => {
  const dx = x - pose.x;
  const df = f - pose.f;
  const c = Math.cos(pose.yaw);
  const s = Math.sin(pose.yaw);
  return [dx * c + df * s, y - pose.y, df * c - dx * s];
};
export const toWorld = (pose, [x, y, f]) => {
  const c = Math.cos(pose.yaw);
  const s = Math.sin(pose.yaw);
  return [pose.x + x * c - f * s, pose.y + y, pose.f + f * c + x * s];
};

// Pulls one foot toward a point given in the player's own space.
export const reach = (pose, foot, target, w) =>
  w <= 0 ? pose : { ...pose, [foot]: pose[foot].map((v, i) => lerp(v, target[i], w)) };
