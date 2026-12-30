import { bump, clamp, lerp, mix, phaseAt, POSES, reach, smooth, toLocal, toWorld, track, travel } from './pose';

export const BALL = 0.13;
export const GOAL = { width: 7.32, height: 2.44, depth: 2, f: 52.5 };

// Where the player waits on each page, in metres up the pitch from the centre spot.
export const STOPS = [0, 6, 15, 24, 33, 33];
const STEP = 9;
const CELEBRATE = 13.4;

// Camera: [x, y, f, look x, look y, look f, lens angle]
const REST = [0.9, 1.25, 4.7, 0, 0.92, 0, 34];
const shifted = (f) => REST.map((v, i) => (i === 2 || i === 5 ? v + f : v));
const FINALE = [-0.9, 1.2, CELEBRATE - 5.7, 0.1, 1.25, CELEBRATE, 38];

const mixBall = (a, b, w) => a.map((v, i) => lerp(v, b[i], w));

// Ball at the feet: pushed ahead, caught up with, pushed again.
const atFeet = (player) => {
  const p = phaseAt(player.f + Math.abs(player.x) * 0.5);
  return toWorld(player, [0.08, BALL, 0.55 + 0.32 * Math.sin(Math.PI * (p - Math.floor(p)))]);
};
// At rest the right boot sits on top of the ball.
const PARKED = [0.17, BALL, 0.34];
const park = (player, ball, w) => {
  const [x, , f] = toLocal(player, ball);
  return reach({ ...player, toeR: lerp(player.toeR, -0.25, w) }, 'footR', [x, BALL * 2 + 0.075, f - 0.08], w);
};
const arc = (t, a, b, from, to, height) => {
  const s = clamp((t - a) / (b - a));
  return lerp(from, to, s) + height * 4 * s * (1 - s);
};

/* ---------- Page poses ---------- */

const breathe = (time) => ({
  ...POSES.idle,
  hip: 0.885 + 0.008 * Math.sin(time * 2),
  lean: 0.03 + 0.02 * Math.sin(time * 2),
  footL: [-0.15, 0.08, -0.06],
  armL: [0.05 * Math.sin(time * 1.1), 0.2, 0.3],
  armR: [-0.05 * Math.sin(time * 1.1), 0.2, 0.3],
  headYaw: 0.35 * Math.sin(time * 0.6),
  headPitch: 0.05 * Math.sin(time * 0.9),
});

function waiting(time) {
  const player = breathe(time);
  return { player: park(player, PARKED, 1), ball: PARKED };
}

