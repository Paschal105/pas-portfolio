// What the crowd is doing, from 0 to 1 each. The people read it in Crowd.jsx.
import { clamp } from './pose';
import { match } from './state';

export const mood = { time: 0, clap: 0.12, cheer: 0, gasp: 0, siu: -1, wave: -1 };
let wait = 24; // seconds until the next wave goes round while nothing happens
let after = 0; // they keep going for a while after a goal

export function advanceCrowd(dt) {
  mood.time += dt;
  const { move, t, idle } = match;
  const level = idle ? 0.75 : 1;
  let clap = 0.12;
  let cheer = 0;
  let gasp = 0;
  mood.siu = -1;
  after = Math.max(after - dt, 0);
  if (move) {
    const { shot, cues = [], loud = [] } = move;
    const during = ([from, until]) => t >= from && t < until;
    clap = idle ? 0.2 : 0.35;
    if (loud.some(during)) {
      clap = 0.55;
      cheer = 0.35 * level;
    }
    if (cues.some(([time, name]) => name === 'groan' && t >= time + 0.1 && t < time + 2.4)) {
      gasp = 0.75;
      cheer = 0;
    }
    if (shot && t >= shot.goal) after = 9;
    // They jump with him and throw their arms down as he lands.
    const siu = cues.find(([time, name]) => name === 'siu' && t >= time - 0.6 && t < time + 1.3);
    if (siu) mood.siu = t - siu[0] + 0.6;
  }
  if (after > 0) {
    cheer = Math.max(cheer, 0.95 * level * clamp(after / 5, 0.25, 1));
    clap = 0.9;
  }
  const quick = 1 - Math.exp(-dt * 4);
  const slow = 1 - Math.exp(-dt * 0.9);
  for (const [key, to] of [['clap', clap], ['cheer', cheer], ['gasp', gasp]]) mood[key] += (to - mood[key]) * (to > mood[key] ? quick : slow);

  // A wave round the ground when it is quiet.
  if (mood.wave >= 0) {
    mood.wave += dt * 0.085;
    if (mood.wave > 1.15 || (move && !idle)) mood.wave = -1;
  } else if (!move) {
    wait -= dt;
    if (wait < 0) {
      wait = 45;
      mood.wave = 0;
    }
  }
}
