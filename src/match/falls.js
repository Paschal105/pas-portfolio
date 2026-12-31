// Everything that ends on the grass: slides, falls and the keeper's dives. Each is
// one continuous movement, timed from the moment that matters (time 0).
import { act, film } from './gait';
import { bump, hand, mirror, POSES, smooth } from './pose';

const DOWN_L = hand(-0.4, 0.06, -0.34);
const DOWN_R = hand(0.4, 0.06, -0.34);

// Drops onto his left hip, right leg through the ball, and pops back up. 0 is contact.
const sliding = film(
  [-0.5, { hip: 0.88, lean: 0.24, footL: [-0.12, 0.08, 0.22], footR: [0.12, 0.3, -0.4], toeR: 0.9, armL: [0.5, 0.35, 1], armR: [-0.4, 0.4, 1] }],
  [-0.32, { hip: 0.72, lean: -0.08, twist: 0.12, footL: [-0.13, 0.08, 0.06], footR: [0.11, 0.24, 0.48], toeR: -0.1, armL: [-0.3, 0.75, 0.5], armR: [0.6, 0.8, 0.5] }],
  [-0.16, { hip: 0.38, lean: -0.42, twist: 0.2, roll: 0.08, footL: [-0.2, 0.1, 0.06], toeL: 0.3, kneeL: 0.5, footR: [0.08, 0.17, 0.84], toeR: -0.35, armL: [-0.8, 0.6, 0.1], armR: [0.5, 1.2, 0.3], headPitch: 0.1 }],
  [0, { hip: 0.17, lean: -0.62, twist: 0.22, roll: 0.14, footL: [-0.26, 0.1, 0.3], toeL: 0.5, kneeL: 1.1, footR: [0.06, 0.15, 1], toeR: -0.4, armL: [-0.9, 0.6, 0.1], handL: DOWN_L, armR: [0.3, 1.35, 0.25], headPitch: 0.3 }],
  [0.26, { hip: 0.15, lean: -0.56, twist: 0.16, roll: 0.16, footL: [-0.26, 0.1, 0.32], toeL: 0.5, kneeL: 1.1, footR: [0.08, 0.13, 0.98], toeR: -0.5, armL: [-0.9, 0.6, 0.1], handL: DOWN_L, armR: [0.4, 1.15, 0.35], headPitch: 0.3 }],
  [0.52, { hip: 0.24, lean: -0.1, twist: 0.1, roll: 0.14, footL: [-0.24, 0.1, 0.24], toeL: 0.4, kneeL: 0.9, footR: [0.12, 0.09, 0.6], toeR: -0.2, armL: [-0.7, 0.6, 0.1], handL: hand(-0.4, 0.06, -0.2), armR: [0.7, 0.8, 0.5] }],
  [0.78, { hip: 0.46, lean: 0.5, roll: 0.08, footL: [-0.18, 0.12, -0.22], toeL: 0.9, footR: [0.14, 0.08, 0.34], armL: [0.1, 0.5, 0.2], armR: [0.8, 0.5, 0.8] }],
  [1.02, { hip: 0.74, lean: 0.46, footL: [-0.15, 0.13, -0.3], toeL: 0.7, footR: [0.13, 0.08, 0.22], armL: [0.4, 0.4, 0.9], armR: [-0.2, 0.4, 0.9] }],
  [1.3, { hip: 0.89, lean: 0.2, footL: [-0.13, 0.08, 0.1], footR: [0.13, 0.08, 0], armL: [0.1, 0.3, 0.8], armR: [0.1, 0.3, 0.8] }],
);
export const slideTackle = (pose, t, contact) => act(pose, sliding(t - contact), bump(t, contact - 0.55, contact - 0.36, contact + 1.05, contact + 1.35));

