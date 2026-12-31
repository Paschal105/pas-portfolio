// Beating a defender. Every trick is a set of planned footsteps on the grass that
// starts from the running step he is in and ends in the next one, so nothing
// snaps on or off.
import { act, BALL, film, keepPlace, runner } from './gait';
import { mixBall, REST, settle, shifted, STEP } from './moves';
import { bump, clamp, lerp, POSES, reach, smooth, toLocal, toWorld, track } from './pose';

/* ---------- Building blocks ---------- */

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
export const AWAY = Math.PI; // the way the opponents face
export const lunging = (pose, t, at, side) => act(pose, { ...POSES.lunge, roll: -0.25 * side }, bump(t, at, at + 0.25, at + 0.8, at + 1.3));

// Footsteps. plant: on the grass from a until b, placed so the body passes over it.
// at: somewhere in the air (or on the ball), measured from the ball.
// One that is already down when the trick starts, or still down when it ends, stays
// where the running step has it.
export const plant = (a, b, x, f = 0) => (P, _, { from, to, foot }) => {
  const running = a <= from ? P(from) : b >= to ? P(to) : null;
  const spotOn = running ? toWorld(running, running[foot]) : toWorld(P((a + b) / 2), [x, 0.08, f]);
  spotOn[1] = 0.08;
  if (b >= to) return [[a, [...spotOn, 0]], [to - 0.1, [...spotOn, 0]]];
  const roll = Math.min(0.13, (b - a) / 3);
  const lifted = [spotOn[0], 0.12, spotOn[2]];
  return [...(running ? [] : [[a, [...spotOn, 0]]]), [b - roll, [...spotOn, 0]], [b, [...lifted, 0.42]]];
};
export const at = (t, x, y, f, toe = 0) => (P, ball) => {
  const { yaw } = P(t);
  const [bx, , bf] = ball(t);
  const [wx, , wf] = toWorld({ x: bx, y: 0, f: bf, yaw }, [x, 0, f]);
  return [[t, [wx, y, wf, toe]]];
};

const LOW = { hip: 0.86, lean: 0.2, armL: [0.1, 0.55, 0.75], armR: [0.1, 0.55, 0.75], headPitch: -0.22 };
const LEG = 0.875; // hip joint to ankle, just short of a locked knee

// The same curve with its sharpest moments rounded off. Whatever stands still stays still.
function eased(curve, from, to, reach) {
  const DT = 0.01;
  const first = from - 0.1;
  const width = Math.round(reach / DT);
  const raw = Array.from({ length: Math.round((to - from + 0.2) / DT) + 2 * width + 2 }, (_, i) => curve(first + (i - width) * DT));
  const soft = raw.slice(width, -width).map((v, i) => v.map((_, n) => {
    let sum = 0;
    for (let k = -width; k <= width; k++) sum += raw[i + width + k][n] * (width + 1 - Math.abs(k));
    return sum / (width + 1) ** 2;
  }));
  return (t) => {
    const where = clamp((t - first) / DT, 0, soft.length - 1.001);
    const i = Math.floor(where);
    // Hands over to the untouched running step at both ends.
    const exact = curve(t);
    const w = bump(t, from - 0.08, from, to, to + 0.08);
    return soft[i].map((v, n) => lerp(exact[n], lerp(v, soft[i + 1][n], where - i), w));
  };
}

