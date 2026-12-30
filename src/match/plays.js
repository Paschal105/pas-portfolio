// What else can happen. The first trip through the site always plays MOVES;
// after that every page draws from these as well, so no two matches are alike.
import {
  arguing, BALL, CELEBRATE, FINALE, inNet, keeping, mixBall, MOVES, NET, PARKED, REST, settle, shifted, siuuu, siuuuCamera, STEP, together,
} from './moves';
import { bump, mix, phaseAt, POSES, reach, running, smooth, toLocal, toWorld, track } from './pose';

/* ---------- Building blocks ---------- */

const turnTo = (from, to, w) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * w;

// Someone running through [time, x, f] points. They look where they run, unless
// face says otherwise: [from, until, direction] or [from, until, direction, let go, done].
export function runner({ stand = POSES.idle, from = 0, face = [] }, ...keys) {
  const path = track(...keys.map(([t, x, f]) => [t, [x, f]]));
  const DT = 0.02;
  const count = Math.ceil(keys.at(-1)[0] / DT) + 2;
  const steps = Array.from({ length: count }, (_, i) => {
    const [xa, fa] = path((i - 1) * DT);
    const [xb, fb] = path((i + 1) * DT);
    return [xb - xa, fb - fa];
  });
  // Heading, held while standing and smoothed so nobody snaps round.
  let heading = from;
  const raw = steps.map(([dx, df]) => {
    if (Math.hypot(dx, df) / (2 * DT) > 0.9) heading = turnTo(heading, Math.atan2(-dx, df), 1);
    return heading;
  });
  const yaws = raw.map((_, i) => {
    let sum = 0;
    for (let k = -8; k <= 8; k++) sum += raw[Math.min(Math.max(i + k, 0), count - 1)];
    return sum / 17;
  });
  const yawAt = (t) => face.reduce(
    (yaw, [a, b, to, c, d]) => turnTo(yaw, to, smooth(t, a, b) * (c === undefined ? 1 : 1 - smooth(t, c, d))),
    yaws[Math.min(Math.max(Math.round(t / DT), 0), count - 1)],
  );
  let total = 0;
  const walked = steps.map(([dx, df], i) => {
    const yaw = yawAt(i * DT);
    const ahead = -dx * Math.sin(yaw) + df * Math.cos(yaw);
    total += (Math.hypot(dx, df) / 2) * (ahead < 0 ? -1 : 1); // backwards steps look like backwards steps
    return total;
  });
  const distance = (t) => {
    const at = Math.min(Math.max(t / DT, 0), count - 1.001);
    const i = Math.floor(at);
    return walked[i] + (walked[i + 1] - walked[i]) * (at - i);
  };
  const pose = (t) => {
    const [x, f] = path(t);
    const [dx, df] = steps[Math.min(Math.max(Math.round(t / DT), 0), count - 1)];
    const speed = Math.hypot(dx, df) / (2 * DT);
    return { ...mix(stand, running(distance(t)), smooth(speed, 0.3, 3.2)), x, f, yaw: yawAt(t) };
  };
  // Where the ball is while they dribble it.
  pose.feet = (t) => {
    const p = phaseAt(distance(t));
    return toWorld(pose(t), [0.08, BALL, 0.55 + 0.32 * Math.sin(Math.PI * (p - Math.floor(p)))]);
  };
  return pose;
}

const keepPlace = (pose, next) => ({ ...next, x: pose.x, f: pose.f, yaw: pose.yaw });
export const act = (pose, shape, w) => (w <= 0 ? pose : keepPlace(pose, mix(pose, shape, w)));

export const spot = (...place) => () => place;
// Follows the ball from one holder to the next: [leaves, arrives, holder, height, bend].
export function passing(t, first, ...legs) {
  let holder = first;
  for (const [a, b, next, height = 0, bend = 0] of legs) {
    if (t < a) break;
    if (t < b) {
      const s = (t - a) / (b - a);
      const ball = mixBall(holder(a), next(b), s);
      const over = 4 * s * (1 - s);
      return [ball[0] + bend * over, ball[1] + height * over, ball[2]];
    }
    holder = next;
  }
  return holder(t);
}