// Legs go, he staggers back and sits down hard. 0 is when he loses his footing.
const sitting = { ...POSES.sit, handL: DOWN_L, handR: DOWN_R, armL: [-0.75, 0.45, 0.1], armR: [-0.75, 0.45, 0.1] };
const staggering = film(
  [0, { hip: 0.82, lean: 0.12, footL: [-0.28, 0.08, 0.06], footR: [0.26, 0.08, -0.02], armL: [0.3, 0.9, 0.6], armR: [0, 0.9, 0.6] }],
  [0.16, { hip: 0.8, lean: -0.14, twist: 0.18, roll: -0.08, footL: [-0.24, 0.08, 0.2], toeL: -0.3, footR: [0.24, 0.18, -0.2], toeR: 0.3, armL: [0.9, 1.1, 0.4], armR: [0.5, 1.5, 0.3], headPitch: -0.1 }],
  [0.34, { hip: 0.58, lean: -0.3, twist: -0.06, footL: [-0.24, 0.12, 0.42], toeL: -0.5, footR: [0.24, 0.08, 0.1], armL: [0.3, 1.2, 0.3], armR: [-0.3, 1.3, 0.3], headPitch: 0.1 }],
  [0.5, { hip: 0.3, lean: -0.42, footL: [-0.25, 0.24, 0.66], toeL: -0.7, footR: [0.24, 0.12, 0.42], toeR: -0.3, armL: [-0.7, 0.6, 0.15], armR: [-0.7, 0.7, 0.15], handL: hand(-0.4, 0.14, -0.34, 0.6), handR: hand(0.4, 0.14, -0.34, 0.6), headPitch: 0.25 }],
  [0.62, { ...sitting, hip: 0.14, lean: -0.52, footL: [-0.25, 0.3, 0.76], footR: [0.23, 0.2, 0.56], headPitch: 0.35 }],
  [0.82, { ...sitting, lean: -0.36, footL: [-0.24, 0.1, 0.8], headPitch: 0.1 }],
  [1.05, sitting],
  [1.3, sitting],
);
export const fallBack = (pose, t, at) => act(pose, staggering(t - at), smooth(t, at - 0.12, at + 0.12));

// Clipped from behind at full speed: flies, breaks the fall with his hands, rolls
// onto his side, holds the shin, and gets up again. 0 is the contact.
const SHIN = { handL: hand(0.07, 0.3, 0.4), handR: hand(0.21, 0.24, 0.41) };
const hurt = { ...POSES.hurt, ...SHIN, headPitch: -0.2 };
const tumbling = film(
  [-0.08, { hip: 0.88, lean: 0.22, footL: [-0.12, 0.1, 0.2], footR: [0.12, 0.3, -0.4], toeR: 1, armL: [0.4, 0.4, 1], armR: [-0.3, 0.4, 1] }],
  [0.1, { y: 0.06, hip: 0.86, lean: 0.55, twist: 0.12, footL: [-0.12, 0.24, -0.4], toeL: 1, footR: [0.13, 0.42, -0.5], toeR: 1.3, armL: [1.1, 0.6, 0.5], armR: [0.7, 0.8, 0.5], headPitch: 0.1 }],
  [0.26, { y: 0.12, hip: 0.68, lean: 1, twist: 0.1, footL: [-0.12, 0.4, -0.66], toeL: 1.3, footR: [0.14, 0.46, -0.52], toeR: 1.3, armL: [1.7, 0.35, 0.3], armR: [1.8, 0.4, 0.3], headPitch: 0.4 }],
  [0.42, { y: 0, hip: 0.42, lean: 1.2, twist: 0.05, roll: 0.05, footL: [-0.13, 0.3, -0.66], toeL: 1.3, footR: [0.14, 0.34, -0.5], toeR: 1.3, armL: [1.6, 0.35, 0.5], armR: [1.6, 0.35, 0.5], handL: hand(-0.22, 0.05, 0.72), handR: hand(0.26, 0.05, 0.68), headPitch: 0.5 }],
  [0.58, { hip: 0.24, lean: 1.02, twist: 0.3, roll: 0.3, footL: [-0.16, 0.2, -0.46], toeL: 1.1, footR: [0.12, 0.3, -0.24], toeR: 0.9, armL: [1.4, 0.4, 0.8], armR: [1.1, 0.5, 0.8], handL: hand(-0.3, 0.05, 0.56), handR: hand(0.16, 0.08, 0.52, 0.7), headPitch: 0.2 }],
  [0.8, { hip: 0.16, lean: 0.5, twist: 0.3, roll: 0.42, footL: [-0.26, 0.14, 0.24], toeL: 0.2, kneeL: 0.8, footR: [0.12, 0.26, 0.2], toeR: 0.2, armL: [0.2, 0.7, 0.3], armR: [0.9, 0.3, 0.9], handL: hand(-0.48, 0.05, 0.05) }],
  [1.06, { ...hurt, lean: 0.24, roll: 0.16, footL: [-0.25, 0.12, 0.68], footR: [0.14, 0.12, 0.38], handL: hand(0.07, 0.3, 0.36, 0.8) }],
  [1.3, hurt],
  [2.1, { ...hurt, lean: 0.42 }],
  [2.35, { hip: 0.22, lean: 0.4, roll: 0.16, footL: [-0.22, 0.12, 0.26], toeL: 0.2, kneeL: 0.9, footR: [0.15, 0.08, 0.36], armL: [-0.2, 0.6, 0.1], handL: hand(-0.42, 0.05, -0.05), armR: [0.8, 0.2, 0.8], handR: hand(0.2, 0.42, 0.24) }],
  [2.62, { hip: 0.46, lean: 0.6, roll: 0.06, footL: [-0.14, 0.13, -0.32], toeL: 1.1, footR: [0.15, 0.08, 0.26], armL: [0.2, 0.4, 0.2], armR: [0.7, 0.2, 0.8], handR: hand(0.18, 0.52, 0.26) }],
  [2.9, { hip: 0.76, lean: 0.55, footL: [-0.14, 0.1, -0.2], toeL: 0.5, footR: [0.15, 0.08, 0.18], armL: [0.3, 0.3, 0.6], armR: [0.6, 0.2, 0.6], handR: hand(0.2, 0.56, 0.2, 0.8) }],
  [3.2, { hip: 0.92, lean: 0.14, footL: [-0.13, 0.08, 0], footR: [0.14, 0.08, 0.06] }],
);
export function tripped(pose, t, contact) {
  const s = t - contact;
  const down = act(pose, tumbling(s), bump(t, contact - 0.1, contact + 0.06, contact + 2.95, contact + 3.3));
  const rock = Math.sin(s * 5) * bump(s, 1.2, 1.5, 1.95, 2.2);
  return { ...down, lean: down.lean + 0.07 * rock, headPitch: down.headPitch + 0.08 * rock };
}