// P is a runner. Between from and to he does the trick, otherwise he dribbles.
// ball is [time, x, f, height]; leaves is when it gets away from him.
export function trick(P, { from, to, ball = [], left, right, body, leaves }) {
  const into = [from - 0.04, from];
  const out = [to, to + 0.04];
  const path = track(...into.map((t) => [t, P.feet(t)]), ...ball.map(([t, x, f, y = BALL]) => [t, [x, y, f]]), ...(leaves ? [] : out.map((t) => [t, P.feet(t)])));
  const ballAt = (t) => (t < from || (!leaves && t > to) ? P.feet(t) : path(t));
  const steps = (foot, toe, keys) => {
    const edge = (t) => {
      const pose = P(t);
      return [t, [...toWorld(pose, pose[foot]), pose[toe]]];
    };
    const curve = track(...into.map(edge), ...keys.flatMap((key) => key(P, ballAt, { from, to, foot })), ...out.map(edge));
    return eased((t) => (t < from || t > to ? edge(t)[1] : curve(t)), from, to, 0.06);
  };
  const [L, R] = [steps('footL', 'toeL', left), steps('footR', 'toeR', right)];
  const shape = film(...into.map((t) => [t, P(t)]), ...body.map(([t, pose]) => [t, { ...LOW, ...pose }]), ...out.map((t) => [t, P(t)]));
  const bodyAt = (t) => (t <= from || t >= to ? P(t) : keepPlace(P(t), shape(t)));
  const place = (t) => {
    const made = bodyAt(t);
    const [lx, ly, lf, toeL] = L(t);
    const [rx, ry, rf, toeR] = R(t);
    return { ...made, footL: toLocal(made, [lx, ly, lf]), footR: toLocal(made, [rx, ry, rf]), toeL, toeR };
  };
  // Bends the knees as much as the longer leg needs.
  const room = ({ hipX, hipF }, [x, y, f], side) => y + Math.sqrt(Math.max(LEG * LEG - (x - hipX - side * 0.09) ** 2 - (f - hipF) ** 2, 0.2));
  const hip = eased((t) => {
    if (t <= from || t >= to) return [P(t).hip];
    const made = place(t);
    return [Math.min(made.hip, room(made, made.footL, -1), room(made, made.footR, 1))];
  }, from, to, 0.12);
  const pose = (t) => (t <= from - 0.08 || t >= to + 0.08 ? P(t) : { ...place(t), hip: hip(t)[0] });
  pose.feet = P.feet;
  pose.ball = ballAt;
  return pose;
}

// Low, side on and backing off, eyes on the ball.
export const jockey = (pose, w) => ({
  ...pose, hip: lerp(pose.hip, Math.min(pose.hip, 0.82), w), lean: lerp(pose.lean, 0.3, w),
  footL: [pose.footL[0] - 0.1 * w, pose.footL[1], pose.footL[2]], footR: [pose.footR[0] + 0.1 * w, pose.footR[1], pose.footR[2]],
  armL: mixBall([...pose.armL], [0.25, 0.65, 0.8, 0], w), armR: mixBall([...pose.armR], [0.25, 0.65, 0.8, 0], w), headPitch: lerp(pose.headPitch, -0.15, w),
});
// Bites on the fake, then has to stop himself and turn round.
const fooled = (pose, t, when, side) => {
  const bite = bump(t, when, when + 0.28, when + 0.4, when + 0.85);
  const caught = bump(t, when + 0.4, when + 0.75, when + 0.95, when + 1.5);
  return {
    ...pose, hip: pose.hip - 0.09 * bite - 0.05 * caught, hipX: pose.hipX + 0.07 * side * bite,
    roll: pose.roll + side * (0.24 * bite - 0.3 * caught), twist: pose.twist + side * (0.3 * bite - 0.35 * caught), lean: pose.lean + 0.12 * bite - 0.12 * caught,
    armL: mixBall([...pose.armL], [0.5, 1.25, 0.45, 0], Math.max(bite * 0.6, caught)), armR: mixBall([...pose.armR], [-0.3, 1.25, 0.45, 0], Math.max(bite * 0.6, caught)),
  };
};
const defending = (options, ...keys) => runner({ stand: POSES.defend, from: AWAY, flow: true, ...options }, ...keys);

/* ---------- The tricks ---------- */