export const touch = (player, foot, ball, w) => {
  const [x, y, f] = toLocal(player, ball);
  return reach(player, foot, [x, y - 0.03, f - 0.16], w);
};
export function shoot(player, t, strike) {
  let p = act(player, POSES.windUp, bump(t, strike - 0.34, strike - 0.14, strike - 0.1, strike));
  p = act(p, POSES.strike, bump(t, strike - 0.1, strike, strike + 0.02, strike + 0.16));
  return act(p, POSES.follow, bump(t, strike + 0.02, strike + 0.22, strike + 0.35, strike + 0.75));
}
const start = (t, player, ball) => settle(t, 1e6, player, ball);

const AWAY = Math.PI; // the way the opponents face
const lunging = (pose, t, at, side) => act(pose, { ...POSES.lunge, roll: -0.25 * side }, bump(t, at, at + 0.25, at + 0.8, at + 1.3));

/* ---------- Beating a defender ---------- */

// Ball down one side, player down the other.
const knock = (() => {
  const P = runner({ face: [[4, 4.6, 0]] }, [0, 0, 0], [0.3, 0, 0.1], [1.2, 0, 2.7], [1.7, 0.05, 3.7], [2.1, 0.7, 4.5], [2.6, 1.25, 6], [3.1, 0.6, 7.5], [4, 0.05, 8.75], [4.7, 0, STEP]);
  const D = runner({ stand: POSES.defend, from: AWAY, face: [[1.1, 1.4, AWAY, 2.7, 3.1]] }, [0, 4.4, 8.6], [1.3, 0.1, 5.6], [1.8, 0.05, 5.4], [2.3, -0.4, 5.3], [2.8, -0.45, 5.5], [3.6, 0.1, 6.8], [4.2, 0.4, 7.2]);
  return {
    name: 'Knock and run', captions: [[1.7, 3.4, 'Round the other side']],
    duration: 4.9, slow: [1.6, 2.6], touches: [0.35, 1.2, 1.76, 3.2],
    sample(t) {
      const ball = passing(t, P.feet, [1.76, 3, P.feet, 0.12, -1.5]);
      const player = touch(P(t), 'footR', P.feet(1.76), bump(t, 1.62, 1.76, 1.8, 1.95));
      const defender = { ...lunging(D(t), t, 1.8, -1), headYaw: 1.1 * bump(t, 1.8, 2, 2.3, 2.6) - 1.1 * bump(t, 2.3, 2.6, 2.8, 3.1) };
      const camera = track([0, REST], [1.1, [-3.4, 1.7, 3, 0, 0.8, 3.6, 42]], [2, [-3.6, 1.9, 4, 0.1, 0.6, 5.2, 46]], [2.9, [-2.6, 1.3, 9.6, 0.4, 0.8, 6.6, 44]], [4.7, shifted(STEP)])(t);
      return { ...settle(t, 4.7, player, ball), defender, camera };
    },
  };
})();

// One foot to the other, straight past him.
const croqueta = (() => {
  const P = runner({ face: [[0, 0.1, 0]] }, [0, 0, 0], [0.3, 0, 0.1], [1.2, 0, 2.6], [1.6, 0.12, 3.45], [1.8, 0.05, 3.8], [2.1, -0.62, 4.15], [2.4, -0.85, 4.9], [3, -0.75, 6.5], [3.9, -0.1, 8.6], [4.6, 0, STEP]);
  const D = runner({ stand: POSES.defend, from: AWAY, face: [[1.1, 1.4, AWAY]] }, [0, -4.6, 8.8], [1.3, 0, 5.6], [1.7, 0.05, 5.1], [2.1, 0.55, 4.8], [3, 0.6, 4.75]);
  const right = spot(0.34, BALL, 4.2);
  const left = spot(-0.78, BALL, 4.5);
  return {
    name: 'La croqueta', captions: [[1.5, 3.3, 'La croqueta']],
    duration: 4.8, slow: [1.5, 2.5], touches: [0.35, 1.2, 1.76, 2.04, 3],
    sample(t) {
      const ball = passing(t, P.feet, [1.45, 1.74, right], [1.76, 2, left], [2.04, 2.55, P.feet]);
      let player = P(t);
      player = touch(player, 'footR', ball, bump(t, 1.58, 1.72, 1.8, 1.96));
      player = touch(player, 'footL', ball, bump(t, 1.86, 1.99, 2.08, 2.24));
      const glide = bump(t, 1.6, 1.8, 2, 2.25);
      player = { ...player, roll: player.roll + 0.2 * glide, hip: player.hip - 0.05 * glide, armL: mixBall(player.armL, [0.1, 0.9, 0.5], glide), armR: mixBall(player.armR, [0.1, 0.9, 0.5], glide) };
      const defender = { ...lunging(D(t), t, 1.75, 1), headYaw: -0.9 * bump(t, 2, 2.3, 3, 3.5) };
      const camera = track([0, REST], [1.1, [-2.9, 0.9, 5.4, 0, 0.8, 3.4, 40]], [1.8, [-2.5, 0.55, 6.2, -0.1, 0.6, 4.4, 42]], [2.5, [-2.6, 0.7, 7.6, -0.5, 0.75, 5, 44]], [3.4, [-1, 1.1, 11, -0.4, 0.85, 7, 40]], [4.6, shifted(STEP)])(t);
      return { ...settle(t, 4.6, player, ball), defender, camera };
    },
  };
})();