// Goes in for the ball with his right boot and has to pull himself round again.
const poking = film(
  [0, { hip: 0.8, lean: 0.3, footL: [-0.22, 0.08, 0.1], footR: [0.24, 0.08, -0.1], armL: [0.2, 0.7, 0.7], armR: [0.2, 0.7, 0.7], headPitch: -0.2 }],
  [0.16, { hip: 0.76, lean: 0.22, twist: 0.2, roll: 0.06, footL: [-0.18, 0.08, -0.08], footR: [0.18, 0.2, 0.2], armL: [0.5, 0.8, 0.6], armR: [-0.3, 0.8, 0.6], headPitch: -0.3 }],
  [0.34, { hip: 0.66, lean: 0.16, twist: 0.32, roll: 0.1, footL: [-0.16, 0.12, -0.42], toeL: 0.6, footR: [0.12, 0.1, 0.6], toeR: -0.3, armL: [0.9, 0.7, 0.4], armR: [-0.8, 0.8, 0.4], headPitch: -0.3 }],
  [0.54, { hip: 0.65, lean: 0.36, twist: 0.12, footL: [-0.17, 0.14, -0.5], toeL: 0.8, footR: [0.13, 0.08, 0.5], armL: [0.6, 0.9, 0.5], armR: [-0.4, 1, 0.5], headPitch: -0.1 }],
  [0.8, { hip: 0.76, lean: 0.36, twist: -0.12, footL: [-0.18, 0.2, -0.2], toeL: 0.7, footR: [0.16, 0.08, 0.24], armL: [0.1, 0.7, 0.8], armR: [0.4, 0.7, 0.8] }],
  [1.1, { hip: 0.85, lean: 0.24, footL: [-0.17, 0.08, 0.16], footR: [0.16, 0.08, -0.04], armL: [0.2, 0.5, 0.9], armR: [0, 0.5, 0.9] }],
);
export const poke = (pose, t, at, side) => {
  const shape = poking(t - at);
  return act(pose, side < 0 ? mirror(shape) : shape, bump(t, at - 0.1, at + 0.14, at + 0.75, at + 1.15));
};

