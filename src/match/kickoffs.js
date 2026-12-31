// Ways to start the match. Each one ends with something filling the screen, which
// is when the page behind it changes.
import { act, BALL, runner, shoot } from './gait';
import { mixBall, park, PARKED, REST } from './moves';
import { bump, POSES, smooth, track } from './pose';
import { at, passing, plant, spot, touch, trick } from './skills';

// Out of the waiting pose, with his boot still on the ball.
const off = (t, player, ball) => {
  const w = 1 - smooth(t, 0, 0.3);
  const b = mixBall(ball, PARKED, w);
  return { player: w > 0 ? park(player, b, w) : player, ball: b };
};
const kickOff = (name, { wipeAt, duration = wipeAt + 0.9, ...rest }, sample) => ({ name, wipeAt, duration, ...rest, sample });

// Straight down the middle.
const surge = (() => {
  const P = runner({ flow: true }, [0, 0, 0], [0.3, 0, 0.1], [1.1, 0.25, 2.6], [1.9, -0.2, 6.6], [2.75, 0.05, 11.4]);
  const camera = track([0, REST], [1, [0.35, 0.8, 6.6, 0.1, 0.95, 2, 40]], [2, [0, 0.85, 9.1, 0, 0.95, 7, 50]], [2.75, [0, 1, 9.7, 0, 1.05, 8.5, 56]]);
  return kickOff('Surge', { wipeAt: 1.85, touches: [0.3, 0.9, 1.4, 1.8] }, (t) => ({ ...off(t, P(t), P.feet(t)), camera: camera(t) }));
})();

// Gives it to a teammate, runs, gets it back.
const giveAndGo = (() => {
  const P = runner({ flow: true, sync: [[0.6, 0.9]] }, [0, 0, 0], [0.45, 0, 0.12], [1.2, 0.5, 2.3], [2.1, 0.3, 6.4], [3.1, 0, 12]);
  const M = runner({ flow: true, from: 0.4, face: [[0, 0.1, -1.1, 1.5, 2]] }, [0, -3.4, 1.6], [0.8, -3.2, 2.4], [1.4, -2.9, 3.8], [2.2, -2.3, 6.6], [3.1, -2.2, 10.5]);
  const camera = track([0, REST], [0.9, [2.4, 1.3, 6.2, -1.1, 0.9, 1.8, 48]], [1.7, [1.1, 0.9, 9, -0.6, 0.95, 5, 50]], [2.4, [0.15, 0.9, 10.2, 0, 1, 8, 54]], [3.1, [0.05, 1, 10.4, 0, 1.05, 9, 56]]);
  return kickOff('Give and go', { wipeAt: 2.2, touches: [0.5, 1.25, 1.75] }, (t) => {
    const holder = (s) => mixBall(PARKED, [0.12, BALL, 0.6], smooth(s, 0, 0.4));
    const ball = passing(t, holder, [0.5, 1.15, M.feet], [1.25, 1.75, P.feet]);
    const player = touch(P(t), 'footR', holder(0.5), bump(t, 0.32, 0.5, 0.54, 0.75));
    const mate = touch(M(t), 'footR', M.feet(1.25), bump(t, 1.1, 1.25, 1.29, 1.5));
    return { ...off(t, player, ball), mate, camera: camera(t) };
  });
})();

// Turns away from nobody in particular, then goes.
const spinAway = (() => {
  const P = runner(
    { flow: true, turn: track([0.55, 0], [0.75, 0.5], [1, 2.3], [1.25, 4.2], [1.5, 5.7], [1.75, Math.PI * 2]), sync: [[0.42, 0.53], [1.85, 0.27]] },
    [0, 0, 0], [0.4, 0, 0.2], [0.75, 0.02, 0.75], [1, 0.26, 1.2], [1.3, 0.6, 1.8], [1.6, 0.85, 2.6], [2.2, 0.5, 5.2], [3.3, 0, 11.4],
  );
  const T = trick(P, {
    from: 0.42, to: 1.85,
    ball: [[0.6, 0.12, 1], [0.72, 0.1, 1.1], [0.92, 0.12, 1.1], [1.08, 0.2, 1.16], [1.3, 0.6, 1.74], [1.55, 0.92, 2.65], [1.7, 0.95, 3.15]],
    right: [at(0.62, 0, 0.42, -0.14, -0.1), at(0.72, 0, 0.345, -0.05, -0.15), at(0.86, 0, 0.345, -0.02, -0.1), plant(1.02, 1.42, 0.1), at(1.56, 0.1, 0.2, -0.3, 0.5), plant(1.7, 1.98, 0.1)],
    left: [plant(0.4, 0.88, -0.12), at(1.06, 0, 0.4, -0.06), at(1.13, 0, 0.345, -0.02, -0.1), at(1.27, 0, 0.345, -0.02, 0.1), plant(1.43, 1.74, -0.1)],
    body: [
      [0.62, { lean: 0.14, twist: 0.15, armL: [0.1, 0.8, 0.6], armR: [-0.2, 0.7, 0.6] }],
      [0.8, { hip: 0.84, lean: 0.12, twist: 0.4, roll: 0.1, armL: [-0.3, 1.1, 0.4], armR: [0.4, 1.1, 0.5] }],
      [1.04, { y: 0.05, hip: 0.87, lean: 0.1, twist: 0.35, roll: 0.12, armL: [-0.2, 1.3, 0.35], armR: [0.5, 1.2, 0.5], headYaw: 0.5, headPitch: -0.1 }],
      [1.27, { hip: 0.83, lean: 0.14, twist: 0.25, roll: 0.14, armL: [0, 1.05, 0.5], armR: [0.5, 0.9, 0.7], headYaw: 0.7, headPitch: -0.1 }],
      [1.5, { hip: 0.81, lean: 0.28, roll: 0.08, armL: [0.4, 0.6, 0.9], armR: [-0.1, 0.6, 0.9], headYaw: 0.3 }],
    ],
  });
  const camera = track([0, REST], [1, [-1.4, 1.1, 5.4, 0.2, 0.85, 1.2, 38]], [1.8, [-0.5, 0.8, 8, 0.4, 0.9, 3.4, 44]], [2.6, [0.1, 0.9, 9.6, 0.1, 1, 7.4, 54]], [3.3, [0, 1, 9.8, 0, 1.05, 8.6, 56]]);
  return kickOff('Spin away', { wipeAt: 2.2, duration: 3.1, touches: [0.72, 1.13, 1.9] }, (t) => ({ ...off(t, T(t), T.ball(t)), camera: camera(t) }));
})();