const nutmeg = (() => {
  const P = runner({ face: [[4, 4.6, 0]] }, [0, 0, 0], [0.3, 0, 0.1], [1.2, 0, 2.6], [1.7, 0, 3.55], [2.1, 0.7, 4.3], [2.5, 1, 5.6], [2.95, 0.45, 6.9], [3.9, 0, 8.7], [4.6, 0, STEP]);
  const D = runner({ stand: POSES.defend, from: AWAY, face: [[1.1, 1.4, AWAY]] }, [0, 4.4, 8.8], [1.4, 0.02, 5.5], [3, 0.02, 5.4]);
  return {
    name: 'Nutmeg', captions: [[1.7, 3.4, 'Nutmeg']],
    duration: 4.8, slow: [1.65, 2.6], touches: [0.35, 1.2, 1.8, 3],
    sample(t) {
      const ball = passing(t, P.feet, [1.8, 2.35, spot(0, BALL, 6.4)], [2.35, 2.95, P.feet]);
      const player = touch(P(t), 'footR', P.feet(1.8), bump(t, 1.66, 1.8, 1.84, 2));
      const late = bump(t, 2.1, 2.35, 3.2, 3.8);
      let defender = D(t);
      defender = { ...defender, lean: defender.lean + 0.45 * late, headPitch: -0.5 * late, armL: mixBall(defender.armL, [0.9, 0.3, 0.3], late), armR: mixBall(defender.armR, [0.9, 0.3, 0.3], late) };
      const camera = track([0, REST], [1.1, [2.9, 0.8, 5.8, 0, 0.8, 3.4, 40]], [1.8, [1.7, 0.42, 7.9, 0, 0.6, 5, 40]], [2.5, [1.9, 0.5, 9, 0.2, 0.7, 5.6, 42]], [3.4, [1.4, 1.1, 11.4, 0.1, 0.85, 7.4, 40]], [4.6, shifted(STEP)])(t);
      return { ...settle(t, 4.6, player, ball), defender, camera };
    },
  };
})();

/* ---------- When it goes wrong ---------- */

