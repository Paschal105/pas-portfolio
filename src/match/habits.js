// The little things a player does while he waits: laces, stretches, socks, a word
// with a teammate. Each one starts and ends standing where he waits.
import { act, film, runner } from './gait';
import { bump, hand, lerp, mirror, POSES, toLocal, track } from './pose';

const at = (pose, t, from, end) => ({ ...pose, phase: 0, hip: pose.hip + 0.004 * Math.sin(t * 2.1) * bump(t, from, from + 0.4, end - 0.4, end), lean: pose.lean + 0.012 * Math.sin(t * 2.1) });
const habit = (end, sample) => ({ end, sample: (t) => ({ player: at(sample(t), t, 0, end) }) });
const STAND = { footL: [-0.14, 0.08, -0.03], footR: [0.14, 0.08, 0.02], armL: [0.04, 0.17, 0.3], armR: [0.04, 0.17, 0.3] };

// Down on one knee to do the left boot.
const tieShoe = (() => {
  const LACES = [-0.16, 0.2, 0.33];
  const KNEEL = {
    hip: 0.46, hipF: 0.05, lean: 1.04, roll: 0.06, footL: [-0.16, 0.08, 0.3], footR: [0.14, 0.13, -0.5], toeR: 1.35, kneeL: 0.3, armL: [0.9, 0.2, 0.7], armR: [0.9, 0.1, 0.7],
    handL: hand(LACES[0] - 0.05, LACES[1], LACES[2]), handR: hand(LACES[0] + 0.06, LACES[1], LACES[2]), headPitch: -0.85, headYaw: 0.12,
  };
  const down = film(
    [0, STAND], [0.4, { ...STAND, lean: 0.12, headPitch: -0.45, headYaw: 0.12 }],
    [0.75, { ...STAND, hip: 0.88, lean: 0.26, footL: [-0.15, 0.17, 0.18], armL: [0.3, 0.25, 0.4], armR: [0.2, 0.25, 0.4], headPitch: -0.4 }],
    [1.05, { hip: 0.8, lean: 0.4, footL: [-0.16, 0.08, 0.3], footR: [0.14, 0.13, -0.22], toeR: 0.8, armL: [0.5, 0.25, 0.4], armR: [0.4, 0.25, 0.5], headPitch: -0.35 }],
    [1.55, { ...KNEEL, hip: 0.5, lean: 0.62, handL: hand(-0.2, 0.46, 0.3, 0.7), handR: hand(-0.06, 0.4, 0.3, 0.7) }],
    [1.95, KNEEL], [7, KNEEL],
    [7.35, { ...KNEEL, lean: 0.6, handL: hand(-0.18, 0.5, 0.26), handR: hand(-0.08, 0.5, 0.26, 0.9), headPitch: 0 }],
    [7.8, { hip: 0.74, lean: 0.5, footL: [-0.16, 0.08, 0.3], footR: [0.14, 0.13, -0.24], toeR: 0.9, armL: [0.5, 0.2, 0.6], armR: [0.3, 0.2, 0.5], handL: hand(-0.17, 0.55, 0.26, 0.7) }],
    [8.2, { ...STAND, hip: 0.9, lean: 0.2, footL: [-0.16, 0.08, 0.26], footR: [0.14, 0.18, 0] }],
    [8.55, { ...STAND, footL: [-0.15, 0.15, 0.1], footR: [0.14, 0.08, 0.02], headPitch: -0.3 }],
    [8.9, { ...STAND, headPitch: -0.3 }], [9.3, STAND],
  );
  // Cross, tuck, loop, loop, pull: how far each hand is from the knot.
  const pull = track([2, [0.05, 0, 0.05, 0]], [2.35, [0.01, 0.07, -0.03, 0.05]], [2.65, [-0.02, 0.02, 0.02, 0.04]], [3, [0.11, 0.08, 0.11, 0.08]], [3.35, [0.04, 0.01, 0.05, 0.02]], [3.7, [0.03, 0.06, 0.02, 0.09]], [4, [0.05, 0.05, -0.03, 0.03]], [4.3, [0.02, 0.01, 0.06, 0.06]], [4.6, [0.04, 0.05, 0, 0.02]], [4.95, [0.12, 0.05, 0.13, 0.05]], [5.3, [0.05, 0.01, 0.05, 0.01]], [5.65, [0.13, 0.06, 0.13, 0.06]], [6, [0.06, 0.02, 0.06, 0.02]], [6.35, [0.05, 0.12, 0, 0.12]], [6.6, [0.06, 0, 0, 0.01]], [7, [0.05, 0, 0.05, 0]]);
  return habit(9.3, (t) => {
    const pose = down(t);
    const w = bump(t, 1.9, 2.15, 6.8, 7);
    if (w <= 0) return pose;
    const [lx, ly, rx, ry] = pull(t);
    const to = (now, x, y) => now.map((v, i) => lerp(v, hand(LACES[0] + x, LACES[1] + y, LACES[2])[i], w));
    return { ...pose, handL: to(pose.handL, -lx, ly), handR: to(pose.handR, rx, ry), twist: 0.05 * Math.sin(t * 2.3) * w, headPitch: pose.headPitch + 0.05 * Math.sin(t * 1.7) * w };
  });
})();