// Left boot round the ball, right boot round the ball, gone the other way.
export const stepOver = (() => {
  const P = runner(
    { flow: true, face: [[4, 4.6, 0]], sync: [[1.45, 0.05], [2.8, 0.77]] },
    [0, 0, 0], [0.3, 0, 0.1], [1.15, 0, 2.5], [1.45, 0, 3.12], [1.8, -0.06, 3.7], [2.15, 0.12, 4.2], [2.45, 0, 4.65], [2.8, -0.62, 5.45], [3.3, -1.1, 6.9], [4.1, -0.4, 8.5], [4.8, 0, STEP],
  );
  const T = trick(P, {
    from: 1.45, to: 2.8,
    ball: [[1.62, 0.04, 3.98], [1.9, 0.03, 4.36], [2.2, 0, 4.72], [2.44, -0.04, 4.96], [2.6, -0.42, 5.35]],
    left: [at(1.58, 0.05, 0.16, -0.3, 0.3), at(1.68, 0.02, 0.3, 0.06, 0.1), at(1.77, -0.28, 0.25, 0.12), plant(1.88, 2.3, -0.27), at(2.43, 0.13, 0.13, -0.14, 0.35), plant(2.62, 2.9, -0.1)],
    right: [plant(1.44, 1.84, 0.12), at(1.95, -0.06, 0.16, -0.3, 0.3), at(2.04, -0.03, 0.3, 0.06, 0.1), at(2.13, 0.3, 0.25, 0.12), plant(2.23, 2.62, 0.36)],
    body: [
      [1.62, { hip: 0.85, roll: 0.02, pelvis: [0, -0.12, 0.05], twist: 0.12, armL: [-0.1, 0.6, 0.7], armR: [0.35, 0.5, 0.8] }],
      [1.86, { hip: 0.8, hipX: -0.07, roll: 0.2, twist: 0.3, pelvis: [0, 0.12, -0.04], armL: [-0.3, 0.85, 0.5], armR: [0.55, 0.6, 0.7] }],
      [2.04, { hip: 0.86, roll: 0, twist: -0.05, pelvis: [0, 0.1, -0.05] }],
      [2.25, { hip: 0.77, hipX: 0.1, roll: -0.28, twist: -0.36, lean: 0.24, pelvis: [0, -0.14, 0.05], armL: [0.6, 0.65, 0.7], armR: [-0.3, 0.95, 0.45] }],
      [2.46, { hip: 0.8, roll: 0.05, twist: -0.1, lean: 0.32, armL: [0.3, 0.7, 0.8], armR: [0.1, 0.7, 0.8] }],
      [2.63, { hip: 0.85, roll: 0.14, lean: 0.34, twist: 0.12, armL: [-0.5, 0.4, 1.2], armR: [0.6, 0.4, 1.2], headPitch: -0.05 }],
    ],
  });
  const D = defending({ face: [[1, 1.35, AWAY]] }, [0, 4.4, 8.8], [1.25, 0.2, 5.95], [1.7, 0.05, 5.9], [2, -0.2, 5.95], [2.4, 0.55, 5.9], [2.9, 0.75, 5.75]);
  return {
    name: 'Step-over', captions: [[1.5, 3.3, 'Step-over']],
    duration: 5, slow: [1.55, 2.65], touches: [0.35, 1.2, 2.45, 3.3],
    sample(t) {
      let defender = fooled(jockey(D(t), smooth(t, 0.9, 1.3)), t, 2.05, -1);
      defender = act(defender, { ...POSES.sit, armL: [-0.9, 0.5, 0.2], armR: [-0.6, 0.9, 0.2] }, smooth(t, 2.55, 3.15)); // legs gone
      defender = { ...defender, headYaw: defender.headYaw + 1.1 * smooth(t, 2.8, 3.3) };
      const camera = track(
        [0, REST], [1.1, [3.2, 1.05, 5.3, 0.1, 0.8, 3.6, 38]], [1.9, [2.5, 0.75, 4.6, 0, 0.62, 4.5, 42]],
        [2.6, [2.1, 0.8, 4.7, -0.2, 0.7, 5.3, 44]], [3.5, [1.3, 1.1, 10, -0.6, 0.85, 6.8, 40]], [4.8, shifted(STEP)],
      )(t);
      return { ...settle(t, 4.8, T(t), T.ball(t)), defender, camera };
    },
  };
})();