// Beats one man, loses it to the second, and a teammate wins it back.
const robbed = (() => {
  const P = runner({ face: [[7.4, 8.1, 0]] }, [0, 0, 0], [0.3, 0, 0.1], [1.2, 0, 2.6], [1.8, 0.7, 4.1], [2.3, 1, 5], [2.8, 0.8, 5.2], [3.7, 0.2, 3.4], [4.7, -0.5, 1.6], [5.5, -0.5, 1.7], [6.2, 0, 3.1], [7.5, 0, 8], [8.2, 0, STEP]);
  const D = runner({ stand: POSES.defend, from: AWAY }, [0, -4.4, 8.6], [1.3, -0.1, 5.4], [1.9, -0.3, 4.9], [2.7, -0.6, 4.6], [4.4, -1.8, 2.6], [5, -1.9, 2.4]);
  const S = runner({ stand: POSES.defend, from: AWAY }, [0, 5.4, 10], [1.7, 1.7, 7.2], [2.35, 1.35, 6.1], [2.8, 1.45, 4.6], [3.7, 1.5, 1.4], [4.6, 1, -1.8], [5, 0.95, -2.5], [6, 0.95, -2.6]);
  const M = runner({ from: 0, face: [[5.1, 5.5, 0]] }, [0, -1.6, -8], [3, -1.2, -6.4], [4.2, 0, -4.4], [4.75, 0.7, -3.3], [5.2, 0.35, -2.7], [6.4, 0.2, -2.3]);
  return {
    name: 'Dispossessed', captions: [[2.45, 4, 'Loses it'], [4.7, 6.3, 'Wins it back']],
    duration: 8.4, touches: [0.35, 1.2, 2.4, 4.7, 5.7], cues: [[2.45, 'groan', 0.7]], loud: [[4.6, 7, 0.6]],
    sample(t) {
      const ball = passing(t, P.feet, [2.4, 2.75, S.feet], [4.7, 5.25, M.feet, 0.15], [5.7, 6.4, P.feet, 0.35]);
      let player = P(t);
      const stumble = bump(t, 2.35, 2.6, 2.8, 3.2);
      player = { ...player, lean: player.lean + 0.35 * stumble, armL: mixBall(player.armL, [0.7, 1, 0.4], stumble), armR: mixBall(player.armR, [0.7, 1, 0.4], stumble) };
      const defender = lunging(D(t), t, 1.6, -1);
      const second = act(S(t), POSES.sit, smooth(t, 4.72, 5.05));
      let mate = act(M(t), POSES.slide, bump(t, 4.35, 4.62, 4.8, 5.2));
      mate = touch(mate, 'footR', M.feet(5.7), bump(t, 5.55, 5.7, 5.74, 5.95));
      const camera = track(
        [0, REST], [1.2, [3.8, 1.3, 3.6, 0.1, 0.85, 3.6, 42]], [2.4, [4.4, 1.3, 3.8, 1, 0.75, 5.2, 42]], [3.5, [4.9, 1.4, -0.6, 1, 0.75, 1.6, 46]],
        [4.7, [4.3, 0.9, -4.4, 0.7, 0.65, -2.4, 46]], [5.7, [3.6, 1.2, -4.8, 0, 0.85, -0.6, 46]], [6.7, [2.6, 1.2, 8.2, 0, 0.9, 4.8, 44]], [8.2, shifted(STEP)],
      )(t);
      return { ...settle(t, 8.2, player, ball), defender, second, mate, camera };
    },
  };
})();

// Brought down. The next page is the free kick.
const foul = (() => {
  const P = runner({ face: [[0, 0.1, 0]] }, [0, 0, 0], [0.3, 0, 0.1], [1.2, 0, 2.8], [1.9, 0.05, 4.5], [2.4, 0.15, 5.7], [2.8, 0.2, 6.1], [4.7, 0.2, 6.15], [6.6, 0, STEP]);
  const D = runner({ stand: POSES.protest, from: AWAY, face: [[2.9, 3.4, -0.35]] }, [0, 4.6, 7.4], [1.5, 1.8, 5.5], [2, 0.5, 4.95], [2.5, -0.5, 4.6], [3.4, -0.7, 4.6]);
  return {
    name: 'Fouled', captions: [[2.15, 4, 'Foul!'], [4.4, 6.2, 'Free kick']], leadsTo: 'freeKick',
    duration: 6.8, slow: [1.8, 2.7], touches: [0.35, 1.2, 2.05], cues: [[2.1, 'groan', 0.8], [2.45, 'whistle', 0.4]], loud: [[2.2, 3.6, 0.45]],
    sample(t) {
      const ball = passing(t, P.feet, [2, 3.4, spot(1.1, BALL, 9.4)], [5, 6.4, spot(0.17, BALL, 9.34)]);
      let player = act(P(t), POSES.trip, bump(t, 1.98, 2.25, 2.4, 2.7));
      player = act(player, POSES.hurt, bump(t, 2.4, 2.75, 4.2, 4.8));
      const ouch = bump(t, 2.7, 3, 4, 4.4);
      player = { ...player, y: 0.28 * bump(t, 2, 2.2, 2.25, 2.55), lean: player.lean + 0.12 * Math.sin(t * 5) * ouch };
      let defender = act(D(t), POSES.slide, bump(t, 1.55, 1.85, 2.4, 2.9));
      defender = { ...defender, headYaw: 0.35 * Math.sin(t * 5) * smooth(t, 3.2, 3.5) };
      const camera = track([0, REST], [1.1, [3.2, 0.9, 5.4, 0, 0.8, 3.4, 40]], [2, [2.9, 0.5, 6.9, 0.2, 0.6, 5, 42]], [2.8, [2.1, 0.7, 8.9, 0.1, 0.5, 5.8, 40]], [4.2, [1.4, 0.8, 9.2, 0.1, 0.6, 5.9, 38]], [6.6, shifted(STEP)])(t);
      return { ...settle(t, 6.6, player, ball), defender, camera };
    },
  };
})();