// Heel to backside, one leg and then the other.
const thighStretch = (() => {
  const UP = { hip: 0.94, hipX: -0.07, lean: 0.03, roll: -0.03, pelvis: [-0.06, 0, 0.03], footL: [-0.11, 0.08, 0.02], footR: [0.13, 0.7, -0.28], toeR: 1.9, armL: [0.25, 1.15, 0.25], armR: [-0.7, 0.15, 0.6], handR: hand(0.17, 0.8, -0.24), headPitch: 0.02 };
  const right = film(
    [0, STAND], [0.4, { ...STAND, hipX: -0.05, armL: [0.1, 0.4, 0.3] }], [0.8, { ...UP, hipX: -0.07, footR: [0.13, 0.4, -0.36], toeR: 1.3, armL: [0.2, 0.9, 0.3], handR: hand(0.2, 0.72, -0.24, 0.6) }],
    [1.15, UP], [2, { ...UP, lean: -0.02, footR: [0.13, 0.73, -0.27], handR: hand(0.17, 0.82, -0.23) }], [3.4, { ...UP, footR: [0.13, 0.75, -0.26], handR: hand(0.17, 0.84, -0.22) }],
    [3.8, { ...UP, footR: [0.13, 0.42, -0.3], toeR: 1.2, handR: hand(0.18, 0.74, -0.2, 0.4), armL: [0.1, 0.7, 0.3] }], [4.2, STAND], [4.4, STAND],
  );
  return habit(8.8, (t) => {
    const second = t >= 4.4;
    const s = second ? t - 4.4 : t;
    const pose = right(s);
    const wobble = Math.sin(t * 5.3) * 0.5 + Math.sin(t * 3.1) * 0.5;
    const on = bump(s, 0.9, 1.3, 3.4, 3.8);
    const shaky = { ...pose, roll: pose.roll + 0.02 * wobble * on, armL: [pose.armL[0] + 0.05 * wobble * on, pose.armL[1] + 0.09 * wobble * on, ...pose.armL.slice(2)] };
    return second ? mirror(shaky) : shaky;
  });
})();

// Wide stance, weight over one bent knee, then the other, then down to the boots.
const lunges = (() => {
  const W = 0.52;
  const wide = { hip: 0.8, footL: [-W, 0.08, -0.05], footR: [W, 0.08, -0.05], kneeL: 0.4, kneeR: 0.4 };
  const over = (side) => ({
    ...wide, hip: 0.56, hipX: side * 0.3, hipF: -0.1, lean: 0.52, roll: -side * 0.1, twist: -side * 0.1, headPitch: 0.1,
    armL: [0.5, 0.3, 0.4], armR: [0.5, 0.3, 0.4], [side > 0 ? 'handR' : 'handL']: hand(side * (W - 0.02), 0.6, 0.16), [side > 0 ? 'handL' : 'handR']: hand(side * 0.3, 0.62, 0.2),
  });
  const low = { ...wide, hip: 0.8, hipF: -0.14, lean: 1.35, armL: [1.4, 0.1, 0.1], armR: [1.4, 0.1, 0.1], handL: hand(-0.38, 0.24, 0.12), handR: hand(0.38, 0.24, 0.12), headPitch: -0.5 };
  const move = film(
    [0, STAND], [0.35, { ...STAND, hipX: 0.05, footL: [-0.3, 0.16, -0.04] }], [0.65, { ...wide, footR: [0.16, 0.08, 0], hipX: -0.12, hip: 0.86 }], [0.95, { ...wide, footR: [0.36, 0.16, -0.03], hipX: -0.08 }],
    [1.25, wide], [1.9, over(-1)], [3, { ...over(-1), hip: 0.53 }], [3.9, over(1)], [5, { ...over(1), hip: 0.53 }], [5.7, { ...wide, lean: 0.6, armL: [0.8, 0.3, 0.3], armR: [0.8, 0.3, 0.3] }],
    [6.4, low], [7.4, { ...low, lean: 1.42, handL: hand(-0.4, 0.17, 0.1), handR: hand(0.4, 0.17, 0.1) }], [8.2, { ...wide, lean: 0.4, armL: [0.3, 0.3, 0.5], armR: [0.3, 0.3, 0.5] }],
    [8.6, { ...wide, footL: [-0.32, 0.17, -0.03], hipX: 0.12, hip: 0.86 }], [8.9, { ...wide, hip: 0.9, footL: [-0.14, 0.08, 0], footR: [0.45, 0.1, -0.04], hipX: 0 }], [9.2, { ...STAND, footR: [0.28, 0.16, 0] }], [9.5, STAND], [9.7, STAND],
  );
  return habit(9.7, move);
})();