// A little hop to get set, a step, a push off the near leg, full stretch, then down
// on hip and shoulder and a short slide. This one goes to his left; 0 is the push.
const READY = { hip: 0.78, lean: 0.34, footL: [-0.3, 0.08, 0.02], footR: [0.3, 0.08, 0.02], armL: [0.4, 0.8, 0.7], armR: [0.4, 0.8, 0.7] };
const diving = film(
  [-0.34, READY],
  [-0.2, { ...READY, y: 0.07, hip: 0.86, footL: [-0.27, 0.1, 0], footR: [0.27, 0.1, 0], toeL: 0.4, toeR: 0.4, armL: [0.5, 1, 0.6], armR: [0.5, 1, 0.6] }],
  [-0.06, { ...READY, hip: 0.68, hipX: -0.04, roll: 0.06, footL: [-0.36, 0.08, 0.02], footR: [0.34, 0.08, 0], armL: [0.1, 0.8, 0.7], armR: [0.2, 0.7, 0.8] }],
  [0.08, { hip: 0.64, hipX: -0.2, lean: 0.3, roll: 0.3, twist: 0.12, footL: [-0.5, 0.08, 0.06], footR: [0.32, 0.12, -0.02], toeR: 0.5, armL: [0.3, 1, 0.6], armR: [0.8, 0.3, 0.8] }],
  [0.24, { hip: 0.86, hipX: -0.06, lean: 0.12, roll: 0.24, twist: 0.1, footL: [-0.24, 0.1, 0], toeL: 0.9, footR: [0.26, 0.26, 0.04], toeR: 0.8, armL: [0.4, 1.9, 0.4], armR: [1.1, 1.3, 0.5], headPitch: 0.05 }],
  [0.42, { hip: 0.93, lean: -0.04, roll: 0.1, footL: [-0.08, 0.1, -0.16], toeL: 1.2, footR: [0.18, 0.34, 0.1], toeR: 0.9, armL: [0.25, 2.75, 0.08], armR: [0.35, 2.7, 0.12], headPitch: 0.1 }],
  [0.6, { hip: 0.93, lean: -0.02, roll: 0.04, footL: [-0.08, 0.14, -0.24], toeL: 1.2, footR: [0.16, 0.36, 0.06], toeR: 0.9, armL: [0.3, 2.8, 0.06], armR: [0.45, 2.75, 0.1], headPitch: 0.1 }],
  [0.8, { hip: 0.9, lean: 0.14, roll: -0.06, footL: [-0.09, 0.24, -0.28], toeL: 1.1, footR: [0.16, 0.34, 0.24], toeR: 0.7, armL: [0.55, 2.6, 0.2], armR: [0.9, 2.4, 0.35] }],
  [1.1, { hip: 0.88, lean: 0.24, roll: -0.04, footL: [-0.1, 0.28, -0.2], toeL: 0.9, footR: [0.15, 0.4, 0.3], toeR: 0.6, armL: [1.25, 1.2, 0.5], armR: [1.35, 0.7, 0.45], headPitch: -0.1 }],
  [1.6, { hip: 0.88, lean: 0.26, roll: -0.04, footL: [-0.1, 0.26, -0.18], toeL: 0.8, footR: [0.15, 0.38, 0.3], toeR: 0.5, armL: [1.5, -0.25, 0.55], armR: [1.5, 0, 0.25], headPitch: -0.25 }],
);
// side is where he goes across the pitch: 1 or -1.
export function dive(pose, t, at, side, { along, over, height }) {
  const s = t - at;
  if (s < -0.5) return pose;
  const shape = diving(s);
  const out = act(pose, side < 0 ? mirror(shape) : shape, smooth(s, -0.5, -0.32));
  return { ...out, x: pose.x + side * along(s), tilt: side * over(s), y: out.y + height(s) };
}