/* ---------- In front of goal ---------- */

const SCORED = { goal: 'GOAL!', siu: 'SIUUU!' };
const siuuuEnding = (jump) => ({ duration: jump + 2.78, cues: [[jump + 0.6, 'siu', 1]] });

const freeKick = (() => {
  const JUMP = 6.5;
  const P = runner(
    { face: [[0, 0.1, 0, 3.4, 3.9], [JUMP - 0.6, JUMP - 0.1, 0], [JUMP + 0.02, JUMP + 0.63, -Math.PI]] },
    [0, 0, 0], [0.4, 0, -0.05], [1.5, -0.95, -2.3], [2.4, -0.95, -2.3], [3.1, -0.12, -0.25], [3.4, 0, 0.3], [4.2, 0.9, 2.6], [5, 1.9, 7], [5.7, 1.5, 10.2], [JUMP, 0.02, CELEBRATE - 0.75], [JUMP + 0.63, 0, CELEBRATE],
  );
  // The wall trudges off once it is in.
  const [W1, W2, W3] = [-0.62, 0, 0.62].map((x) => runner({ stand: POSES.wall, from: AWAY }, [0, x, 9.1], [4.7, x, 9.1], [5.5, x - 1.6, 8.2], [7.2, x - 7, 5]));
  const shot = { strike: 3.15, goal: 4.15, target: [2.75, 1.95, NET + 1.7] };
  return {
    name: 'Free kick', ...siuuuEnding(JUMP), shot, slow: [3, 4.1], touches: [3.15], loud: [[2.2, 3, 0.45]],
    captions: [[0.5, 2.4, 'Free kick'], [4.2, 5.7, SCORED.goal], [JUMP + 0.62, JUMP + 2.5, SCORED.siu]],
    sample(t) {
      const ball = passing(t, spot(...PARKED), [shot.strike, shot.goal, inNet(shot.target, shot.goal), 1.35, -1.5]);
      const player = siuuu(shoot(P(t), t, shot.strike), t, JUMP);
      const wall = (W, late) => ({ ...act(W(t), { ...POSES.leap, armL: POSES.wall.armL, armR: POSES.wall.armR }, 0.5 * bump(t, 3.3 + late, 3.5, 3.6, 3.85 + late)), y: 0.42 * bump(t, 3.3 + late, 3.5 + late, 3.55 + late, 3.85 + late), headYaw: 0.2 * Math.sin(t * 2 + late * 60) });
      const started = start(t, player, ball);
      const camera = track(
        [0, REST], [1.4, [1.6, 1.5, -5.6, 0, 1, 4, 40]], [2.6, [1.1, 1.3, -5, 0.2, 1.15, 6, 40]], [3.3, [0.9, 1.4, -3.2, 0.6, 1.5, 9, 42]],
        [4.1, [1.2, 1.1, 11.4, 1.5, 1.3, 19, 48]], [5, [2.8, 1.2, 11.6, 1.2, 1.1, 18, 46]], ...siuuuCamera(JUMP),
      )(t);
      return { ...started, defender: wall(W1, 0), second: wall(W2, 0.03), third: wall(W3, 0.01), keeper: keeping(t, { set: 2, dive: 3.65, side: 1 }), camera };
    },
  };
})();