// Pulls up one sock, then the other, then sorts his shirt out.
const socks = (() => {
  const reach = (side, y) => ({
    hip: 0.8, hipF: -0.1, hipX: side * 0.02, lean: 1.12, roll: -side * 0.05, twist: -side * 0.1, footL: [-0.15, 0.08, side < 0 ? 0.12 : -0.05], footR: [0.15, 0.08, side > 0 ? 0.1 : -0.05],
    armL: [1.1, 0.1, 0.4], armR: [1.1, 0.1, 0.4], handL: hand(side * 0.16 - 0.07, y, side < 0 ? 0.16 : 0.13), handR: hand(side * 0.16 + 0.07, y, side < 0 ? 0.16 : 0.13), headPitch: -0.35,
  });
  const waist = (y, f) => ({ ...STAND, lean: 0.08, headPitch: -0.35, armL: [0.2, 0.4, 1.3], armR: [0.2, 0.4, 1.3], handL: hand(-0.17, y, f), handR: hand(0.17, y, f) });
  return habit(8, film(
    [0, STAND], [0.4, { ...STAND, lean: 0.2, headPitch: -0.45 }], [1.1, reach(-1, 0.3)], [1.35, reach(-1, 0.28)], [1.75, reach(-1, 0.47)], [2.05, reach(-1, 0.34)], [2.45, reach(-1, 0.48)],
    [3.1, reach(1, 0.3)], [3.3, reach(1, 0.28)], [3.7, reach(1, 0.47)], [4, reach(1, 0.35)], [4.4, reach(1, 0.48)], [5.2, waist(0.98, 0.15)], [5.6, waist(0.94, 0.15)], [5.95, waist(1.02, 0.14)], [6.3, waist(0.95, 0.15)], [7, STAND], [8, STAND],
  ));
})();

// Keeps his legs warm: bouncing, knees up, and shaking his arms out.
const kneesUp = habit(7, (t) => {
  const on = bump(t, 0.3, 1, 4.6, 5.2);
  const beat = t * 8.6;
  const lift = (phase) => Math.max(Math.sin(phase), 0) ** 1.3;
  const [L, R] = [lift(beat), lift(beat + Math.PI)];
  const run = {
    ...POSES.idle, y: 0.045 * Math.abs(Math.sin(beat)), hip: 0.93, lean: 0.06, twist: 0.12 * Math.sin(beat), footL: [-0.12, 0.09 + 0.46 * L, 0.02 + 0.16 * L], footR: [0.12, 0.09 + 0.46 * R, 0.02 + 0.16 * R],
    toeL: 0.5 * L + 0.2, toeR: 0.5 * R + 0.2, armL: [-0.7 * Math.sin(beat), 0.2, 1.5], armR: [0.7 * Math.sin(beat), 0.2, 1.5],
  };
  const loose = bump(t, 5, 5.4, 6.1, 6.7);
  const shake = Math.sin(t * 24) * 0.12;
  const shaking = { ...POSES.idle, ...STAND, hip: 0.925, armL: [0.1 + shake, 0.42, 0.25 + shake], armR: [0.1 - shake, 0.42, 0.25 - shake], roll: 0.03 * Math.sin(t * 7) };
  return act(act({ ...POSES.idle, ...STAND }, run, on), shaking, loose);
});