// One sole stops it, he spins over the top, the other sole takes it with him.
export const roulette = (() => {
  const P = runner(
    { flow: true, face: [[4, 4.6, 0]], turn: track([1.55, 0], [1.75, 0.55], [2, 2.35], [2.25, 4.2], [2.5, 5.7], [2.75, Math.PI * 2]), sync: [[1.42, 0.54], [2.85, 0.27]] },
    [0, 0, 0], [0.3, 0, 0.1], [1.15, 0, 2.5], [1.42, 0, 3.1], [1.75, 0.02, 3.75], [2, 0.26, 4.2], [2.3, 0.62, 4.8], [2.6, 0.95, 5.55], [3.1, 1.05, 7], [4, 0.35, 8.5], [4.7, 0, STEP],
  );
  const T = trick(P, {
    from: 1.42, to: 2.85,
    ball: [[1.6, 0.1, 4.02], [1.72, 0.1, 4.12], [1.92, 0.12, 4.12], [2.08, 0.2, 4.16], [2.3, 0.62, 4.72], [2.55, 1, 5.6], [2.7, 1.1, 6.05]],
    right: [at(1.6, 0.04, 0.42, -0.16, -0.1), at(1.72, 0, 0.345, -0.05, -0.15), at(1.86, 0, 0.345, -0.02, -0.1), plant(2.02, 2.42, 0.1), at(2.56, 0.1, 0.2, -0.3, 0.5), plant(2.7, 2.98, 0.1)],
    left: [plant(1.4, 1.93, -0.12), at(2.06, 0, 0.4, -0.06), at(2.13, 0, 0.345, -0.02, -0.1), at(2.27, 0, 0.345, -0.02, 0.1), plant(2.43, 2.74, -0.1)],
    body: [
      [1.62, { hip: 0.86, lean: 0.14, twist: 0.15, armL: [0.1, 0.8, 0.6], armR: [-0.2, 0.7, 0.6] }],
      [1.8, { hip: 0.84, lean: 0.12, twist: 0.4, roll: 0.1, armL: [-0.3, 1.1, 0.4], armR: [0.4, 1.1, 0.5], headYaw: 0.1 }],
      [2.04, { y: 0.05, hip: 0.87, lean: 0.1, twist: 0.35, roll: 0.12, armL: [-0.2, 1.3, 0.35], armR: [0.5, 1.2, 0.5], headYaw: 0.5, headPitch: -0.1 }],
      [2.27, { hip: 0.83, lean: 0.14, twist: 0.25, roll: 0.14, armL: [0, 1.05, 0.5], armR: [0.5, 0.9, 0.7], headYaw: 0.7, headPitch: -0.1 }],
      [2.5, { hip: 0.81, lean: 0.26, twist: 0.1, roll: 0.08, armL: [0.4, 0.6, 0.9], armR: [-0.1, 0.6, 0.9], headYaw: 0.3 }],
    ],
  });
  const D = defending({ face: [[1, 1.3, AWAY, 2.5, 3]] }, [0, -4.6, 9], [1.25, -0.25, 6], [1.6, -0.12, 5.65], [2, -0.05, 5.15], [2.5, -0.35, 4.5], [3, -0.45, 4.45], [3.9, 0.3, 5.9]);
  return {
    name: 'Roulette', captions: [[1.5, 3.3, 'Roulette']],
    duration: 4.9, slow: [1.5, 2.65], touches: [0.35, 1.2, 1.72, 2.13, 3.2],
    sample(t) {
      let defender = jockey(D(t), bump(t, 0.9, 1.3, 2.6, 3));
      defender = act(defender, { ...POSES.lunge, roll: 0.15 }, bump(t, 1.65, 2, 2.25, 2.85));
      defender = { ...defender, headYaw: defender.headYaw - 0.9 * bump(t, 2.1, 2.45, 2.7, 3.1) };
      const camera = track(
        [0, REST], [1, [3.7, 1.7, 2.6, 0, 0.8, 3.2, 40]], [1.75, [3.6, 1.6, 3.2, 0.2, 0.7, 4.3, 38]],
        [2.6, [3.9, 1, 5.2, 0.6, 0.75, 5.3, 40]], [3.5, [2.3, 1.1, 10.4, 0.6, 0.85, 7.2, 40]], [4.7, shifted(STEP)],
      )(t);
      return { ...settle(t, 4.7, T(t), T.ball(t)), defender, camera };
    },
  };
})();