// Takes them both on, and it comes off.
const solo = (() => {
  const JUMP = 6.4;
  const P = runner(
    { face: [[JUMP - 0.6, JUMP - 0.1, 0], [JUMP + 0.02, JUMP + 0.63, -Math.PI]] },
    [0, 0, 0], [0.3, 0, 0.1], [1.1, 0, 2.5], [1.7, 0.85, 4.2], [2.2, 0.85, 5.5], [2.8, -0.75, 7.1], [3.4, -0.75, 8.6], [4, -0.1, 9.9], [4.6, 0, 10.4], [5.4, 0.1, 11], [JUMP, 0.02, CELEBRATE - 0.75], [JUMP + 0.63, 0, CELEBRATE],
  );
  const D = runner({ stand: POSES.defend, from: AWAY, face: [[1, 1.3, AWAY]] }, [0, -3, 9], [1.2, 0, 5.4], [1.8, -0.35, 5], [2.6, -0.4, 4.9]);
  const S = runner({ stand: POSES.defend, from: AWAY, face: [[1.6, 2, AWAY]] }, [0, 3, 12], [1.9, 0.6, 8.3], [2.5, 0.8, 7.4], [3.1, 1.1, 5.6], [3.9, 1.3, 4.5]);
  const shot = { strike: 4, goal: 4.65, target: [-2.7, 0.55, NET + 1.65] };
  return {
    name: 'Takes them on', ...siuuuEnding(JUMP), shot, slow: [1.5, 2.9], touches: [0.35, 1.3, 2, 2.9, 4],
    captions: [[1.4, 3.2, 'Takes them both on'], [4.7, 5.9, SCORED.goal], [JUMP + 0.62, JUMP + 2.5, SCORED.siu]],
    sample(t) {
      const ball = passing(t, P.feet, [shot.strike, shot.goal, inNet(shot.target, shot.goal), 0.1, 0.5]);
      const started = start(t, siuuu(shoot(P(t), t, shot.strike), t, JUMP), ball);
      const camera = track(
        [0, REST], [1, [3.3, 1.5, 1.2, 0.2, 0.85, 4, 42]], [2.2, [3.3, 1.2, 4, 0.2, 0.8, 6.6, 42]], [3.2, [2.7, 1, 6.5, -0.2, 0.9, 10, 44]],
        [4, [1.6, 0.8, 7.2, -0.3, 1, 13, 46]], [4.7, [0.2, 0.9, 12.2, -1.6, 0.9, 19, 48]], [5.2, [1.2, 1, 11, -0.8, 1, 18, 46]], ...siuuuCamera(JUMP),
      )(t);
      return { ...started, defender: lunging(D(t), t, 1.5, -1), second: lunging(S(t), t, 2.45, 1), keeper: keeping(t, { set: 3.2, dive: 4.1, side: 1 }), camera };
    },
  };
})();

// Two in front of him, so he gives it.
const assist = (() => {
  const HUG = 6.3;
  const facing = [HUG - 0.6, HUG, -Math.PI];
  const P = runner({ face: [facing] }, [0, 0, 0], [0.3, 0, 0.1], [1.1, 0, 2.6], [1.9, 0.2, 4.5], [2.6, 0.4, 5.3], [3.6, 1.6, 6.6], [4.8, 1.5, 10], [HUG - 0.3, 0.36, CELEBRATE], [HUG + 1, 0.36, CELEBRATE]);
  const M = runner({ face: [facing] }, [0, -5.4, 1.5], [1.5, -4.2, 5.6], [2.7, -2.7, 9.2], [3.3, -2.1, 10.6], [3.7, -2, 11.1], [4.8, -1.4, 11.6], [HUG - 0.3, -0.36, CELEBRATE], [HUG + 1, -0.36, CELEBRATE]);
  const D = runner({ stand: POSES.defend, from: AWAY, face: [[1, 1.4, AWAY]] }, [0, -2, 9.5], [1.8, -0.25, 6.6], [2.6, 0, 6.3], [3.6, -0.6, 6.6]);
  const S = runner({ stand: POSES.defend, from: AWAY, face: [[1, 1.4, AWAY]] }, [0, 2.8, 10], [1.8, 0.75, 6.8], [2.6, 0.75, 6.4], [3.6, 0.6, 6.7]);
  const shot = { strike: 3.45, goal: 4, target: [2.5, 1.1, NET + 1.7] };
  return {
    name: 'The assist', captions: [[1.9, 3.5, 'The assist'], [4.05, 5.7, 'GOAL!']], after: 'team',
    duration: 8, shot, slow: [1.8, 2.6], touches: [0.35, 1.2, 2.1, 3.45],
    sample(t) {
      const ball = passing(t, P.feet, [2.1, 2.9, M.feet, 0.12], [shot.strike, shot.goal, inNet(shot.target, shot.goal), 0.25, 0.3]);
      const joy = smooth(t, HUG - 0.5, HUG);
      const both = together(t);
      const player = act(touch(P(t), 'footR', P.feet(2.1), bump(t, 1.95, 2.1, 2.15, 2.35)), both.player, joy);
      const mate = act(shoot(M(t), t, shot.strike), both.mate, joy);
      const camera = track(
        [0, REST], [1, [3, 1.7, -0.6, -0.8, 0.9, 5, 48]], [2.1, [2.6, 1.5, 1.4, -1.2, 0.9, 7.4, 50]], [3.2, [-4, 1.2, 6.4, -1.6, 0.95, 12, 46]],
        [4, [0.6, 1, 12.4, 1, 1.1, 19, 48]], [4.6, [1.8, 1.1, 8.2, -0.2, 1, 14, 46]], [HUG - 0.2, [0.6, 0.9, CELEBRATE - 4.4, 0, 1.4, CELEBRATE, 46]], [7.8, FINALE],
      )(t);
      return { ...start(t, player, ball), mate, defender: lunging(D(t), t, 2, 1), second: S(t), keeper: keeping(t, { set: 2.6, dive: 3.5, side: -1 }), camera };
    },
  };
})();

