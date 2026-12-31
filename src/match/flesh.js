// The last touch before a pose reaches the screen: planted feet stay planted, and
// the upper body follows with a little weight instead of snapping.
import { clamp, mix, smooth, toLocal, toWorld } from './pose';

const LOOSE = { hip: 0.03, hipX: 0.05, hipF: 0.05, pelvis: 0.045, lean: 0.06, twist: 0.045, roll: 0.05, tilt: 0.07, armL: 0.04, armR: 0.04, headYaw: 0.08, headPitch: 0.07, kneeL: 0.05, kneeR: 0.05 };
const GRIP = 0.17; // how far the body may drift before a foot has to let go
const memory = {};
let clock = 0;
const own = {}; // everyone breathes in his own time

// Nobody stands perfectly still: they breathe and shift their weight.
function breathing(role, pose, w) {
  own[role] ??= Object.keys(own).length * 2.7;
  const t = clock * 0.9 + own[role];
  const sway = w * (0.7 * Math.sin(t * 0.8) + 0.3 * Math.sin(t * 1.37));
  const breath = w * Math.sin(t * 2.1);
  return {
    ...pose, hipX: pose.hipX + 0.016 * sway, roll: pose.roll - 0.018 * sway, lean: pose.lean + 0.013 * breath,
    pelvis: [pose.pelvis[0], pose.pelvis[1], pose.pelvis[2] + 0.028 * sway], headYaw: pose.headYaw + 0.09 * w * Math.sin(t * 0.53),
    armL: pose.armL.map((v, i) => (i < 2 ? v + 0.018 * breath : v)), armR: pose.armR.map((v, i) => (i < 2 ? v + 0.018 * breath : v)),
  };
}

export function forget() {
  for (const role in memory) delete memory[role];
}

export function alive(role, exact, dt) {
  if (role === 'player') clock += dt;
  const last = memory[role];
  const moved = last ? Math.hypot(exact.x - last.x, exact.f - last.f) : 9;
  if (moved > 0.7) {
    memory[role] = { x: exact.x, f: exact.f, still: 1, soft: exact, footL: { gap: [0, 0] }, footR: { gap: [0, 0] } };
    return exact;
  }
  last.still += (1 - smooth(moved / Math.max(dt, 0.001), 0.1, 0.8) - last.still) * clamp(dt * 5);
  const pose = breathing(role, exact, last.still * smooth(exact.hip, 0.6, 0.8));
  last.x = pose.x;
  last.f = pose.f;
  const out = { ...pose };
  for (const key in LOOSE) {
    const w = 1 - Math.exp(-dt / LOOSE[key]);
    out[key] = mix({ v: last.soft[key] }, { v: pose[key] }, w).v;
  }
  last.soft = out;

  for (const [foot, toe] of [['footL', 'toeL'], ['footR', 'toeR']]) {
    const state = last[foot];
    const [wx, wy, wf] = toWorld(pose, pose[foot]);
    const down = wy < 0.099 && Math.abs(pose[toe]) < 0.45;
    if (down && !state.held) state.held = [wx + state.gap[0], wf + state.gap[1]];
    if (state.held) {
      state.gap = [state.held[0] - wx, state.held[1] - wf];
      if (!down || Math.hypot(...state.gap) > GRIP) state.held = null;
    } else {
      const fade = Math.exp(-dt * 13);
      state.gap = [state.gap[0] * fade, state.gap[1] * fade];
    }
    out[foot] = toLocal(pose, [wx + state.gap[0], wy, wf + state.gap[1]]);
  }
  return out;
}