// Rolled up the back of the leg, heeled over both of them.
export const rainbow = (() => {
  const P = runner(
    { flow: true, face: [[0, 0.1, 0, 2.2, 2.5], [4, 4.6, 0]], sync: [[1.32, 0.53], [2.5, 0.27]] },
    [0, 0, 0], [0.3, 0, 0.1], [1.15, 0, 2.5], [1.42, 0, 3.05], [1.8, 0, 3.65], [2.1, -0.08, 4.05], [2.5, -0.62, 4.9], [2.95, -1.02, 6.3], [3.5, -0.5, 7.7], [4.2, 0, 8.7], [4.9, 0, STEP],
  );
  const up = 1.97;
  const down = 3.05;
  const T = trick(P, {
    from: 1.32, to: 2.5, leaves: true,
    ball: [[1.62, 0.07, 3.62], [1.72, 0.07, 3.62, 0.17], [1.86, 0.08, 3.6, 0.36], [up, 0.08, 3.56, 0.55]],
    right: [at(1.5, 0.16, 0.22, -0.14, 0.2), plant(1.66, 1.86, 0.06, 0.16), at(1.91, 0.02, 0.3, 0.05, 1), at(up, 0.02, 0.56, -0.1, 1.55), at(2.06, 0.05, 0.42, 0.05, 1.1), plant(2.31, 2.56, 0.12)],
    left: [plant(1.3, 1.52, -0.12, -0.05), at(1.66, -0.05, 0.14, -0.2, 0.3), at(1.86, -0.06, 0.34, -0.17, 0.5), plant(2.0, 2.3, -0.12), at(2.4, -0.3, 0.3, 0.6, 0.8)],
    body: [
      [1.62, { hip: 0.84, lean: 0.26, twist: 0.15, headPitch: -0.35, headYaw: -0.2 }],
      [1.84, { hip: 0.82, lean: 0.42, twist: 0.1, armL: [0.2, 1, 0.5], armR: [0.2, 1, 0.5], headPitch: -0.1, headYaw: -0.3 }],
      [up, { y: 0.12, hip: 0.88, lean: 0.55, pelvis: [0.12, 0, 0], armL: [0.7, 1.15, 0.4], armR: [0.6, 1.15, 0.4], headPitch: 0.3 }],
      [2.14, { y: 0.02, hip: 0.84, lean: 0.34, roll: 0.08, armL: [0.4, 0.8, 0.7], armR: [0.1, 0.8, 0.7], headPitch: 0.4 }],
      [2.34, { hip: 0.85, lean: 0.28, armL: [0.5, 0.4, 1.1], armR: [-0.4, 0.4, 1.1], headPitch: 0.35 }],
    ],
  });
  const D = defending({ face: [[1, 1.35, AWAY, 2.75, 3.4]] }, [0, 4.4, 9], [1.25, 0.25, 5.95], [1.8, 0.15, 5.6], [2.6, 0.2, 5.5], [3.2, 0.3, 5.7], [4.1, 0.5, 6.9]);
  return {
    name: 'Rainbow flick', captions: [[1.7, 3.5, 'Rainbow flick']],
    duration: 5.1, slow: [1.6, 2.8], touches: [0.35, 1.2, up, down],
    sample(t) {
      let ball = T.ball(t);
      if (t > up) {
        const s = clamp((t - up) / (down - up));
        const chest = mixBall(T.ball(up), P.feet(Math.max(t, down)), s);
        const b = clamp((t - down) / 0.34);
        ball = [chest[0], chest[1] + 2.35 * 4 * s * (1 - s) + 0.2 * 4 * b * (1 - b), chest[2]];
      }
      const player = { ...T(t), headPitch: T(t).headPitch + 0.35 * bump(t, 2.3, 2.5, 2.6, 2.95) };
      let defender = jockey(D(t), bump(t, 0.9, 1.3, 2.1, 2.4));
      const jump = bump(t, 2.2, 2.45, 2.5, 2.8);
      defender = act(defender, { ...POSES.idle, hip: 0.74, lean: 0.3, armL: [-0.7, 0.4, 0.5], armR: [-0.7, 0.4, 0.5], headPitch: 0.5 }, bump(t, 1.95, 2.17, 2.2, 2.36));
      defender = act(defender, { ...POSES.leap, armR: [0.4, 2.7, 0.15], headPitch: 0.6 }, jump);
      defender = { ...defender, y: 0.34 * jump, headPitch: defender.headPitch + 0.3 * bump(t, 1.95, 2.2, 2.6, 3) };
      const camera = track(
        [0, REST], [1.2, [3.6, 0.95, 3.6, 0, 0.85, 3.3, 38]], [2, [3.9, 0.7, 3.8, 0.1, 1.05, 4.2, 42]],
        [2.6, [4.1, 0.9, 5.6, 0, 1.5, 5.4, 50]], [3.4, [2.4, 1, 10.6, -0.2, 0.95, 7.2, 42]], [4.9, shifted(STEP)],
      )(t);
      return { ...settle(t, 4.9, player, ball), defender, camera };
    },
  };
})();