// A teammate walks over to say what he thinks of that.
const ARGUE_AT = 0.52;
const toArgue = (at) => [at - 0.6, at, 1.95];
const fromArgue = (at) => [at - 0.6, at, -1.95];
const angry = (pose, t, at, who) => act(pose, arguing(t)[who], smooth(t, at - 0.3, at + 0.2));

// Teammate free in the middle, and he shoots anyway.
const greedy = (() => {
  const ROW = 6;
  const P = runner({ face: [toArgue(ROW)] }, [0, 0, 0], [0.3, 0, 0.1], [1.1, 0, 2.6], [1.7, 0.85, 4.2], [2.3, 0.9, 5.9], [3, 0.6, 7.7], [3.4, 0.55, 8.4], [4, 0.6, 9], [4.6, 0.6, 9.2], [ROW - 0.2, ARGUE_AT, CELEBRATE], [ROW + 1, ARGUE_AT, CELEBRATE]);
  const M = runner({ stand: POSES.calling, face: [[2.3, 2.7, -0.9, 3.8, 4.2], fromArgue(ROW)] }, [0, -4.6, 3], [1.4, -3.4, 7], [2.4, -2.6, 9.4], [4, -2.5, 9.8], [ROW - 0.2, -ARGUE_AT, CELEBRATE], [ROW + 1, -ARGUE_AT, CELEBRATE]);
  const D = runner({ stand: POSES.defend, from: AWAY, face: [[1, 1.3, AWAY]] }, [0, -2, 9], [1.2, 0, 5.5], [1.8, -0.3, 5], [2.6, -0.4, 4.9]);
  const S = runner({ stand: POSES.defend, from: AWAY, face: [[1, 1.6, AWAY]] }, [0, 3, 13], [2.2, 1.5, 10.6], [3.1, 1.1, 10], [4.4, 1.2, 9.9], [6.6, 7, 7]);
  const over = [1.6, 5.2, NET + 9];
  return {
    name: 'Goes alone', captions: [[1.3, 3, 'Goes alone'], [3.75, 5.3, 'Over the bar'], [6.3, 7.8, 'Pass it!']], after: 'argue',
    duration: 8.2, slow: [2.9, 3.5], touches: [0.35, 1.3, 2.2, 3.25], cues: [[3.6, 'groan', 1]], loud: [[1.4, 3.5, 0.6]],
    sample(t) {
      const ball = passing(t, P.feet, [3.25, 4.3, spot(...over), 0.6]);
      let player = act(shoot(P(t), t, 3.25), POSES.despair, bump(t, 3.8, 4.1, 5, 5.4));
      player = angry(player, t, ROW, 'player');
      let mate = act(M(t), POSES.protest, bump(t, 3.7, 4, 4.6, 5));
      mate = angry(mate, t, ROW, 'mate');
      const camera = track(
        [0, REST], [1, [3.1, 1.6, 0, -0.4, 0.9, 5, 48]], [2.2, [2.8, 1.5, 3, -0.6, 0.95, 8.4, 48]], [3.2, [1.9, 0.9, 4.6, 0.1, 1.1, 11, 46]], [3.9, [1.6, 1.1, 5.4, 0.5, 2.1, 14, 50]],
        [4.7, [1.4, 1.2, 12.9, 0.3, 1.1, 9.4, 44]], [5.2, [1.8, 1.2, 14.4, 0, 1.1, 11.4, 46]], [5.9, [3.2, 1.2, 12, 0, 1.15, CELEBRATE, 44]], [8, FINALE],
      )(t);
      return { ...start(t, player, ball), mate, defender: lunging(D(t), t, 1.5, -1), second: lunging(S(t), t, 3.1, -1), keeper: { ...keeping(t, { set: 2.4, dive: 99, side: 1 }), headPitch: 0.6 * bump(t, 3.5, 3.8, 4.3, 4.8) }, camera };
    },
  };
})();