// Keep-ups, one foot then the other.
function juggling(time) {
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
function celebrating(time) {
  const breath = Math.sin(time * 3.2);
  const player = {
    ...POSES.siu, f: CELEBRATE, yaw: Math.PI, hip: POSES.siu.hip + 0.006 * breath, lean: POSES.siu.lean - 0.02 * breath,
    armL: [-0.5, 0.62 + 0.03 * breath, 0.08], armR: [-0.5, 0.62 + 0.03 * breath, 0.08], headYaw: 0.12 * Math.sin(time * 0.7),
  };
  return { player, ball: [2.35, BALL, GOAL.f - STOPS[5] + 1.5] };
}

export function rest(page, time) {
  const pose = page === 5 ? celebrating(time) : page === 2 ? juggling(time) : waiting(time);
  return { ...pose, camera: page === 5 ? FINALE : REST };
}

/* ---------- Moves between pages ---------- */

// Every move starts from the waiting pose and, unless it is the shot, ends in it.
const settle = (t, end, player, ball) => {
  const started = smooth(t, 0, 0.3);
  const done = smooth(t, end - 0.45, end);
  const parked = [PARKED[0], BALL, PARKED[2] + STEP];
  let b = mixBall(PARKED, ball, started);
  b = mixBall(b, parked, done);
  const w = Math.max(1 - started, done);
  return { player: w > 0 ? park(player, b, w) : player, ball: b };
};

const kickOff = {
  duration: 2.75,
  wipeAt: 1.85,
  touches: [0.3, 0.9, 1.4, 1.8, 2.2],
  sample(t) {
    const path = track([0, [0, 0, 0]], [0.3, [0, 0.1, 0]], [1.1, [0.25, 2.6, 0]], [1.9, [-0.2, 6.6, 0]], [2.75, [0.05, 11.4, 0]]);
    const player = travel(path, t);
    const ball = mixBall(PARKED, atFeet(player), smooth(t, 0, 0.35));
    const camera = track(
      [0, REST],
      [1, [0.35, 0.8, 6.6, 0.1, 0.95, 2, 40]],
      [2, [0, 0.85, 9.1, 0, 0.95, 7, 50]],
      [2.75, [0, 1, 9.7, 0, 1.05, 8.5, 56]],
    )(t);
    return { player: park(player, ball, 1 - smooth(t, 0, 0.3)), ball, camera };
  },
};

const stepOver = {
  name: 'Step-over',
  duration: 5,
  slow: [1.55, 2.75],
  caption: [1.5, 3.3],
  touches: [0.35, 1.2, 2.6, 3.1, 3.6],
  sample(t) {
    const path = track(
      [0, [0, 0, 0]], [0.3, [0, 0.1, 0]], [1.2, [0, 2.7, 0]], [1.7, [0, 3.5, 0]], [2.5, [0, 4.1, 0]],
      [2.9, [-0.75, 5, 0.75]], [3.4, [-1.15, 6.5, 0]], [4.1, [-0.35, 8.4, -0.4]], [4.8, [0, STEP, 0]],
    );
    let player = travel(path, t);
    // Boot goes round the front of the ball: right, then left.
    const circle = (s, side) => [side * lerp(-0.12, 0.42, s), 0.12 + 0.24 * Math.sin(Math.PI * s), 0.42 + 0.5 * Math.sin(Math.PI * s)];
    player = reach(player, 'footR', circle(smooth(t, 1.62, 2.0), 1), bump(t, 1.5, 1.62, 2.02, 2.16));
    player = reach(player, 'footL', circle(smooth(t, 2.1, 2.46), -1), bump(t, 1.98, 2.1, 2.48, 2.6));
    const sway = bump(t, 1.6, 1.85, 1.95, 2.15) - bump(t, 2.05, 2.3, 2.4, 2.6);
    player = { ...player, roll: player.roll - sway * 0.28, twist: player.twist - sway * 0.35, hip: player.hip - 0.07 * Math.abs(sway) };

    const held = track([1.4, [0, BALL, 3.75]], [1.7, [0.02, BALL, 4.12]], [2.5, [0, BALL, 4.7]], [2.85, [-1.05, BALL, 5.75]], [3.2, [-1.25, BALL, 6.7]])(t);
    const ball = mixBall(atFeet(player), held, bump(t, 1.35, 1.6, 2.85, 3.2));

    const run = track([0, [4.6, 8.5, 2.1]], [1.3, [0.25, 5.9, Math.PI]], [1.75, [0.2, 5.75, Math.PI]], [2.1, [0.75, 5.7, Math.PI]], [2.5, [0.55, 5.8, Math.PI]], [2.9, [0.75, 5.95, Math.PI]]);
    let defender = { ...mix(POSES.defend, travel(run, t), 1 - smooth(t, 1, 1.4)) };
    const [x, f, yaw] = run(t);
    defender = { ...defender, x, f, yaw };
    // Wrong-footed, down he goes.
    const fall = smooth(t, 2.45, 3);
    defender = { ...mix(defender, { ...POSES.sit, x, f, yaw }, fall), headYaw: 1.1 * smooth(t, 2.7, 3.2) };

    const camera = track(
      [0, REST],
      [1.1, [3.4, 1.1, 5.2, 0.1, 0.85, 3.6, 38]],
      [1.9, [2.5, 0.65, 3.9, 0.1, 0.62, 4.7, 40]],
      [2.6, [1.9, 0.7, 3.1, 0, 0.75, 5.1, 44]],
      [3.4, [1.2, 1.1, 9.6, -0.6, 0.85, 6.4, 40]],
      [4.8, shifted(STEP)],
    )(t);
    return { ...settle(t, 4.8, player, ball), defender, camera };
  },
};

const roulette = {
  name: 'Roulette',
  duration: 4.9,
  slow: [1.55, 2.75],
  caption: [1.5, 3.3],
  touches: [0.35, 1.2, 1.75, 2.45, 3.2],
  sample(t) {
    const path = track(
      [0, [0, 0, 0]], [0.3, [0, 0.1, 0]], [1.2, [0, 2.7, 0]], [1.65, [0, 3.75, 0]], [2.1, [0.5, 4.5, Math.PI * 0.95]],
      [2.6, [1.1, 5.5, Math.PI * 1.9]], [3, [1.1, 6.5, Math.PI * 2]], [4, [0.35, 8.4, Math.PI * 2.1]], [4.7, [0, STEP, Math.PI * 2]],
    );
    let player = travel(path, t);
    const held = track([1.35, [0.05, BALL, 3.7]], [1.65, [0.1, BALL, 4.2]], [1.95, [0.4, BALL, 4.1]], [2.25, [1.05, BALL, 4.65]], [2.6, [1.35, BALL, 5.7]], [3, [1.2, BALL, 7]])(t);
    const ball = mixBall(atFeet(player), held, bump(t, 1.35, 1.6, 2.6, 3));
    const spin = bump(t, 1.55, 1.8, 2.45, 2.75);
    player = { ...player, hip: player.hip - 0.06 * spin, lean: lerp(player.lean, 0.1, spin), armL: mixBall(player.armL, [0.1, 1.15, 0.4], spin), armR: mixBall(player.armR, [0.1, 1.15, 0.4], spin) };
    // Sole of the right boot drags the ball back, then the left takes over.
    const top = ([x, y, f]) => toLocal(player, [x, y + BALL + 0.07, f]);
    player = reach(player, 'footR', top(ball), bump(t, 1.5, 1.65, 1.95, 2.08));
    player = reach(player, 'footL', top(ball), bump(t, 2.02, 2.14, 2.35, 2.5));

    const run = track([0, [-4.6, 9, -2.2]], [1.2, [-0.15, 5.9, Math.PI]], [1.65, [-0.1, 5.5, Math.PI]], [2.05, [-0.05, 5, Math.PI]], [2.7, [-0.2, 4.4, Math.PI]], [3.6, [-0.3, 4.2, Math.PI * 1.6]]);
    const [x, f, yaw] = run(t);
    let defender = mix(POSES.defend, travel(run, t), 1 - smooth(t, 1, 1.4));
    defender = mix(defender, POSES.lunge, bump(t, 1.7, 2, 2.9, 3.4));
    defender = { ...defender, x, f, yaw, headYaw: -1.1 * bump(t, 2.3, 2.7, 3.2, 3.6) };

    const camera = track(
      [0, REST],
      [1, [3.7, 1.7, 2.6, 0, 0.8, 3.2, 40]],
      [1.75, [3.5, 1.5, 2.6, 0.3, 0.7, 4.6, 38]],
      [2.6, [3.9, 0.7, 5.2, 0.5, 0.75, 5.1, 40]],
      [3.5, [2.2, 1.1, 10.2, 0.6, 0.85, 7, 40]],
      [4.7, shifted(STEP)],
    )(t);
    return { ...settle(t, 4.7, player, ball), defender, camera };
  },
};

const rainbow = {
  name: 'Rainbow flick',
  duration: 5.1,
  slow: [1.75, 2.9],
  caption: [1.7, 3.5],
  touches: [0.35, 1.2, 2.05, 3.1],
  sample(t) {
    const path = track(
      [0, [0, 0, 0]], [0.3, [0, 0.1, 0]], [1.2, [0, 2.5, 0]], [1.7, [0, 3.35, 0]], [2.1, [-0.05, 3.9, 0]],
      [2.5, [-0.7, 4.9, 0.55]], [2.9, [-1.05, 6.2, 0]], [3.5, [-0.35, 7.7, -0.35]], [4.2, [0, 8.7, 0]], [4.9, [0, STEP, 0]],
    );
    let player = travel(path, t);
    // Rolled up the back of the leg, then flicked with the heel.
    const held = [
      track([1.5, 0.05], [2.05, 0.1], [3.05, 0]).call(null, t),
      t < 2.05 ? track([1.7, BALL], [2.05, 0.6])(t) : t < 3.05 ? arc(t, 2.05, 3.05, 0.6, BALL, 2.5) : arc(t, 3.05, 3.4, BALL, BALL, 0.28),
      track([1.45, 3.65], [1.75, 3.5], [2.05, 3.3], [2.55, 5.4], [3.05, 7.4], [3.4, 8.2])(t),
    ];
    const ball = mixBall(atFeet(player), held, bump(t, 1.4, 1.7, 3.35, 3.7));
    const local = toLocal(player, ball);
    player = reach(player, 'footR', [0.1, local[1] - 0.02, local[2] - 0.17], bump(t, 1.62, 1.78, 2.05, 2.25));
    player = reach(player, 'footL', [-0.05, local[1] - 0.05, local[2] + 0.2], bump(t, 1.62, 1.78, 1.92, 2.02));
    const flick = bump(t, 1.7, 2, 2.1, 2.35);
    player = { ...player, y: 0.13 * flick, lean: player.lean + 0.3 * flick, toeR: lerp(player.toeR, 1.4, flick), armL: mixBall(player.armL, [0.3, 1.1, 0.4], flick), armR: mixBall(player.armR, [0.3, 1.1, 0.4], flick) };

    const run = track([0, [4.6, 9, 2.1]], [1.3, [0.15, 5.7, Math.PI]], [2.3, [0.15, 5.45, Math.PI]], [3.3, [0.3, 5.5, Math.PI * 2.05]]);
    const [x, f, yaw] = run(t);
    let defender = mix(POSES.defend, travel(run, t), 1 - smooth(t, 1, 1.4));
    // Stretches for it, nowhere near.
    const jump = bump(t, 2.2, 2.45, 2.55, 2.85);
    defender = mix(defender, POSES.joy, jump * 0.8);
    defender = { ...defender, x, f, yaw, y: 0.35 * jump, headPitch: 0.7 * bump(t, 2, 2.3, 2.7, 3.1) };

    const camera = track(
      [0, REST],
      [1.2, [3.6, 0.9, 3.6, 0, 0.85, 3.2, 38]],
      [2, [3.9, 0.6, 3.7, 0.1, 1.05, 4.1, 42]],
      [2.6, [4.1, 0.8, 5.6, 0, 1.5, 5.4, 50]],
      [3.4, [2.4, 1, 10.6, -0.2, 0.95, 7.2, 42]],
      [4.9, shifted(STEP)],
    )(t);
    return { ...settle(t, 4.9, player, ball), defender, camera };
  },
};

const NET = GOAL.f - STOPS[5];
export const SHOT = { strike: 2.2, goal: 3.0, target: [2.6, 1.85, NET + 1.75] };

const oneOnOne = {
  name: 'One on one',
  duration: 7.5,
  slow: [2.05, 3.05],
  caption: [0.5, 2],
  goal: SHOT.goal,
  goalCaption: [3.05, 4.6],
  shout: 5.32, // the crowd joins in as he lands
  shoutCaption: [5.34, 7.2],
  touches: [0.35, 0.9, 1.4, 2.2],
  sample(t) {
    const path = track(
      [0, [0, 0, 0]], [0.3, [0, 0.1, 0]], [1.1, [-0.3, 3.2, 0]], [1.8, [0.1, 6.6, 0]], [2.15, [0.15, 7.75, -0.12]],
      [2.6, [0.12, 8.2, -0.1]], [3.15, [0.1, 8.7, 0]], [4.7, [0.02, CELEBRATE - 0.75, 0]], [5.35, [0, CELEBRATE, -Math.PI]],
    );
    let player = travel(path, t);
    const place = { x: player.x, f: player.f, yaw: player.yaw };
    const shape = (pose, w) => { player = { ...mix(player, pose, w), ...place }; };
    shape(POSES.windUp, bump(t, 1.86, 2.06, 2.1, 2.2));
    shape(POSES.strike, bump(t, 2.1, 2.2, 2.22, 2.36));
    shape(POSES.follow, bump(t, 2.22, 2.42, 2.55, 2.95));
    // Run up, jump, half a turn in the air, and land facing the camera.
    const air = clamp((t - 4.72) / 0.64);
    shape(POSES.leap, smooth(t, 4.62, 4.88));
    shape(POSES.land, smooth(t, 5.14, 5.36));
    shape(POSES.siu, smooth(t, 5.42, 5.75));
    player.y = 4 * 0.52 * air * (1 - air);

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
    if (t > goal) {
      const s = t - goal;
      const drop = target[1] - 4 * s * s;
      const bounce = Math.max(0, s - 0.655);
      ball = [
        lerp(target[0], 2.35, smooth(s, 0, 0.8)),
        drop > BALL ? drop : BALL + Math.max(0, 0.3 * Math.sin(clamp(bounce / 0.4) * Math.PI)),
        target[2] - 0.25 * smooth(s, 0.05, 0.6),
      ];
    }

    const dive = smooth(t, 2.36, 2.95);
    const landed = smooth(t, 2.9, 3.2);
    const shuffle = Math.sin(t * 9) * 0.1 * (1 - smooth(t, 1.9, 2.2));
    const keeperF = track([0, NET - 1], [1.9, NET - 3], [2.4, NET - 3])(t);
    const keeper = {
      ...mix({ ...POSES.keeper, hip: 0.74 + shuffle * 0.3 }, POSES.dive, dive),
      x: shuffle + 0.75 * dive, f: keeperF, yaw: Math.PI,
      tilt: 1.42 * dive, y: 0.62 * bump(t, 2.36, 2.62, 2.7, 3.1) + 0.12 * landed,
    };

    const camera = track(
      [0, REST],
      [1, [2.6, 1.3, -1.2, 0, 1, 5, 42]],
      [1.9, [1.7, 0.75, 4.6, 0.3, 0.95, 10, 44]],
      [2.4, [1.6, 0.6, 5.9, 0.7, 1.1, 13, 46]],
      [2.95, [1.3, 0.8, 12.2, 1.5, 1.15, 19, 46]],
      [3.4, [1.4, 0.9, 12.6, 1.5, 1.1, 19, 44]],
      [4.2, [2.6, 1, 8.6, 0.6, 1.1, 14, 46]],
      [5, [0.7, 0.7, CELEBRATE - 4.8, 0, 1.6, CELEBRATE, 48]],
      [6.6, [0.1, 0.65, CELEBRATE - 4.4, 0, 1.65, CELEBRATE, 48]],
      [7.5, FINALE],
    )(t);
    return { player, ball, keeper, camera };
  },
};

export const MOVES = [kickOff, stepOver, roulette, rainbow, oneOnOne];

// Seconds of real time spent on a move: the middle runs in slow motion.
export const speedAt = (move, t) =>
  move.slow ? 1 - 0.55 * bump(t, move.slow[0] - 0.15, move.slow[0] + 0.1, move.slow[1] - 0.1, move.slow[1] + 0.15) : 1;