// Drops a shoulder, touches it past him and goes the other side. Used twice.
const shoulder = (P, push) => trick(P, {
  from: push - 0.26, to: push + 0.46, leaves: true,
  ball: [[push, ...P.feet(push).filter((_, i) => i !== 1)]],
  left: [plant(push - 0.4, push + 0.1, -0.24), at(push + 0.28, 0.2, 0.28, -0.4, 0.7)],
  right: [at(push - 0.12, 0.22, 0.24, -0.5, 0.8), at(push, 0.11, 0.12, -0.17, 0.1), at(push + 0.06, 0.05, 0.14, 0), plant(push + 0.24, push + 0.52, 0.22)],
  body: [
    [push - 0.14, { hip: 0.82, hipX: -0.07, roll: 0.24, twist: 0.32, armL: [-0.4, 0.8, 0.5], armR: [0.5, 0.5, 0.8] }],
    [push, { hip: 0.83, roll: 0.14, twist: 0.05, pelvis: [0, 0.2, 0], armL: [0.2, 0.9, 0.5], armR: [-0.2, 0.6, 0.7] }],
    [push + 0.2, { hip: 0.8, hipX: 0.03, roll: -0.22, twist: -0.2, lean: 0.3, armL: [0.5, 0.5, 1], armR: [-0.5, 0.5, 1], headPitch: 0 }],
  ],
});
const SWERVE = { flow: true, face: [[4, 4.6, 0]], sync: [[1.5, 0.54], [2.22, 0.27]] };

// Ball down one side, player down the other.
export const knock = (() => {
  const P = runner(SWERVE, [0, 0, 0], [0.3, 0, 0.1], [1.2, 0, 2.7], [1.7, -0.04, 3.7], [2.15, 0.75, 4.7], [2.65, 1.3, 6.2], [3.1, 0.7, 7.5], [4, 0.05, 8.75], [4.7, 0, STEP]);
  const T = shoulder(P, 1.76);
  const D = defending({ face: [[1, 1.35, AWAY, 2.5, 3]] }, [0, 4.4, 8.8], [1.25, 0.15, 6], [1.75, 0, 5.75], [2.15, -0.4, 5.6], [2.6, -0.4, 5.55], [3.6, 0.2, 7.1], [4.2, 0.6, 7.6]);
  return {
    name: 'Knock and run', captions: [[1.7, 3.4, 'Round the other side']],
    duration: 4.9, slow: [1.5, 2.5], touches: [0.35, 1.2, 1.76, 3],
    sample(t) {
      const ball = passing(t, T.ball, [1.76, 3, P.feet, 0.12, -1.6]);
      let defender = fooled(jockey(D(t), bump(t, 0.9, 1.3, 2.4, 2.9)), t, 1.68, 1);
      defender = { ...defender, headYaw: defender.headYaw + 0.9 * bump(t, 1.8, 2, 2.3, 2.6) };
      const camera = track([0, REST], [1.1, [-3.4, 1.7, 3, 0, 0.8, 3.6, 42]], [2, [-3.6, 1.7, 4, 0.1, 0.65, 5.2, 46]], [2.9, [-2.6, 1.3, 9.6, 0.4, 0.8, 6.6, 44]], [4.7, shifted(STEP)])(t);
      return { ...settle(t, 4.7, T(t), ball), defender, camera };
    },
  };
})();

export const nutmeg = (() => {
  const P = runner(SWERVE, [0, 0, 0], [0.3, 0, 0.1], [1.2, 0, 2.6], [1.7, -0.04, 3.6], [2.15, 0.72, 4.5], [2.6, 1, 5.8], [3, 0.5, 7], [3.9, 0, 8.7], [4.6, 0, STEP]);
  const T = shoulder(P, 1.76);
  const D = defending({ face: [[1, 1.35, AWAY, 2.75, 3.3]] }, [0, 4.4, 8.8], [1.3, 0.1, 5.8], [1.7, 0.02, 5.55], [2.6, 0.02, 5.5], [3.2, 0, 5.7], [4, 0.2, 6.9]);
  return {
    name: 'Nutmeg', captions: [[1.7, 3.4, 'Nutmeg']],
    duration: 4.8, slow: [1.5, 2.55], touches: [0.35, 1.2, 1.76, 2.95],
    sample(t) {
      const ball = passing(t, T.ball, [1.76, 2.4, spot(0.02, BALL, 6.5)], [2.4, 2.95, P.feet]);
      let defender = jockey(D(t), bump(t, 0.9, 1.3, 2.6, 3));
      // Steps across, and leaves the gate open.
      const open = bump(t, 1.5, 1.72, 2.35, 2.7);
      defender = act(defender, { ...POSES.defend, footL: [-0.38, 0.08, 0.1], footR: [0.38, 0.08, -0.05] }, open);
      const late = bump(t, 1.98, 2.25, 2.55, 3);
      defender = { ...defender, lean: defender.lean + 0.42 * late, headPitch: defender.headPitch - 0.45 * late, armL: mixBall([...defender.armL], [0.9, 0.3, 0.3, 0], late), armR: mixBall([...defender.armR], [0.9, 0.3, 0.3, 0], late) };
      const camera = track([0, REST], [1.1, [2.9, 0.8, 5.8, 0, 0.8, 3.4, 40]], [1.8, [1.9, 0.5, 8, 0, 0.62, 5, 40]], [2.5, [2.1, 0.6, 9, 0.2, 0.7, 5.6, 42]], [3.4, [1.4, 1.1, 11.4, 0.1, 0.85, 7.4, 40]], [4.6, shifted(STEP)])(t);
      return { ...settle(t, 4.6, T(t), ball), defender, camera };
    },
  };
})();