const saved = (() => {
  const ROW = 5.6;
  const P = runner({ face: [toArgue(ROW)] }, [0, 0, 0], [0.3, 0, 0.1], [1.1, -0.3, 3.2], [1.8, 0.1, 6.6], [2.2, 0.15, 7.7], [2.8, 0.2, 8.4], [3.6, 0.3, 8.8], [ROW - 0.2, ARGUE_AT, CELEBRATE], [ROW + 1, ARGUE_AT, CELEBRATE]);
  const M = runner({ face: [fromArgue(ROW)] }, [0, -6, -1], [2, -4.6, 4.5], [3, -3.8, 7.6], [4, -2.6, 9.8], [ROW - 0.2, -ARGUE_AT, CELEBRATE], [ROW + 1, -ARGUE_AT, CELEBRATE]);
  return {
    name: 'Saved', captions: [[0.5, 2, 'One on one'], [2.85, 4.3, 'Saved!'], [5.9, 7.4, 'Pass it!']], after: 'argue',
    duration: 7.8, slow: [2.05, 3], touches: [0.35, 0.9, 1.4, 2.2, 2.82], cues: [[2.84, 'groan', 1]], loud: [[1.2, 2.8, 0.6]],
    sample(t) {
      const ball = passing(t, P.feet, [2.2, 2.82, spot(2.75, 1.05, NET - 3.2), 0.3, 0.3], [2.82, 3.9, spot(7.4, BALL, NET - 1), 1.1]);
      let player = act(shoot(P(t), t, 2.2), POSES.despair, bump(t, 2.95, 3.3, 4.4, 4.8));
      player = angry(player, t, ROW, 'player');
      const mate = angry(act(M(t), POSES.protest, bump(t, 3, 3.3, 3.8, 4.2)), t, ROW, 'mate');
      const camera = track(
        [0, REST], [1, [2.6, 1.3, -1.2, 0, 1, 5, 42]], [1.9, [1.7, 0.75, 4.6, 0.3, 0.95, 10, 44]], [2.5, [1.6, 0.6, 7.4, 1.1, 1.1, 14, 46]], [3.1, [1.2, 0.8, 11, 1.9, 0.9, 17, 46]],
        [3.7, [1.6, 1.1, 12.4, 0.2, 1.1, 8.8, 42]], [4.6, [1.6, 1.2, 14.8, 0, 1.1, 11.2, 46]], [5.4, [3.2, 1.2, 12, 0, 1.15, CELEBRATE, 44]], [7.6, FINALE],
      )(t);
      return { ...start(t, player, ball), mate, keeper: keeping(t, { set: 1.9, dive: 2.3, side: 1 }), camera };
    },
  };
})();

/* ---------- Who decides ---------- */

const [kickOff, stepOver, roulette, rainbow, oneOnOne] = MOVES;
const DRIBBLES = [stepOver, roulette, rainbow, knock, croqueta, nutmeg, robbed];
const POOLS = [[kickOff], DRIBBLES, DRIBBLES, [...DRIBBLES, foul], [oneOnOne, solo, assist, greedy, saved]];
export const PLAYS = { kickOff, stepOver, roulette, rainbow, oneOnOne, knock, croqueta, nutmeg, robbed, foul, freeKick, solo, assist, greedy, saved };

const seen = new Set(); // pages that have had their first move
const count = new Map(); // how often each move has been played
let previous = null;
let owed = null; // a foul has to be followed by the free kick

// Any of the ones seen least, but never the same twice in a row.
export function pickFrom(pool) {
  const options = pool.length > 1 ? pool.filter((m) => m !== previous) : pool;
  const least = Math.min(...options.map((m) => count.get(m) ?? 0));
  const fresh = options.filter((m) => (count.get(m) ?? 0) === least);
  return note(fresh[Math.floor(Math.random() * fresh.length)]);
}
function note(move) {
  count.set(move, (count.get(move) ?? 0) + 1);
  previous = move;
  return move;
}

export function choose(index) {
  const first = !seen.has(index);
  seen.add(index);
  let move;
  if (index === 4 && owed) move = note(PLAYS[owed]);
  else move = first ? note(MOVES[index]) : pickFrom(POOLS[index]);
  owed = move.leadsTo ?? null;
  return move;
}