// Rolls it onto his toe, flicks it up and chases it.
const flickUp = (() => {
  const up = 0.72;
  const down = 1.75;
  const P = runner({ flow: true, sync: [[0.2, 0.62], [1.25, 0.27]] }, [0, 0, 0], [0.75, 0, 0.04], [1.25, 0.05, 1], [1.9, 0.15, 3.9], [2.9, 0, 9.6], [3.2, 0, 11.4]);
  const T = trick(P, {
    from: 0.12, to: 1.25, leaves: true,
    ball: [[0.3, 0.16, 0.3], [0.5, 0.16, 0.2], [0.6, 0.16, 0.28, 0.17], [up, 0.15, 0.42, 0.52]],
    right: [at(0.3, 0, 0.345, -0.06, -0.15), at(0.45, 0, 0.35, -0.12, 0.1), at(0.52, 0, 0.2, -0.32, 0.1), at(0.58, 0, 0.1, -0.2, 0), at(up, 0, 0.4, -0.13, -0.2), at(0.82, 0, 0.5, 0, 0), plant(1.06, 1.34, 0.12)],
    left: [plant(0.13, 1, -0.12, 0.04), at(1.13, -0.3, 0.26, -0.2, 0.7)],
    body: [
      [0.32, { hip: 0.9, lean: 0.14, headPitch: -0.35, hipX: -0.06 }],
      [0.55, { hip: 0.86, lean: 0.24, hipX: -0.07, headPitch: -0.35, armL: [0.2, 0.75, 0.5], armR: [-0.1, 0.75, 0.5] }],
      [up, { hip: 0.91, lean: 0.04, hipX: -0.06, headPitch: 0, armL: [0.4, 0.95, 0.4], armR: [-0.3, 0.95, 0.4] }],
      [0.95, { hip: 0.88, lean: 0.24, headPitch: 0.35, armL: [0.3, 0.6, 0.8], armR: [0, 0.6, 0.8] }],
      [1.12, { hip: 0.85, lean: 0.34, headPitch: 0.3, armL: [0.5, 0.4, 1.1], armR: [-0.4, 0.4, 1.1] }],
    ],
  });
  const camera = track([0, REST], [0.8, [1.5, 0.7, 4.6, 0.05, 1.2, 0.6, 40]], [1.5, [1.2, 0.7, 7.2, 0.05, 1.3, 2.6, 46]], [2.3, [0.2, 0.85, 9.2, 0, 1, 6.6, 52]], [3.2, [0, 1, 9.8, 0, 1.05, 8.6, 56]]);
  return kickOff('Flick up', { wipeAt: 2.3, touches: [up, down, 2.25] }, (t) => ({ ...off(t, T(t), passing(t, T.ball, [up, down, P.feet, 1.75])), camera: camera(t) }));
})();

// Smashes it straight at whoever is watching.
const atYou = (() => {
  const strike = 1.75;
  const hit = strike + 0.42;
  const P = runner({ flow: true, face: [[0, 0.1, 0]] }, [0, 0, 0], [0.25, 0, 0], [0.95, -0.55, -1.3], [1.15, -0.55, -1.3], [strike, -0.1, 0.02], [2.2, 0, 0.5], [3.2, 0, 1.3]);
  const camera = track([0, REST], [1, [0.7, 1, 5, 0, 0.9, -0.3, 34]], [strike, [0.35, 0.8, 5, 0, 0.85, 0, 36]], [3, [0.35, 0.8, 5, 0, 0.85, 0.4, 38]]);
  return kickOff('At you', { wipeAt: hit - 0.32, duration: hit + 0.6, touches: [strike], cues: [[hit, 'kick', 1]] }, (t) => {
    const ball = passing(t, spot(...PARKED), [strike, hit, spot(0.33, 0.8, 4.72), 0.12]);
    const { player } = off(t, shoot(P(t), t, strike), ball);
    return { player: act(player, { ...POSES.idle, lean: 0.1 }, smooth(t, strike + 0.7, strike + 1)), ball, camera: camera(t) };
  });
})();

export const KICK_OFFS = [surge, giveAndGo, spinAway, flickUp, atYou];