// One foot to the other, straight past him.
export const croqueta = (() => {
  const P = runner(
    { flow: true, face: [[0, 0.1, 0, 2.6, 3], [3.9, 4.4, 0]], sync: [[1.42, 0.54], [2.5, 0.77]] },
    [0, 0, 0], [0.3, 0, 0.1], [1.15, 0, 2.5], [1.42, 0.02, 3.05], [1.7, 0.04, 3.55], [1.95, -0.22, 3.95], [2.2, -0.6, 4.4], [2.5, -0.85, 5.15], [3.05, -0.78, 6.7], [3.9, -0.1, 8.6], [4.6, 0, STEP],
  );
  const T = trick(P, {
    from: 1.42, to: 2.5,
    ball: [[1.56, 0.2, 3.82], [1.7, 0.22, 4], [1.94, -0.56, 4.2], [2.2, -0.8, 4.95]],
    right: [at(1.56, 0.2, 0.2, -0.35, 0.4), at(1.69, 0.15, 0.12, -0.04), at(1.79, 0.18, 0.13, -0.02), plant(1.9, 2.22, 0.06), at(2.36, 0.25, 0.28, -0.8, 0.8)],
    left: [plant(1.4, 1.76, -0.14), at(1.95, -0.13, 0.13, -0.1), at(2.03, -0.1, 0.14, -0.1, 0.1), plant(2.3, 2.55, -0.08)],
    body: [
      [1.6, { hip: 0.84, twist: 0.12, roll: -0.05, armL: [0.2, 0.7, 0.6], armR: [-0.1, 0.6, 0.7] }],
      [1.78, { hip: 0.8, hipX: -0.03, roll: 0.17, twist: 0.16, pelvis: [0, 0.16, 0], armL: [-0.1, 1.05, 0.5], armR: [0.3, 0.9, 0.5] }],
      [1.95, { y: 0.02, hip: 0.84, roll: 0.1, twist: -0.12, pelvis: [0, -0.14, 0], armL: [0.3, 0.95, 0.5], armR: [-0.1, 0.95, 0.5] }],
      [2.2, { hip: 0.83, roll: 0.02, lean: 0.3, twist: 0.12, armL: [-0.4, 0.45, 1.1], armR: [0.5, 0.45, 1.1], headPitch: -0.05 }],
    ],
  });
  const D = defending({ face: [[1, 1.35, AWAY, 2.6, 3.1]] }, [0, -4.6, 9], [1.25, -0.1, 5.8], [1.65, 0.1, 5.35], [2.1, 0.5, 4.85], [2.7, 0.55, 4.6], [3.2, 0.4, 4.7], [4, 0.1, 6]);
  return {
    name: 'La croqueta', captions: [[1.5, 3.3, 'La croqueta']],
    duration: 4.8, slow: [1.45, 2.45], touches: [0.35, 1.2, 1.7, 1.94, 3],
    sample(t) {
      const defender = { ...lunging(jockey(D(t), bump(t, 0.9, 1.3, 2.6, 3)), t, 1.7, 1), headYaw: -0.8 * bump(t, 2, 2.3, 2.6, 3) };
      const camera = track([0, REST], [1.1, [-2.9, 0.9, 5.4, 0, 0.8, 3.4, 40]], [1.8, [-2.7, 0.65, 6.3, -0.1, 0.62, 4.3, 42]], [2.5, [-2.8, 0.75, 7.8, -0.5, 0.75, 5, 44]], [3.4, [-1, 1.1, 11, -0.4, 0.85, 7, 40]], [4.6, shifted(STEP)])(t);
      return { ...settle(t, 4.6, T(t), T.ball(t)), defender, camera };
    },
  };
})();