// Hands on hips, a look round, an arm across the forehead.
const breather = (() => {
  const HIPS = { ...STAND, hip: 0.93, hipX: 0.03, lean: 0.02, pelvis: [0, 0, 0.05], footR: [0.2, 0.08, 0.06], armL: [-0.2, 0.7, 1.2], armR: [-0.2, 0.7, 1.2], handL: hand(-0.2, 1.02, 0.03), handR: hand(0.2, 1.02, 0.03) };
  const BROW = { ...HIPS, armR: [1.5, 0.4, 2], handR: hand(0.16, 1.62, 0.2), headPitch: -0.15 };
  return habit(8.6, film(
    [0, STAND], [0.5, { ...STAND, footR: [0.18, 0.14, 0.04], armL: [0, 0.4, 0.7], armR: [0, 0.4, 0.7] }], [1.1, HIPS], [1.8, { ...HIPS, headYaw: 0.75, twist: 0.1, lean: -0.03, headPitch: 0.05 }], [2.7, { ...HIPS, headYaw: 0.8, twist: 0.12, lean: -0.05 }],
    [3.5, { ...HIPS, hipX: -0.03, pelvis: [0, 0, -0.05], headYaw: -0.65, twist: -0.1, headPitch: 0.1 }], [4.3, { ...HIPS, hipX: -0.03, pelvis: [0, 0, -0.05], headYaw: -0.6, lean: -0.08, headPitch: 0.25 }],
    [5.1, { ...BROW, handR: hand(0.2, 1.6, 0.17) }], [5.6, { ...BROW, handR: hand(-0.02, 1.62, 0.2) }], [6.1, { ...STAND, armR: [0.4, 0.7, 0.5], handL: HIPS.handL, armL: HIPS.armL }], [6.4, { ...STAND, armR: [-0.2, 0.6, 0.1], headYaw: 0.1 }], [7.2, STAND], [8.6, STAND],
  ));
})();

// Calls a teammate over, shakes his hand, has a word, and off he goes.
const callOver = (() => {
  const end = 11.5;
  const to = 1.93; // which way the teammate stands
  const spot = [-0.82, -0.3];
  const P = runner({ face: [[1.1, 1.8, to, 9.6, 10.6]] }, [0, 0, 0], [end, 0, 0]);
  const M = runner({ flow: true, face: [[2.7, 3.2, to - Math.PI, 8.4, 8.9]] }, [0, -6.5, -6.5], [0.9, -6.4, -6.4], [2.9, -1.3, -1], [3.35, ...spot], [8.5, ...spot], [9.3, -2, -2], [11.2, -8, -8]);
  const shake = (t) => [spot[0] / 2, 1.08 + 0.05 * Math.sin((t - 3.7) * 12) * bump(t, 3.7, 3.85, 4.5, 4.7), spot[1] / 2];
  const grip = (pose, t) => {
    const w = bump(t, 3.2, 3.65, 4.6, 5);
    const [x, y, f] = toLocal(pose, shake(t));
    return w <= 0 ? pose : { ...pose, lean: pose.lean + 0.1 * w, handR: hand(x, y, f - 0.09, w), armR: [lerp(pose.armR[0], 0.7, w), lerp(pose.armR[1], 0.15, w), lerp(pose.armR[2], 0.9, w), 0] };
  };
  // Talking with his hands, or listening.
  const chat = (pose, t, from, until) => {
    const w = bump(t, from, from + 0.35, until - 0.4, until);
    const a = Math.sin(t * 3.7);
    const b = Math.sin(t * 2.6 + 1);
    return act(pose, { ...POSES.idle, lean: 0.07, twist: 0.05 * a, armR: [0.75 + 0.25 * a, 0.25 + 0.12 * b, 1.1 - 0.25 * a, 0.3], armL: [0.35 + 0.15 * b, 0.3, 1.1 + 0.15 * a, -0.2], headPitch: 0.06 * b, footL: pose.footL, footR: pose.footR }, w);
  };
  const nod = (pose, t, from, until) => ({ ...pose, headPitch: pose.headPitch - 0.12 * (0.5 - 0.5 * Math.cos(t * 8)) * bump(t, from, from + 0.3, until - 0.3, until) });
  const waving = (t, a, b) => bump(t, a, a + 0.4, b - 0.4, b);
  const stand = { ...POSES.idle, ...STAND };
  return {
    end,
    sample(t) {
      let player = P(t, stand);
      player = act(player, { ...stand, lean: -0.02, roll: 0.06, armR: [0.3, 2.35 + 0.2 * Math.sin(t * 9), 0.35 + 0.35 * Math.sin(t * 9)], headPitch: 0.05 }, waving(t, 0.4, 2.1)); // over here
      player = { ...player, headYaw: player.headYaw + 1 * bump(t, 0.2, 0.6, 1.1, 1.8) };
      player = nod(chat(grip(player, t), t, 4.9, 6.6), t, 6.8, 8.3);
      player = act(player, { ...stand, armR: [1.1, 0.5, 1.2] }, waving(t, 8.6, 9.7));
      const mate = nod(chat(grip(M(t), t), t, 6.4, 8.3), t, 5, 6.4);
      return { player: at(player, t, 0, end), mate };
    },
  };
})();

export const HABITS = { tieShoe, thighStretch, lunges, socks, kneesUp, breather, callOver };
