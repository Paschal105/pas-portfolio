// Everyone else on the pitch. Nobody here follows a script: each man has a place in
// the team, keeps it as the ball moves, stays out of the way of the play and the
// camera, and reacts to what happens.
import { stride } from './gait';
import { alive } from './flesh';
import { AWAY, HOME, HOME_KEEPER, REFEREE } from './kit';
import { bump, clamp, hand, mix, POSES, smooth } from './pose';
import { match } from './state';

// place is [x, metres ahead of Paschal]. Paschal is number 10, and the men he meets
// in the moves (5, 4, 8, the goalkeeper and teammate 7) are in MatchScene.
const man = (team, model, name, number, place, more) => ({ team, model, name, number, place, kit: team === 'home' ? HOME : AWAY, ...more });
export const SQUAD = [
  man('home', 'b', 'SEYI', '1', [0, 0], { kit: HOME_KEEPER, at: [0, -49] }),
  man('home', 'c', 'BAYO', '2', [15, -17]),
  man('home', 'a', 'CHIDI', '3', [-16, -16]),
  man('home', 'c', 'OBI', '6', [-7.5, -21]),
  man('home', 'b', 'KUNLE', '5', [8.5, -22]),
  man('home', 'a', 'JIDE', '4', [10.5, -9]),
  man('home', 'b', 'EFE', '8', [-11, -8]),
  man('home', 'c', 'DARE', '11', [-17, 5]),
  man('home', 'a', 'TOBI', '9', [16, 6]),
  man('away', 'c', 'SOLA', '2', [-19, 11]),
  man('away', 'b', 'UCHE', '3', [18.5, 12]),
  man('away', 'a', 'EBUKA', '6', [9.5, 15]),
  man('away', 'b', 'WALE', '7', [-12.5, 1]),
  man('away', 'c', 'IFE', '11', [13, 0]),
  man('away', 'a', 'KAYODE', '9', [-7, -12]),
  man('away', 'b', 'ZUBI', '10', [7.5, -14]),
  man('referee', 'c', '', '', [-9, -4.5], { kit: REFEREE }),
].map((who, i) => ({ ...who, id: `squad${i}`, i, x: 0, f: 0, yaw: 0, vx: 0, vf: 0, ax: 0, af: 0, phase: i * 0.37, turning: 0, going: false, fresh: true, mood: {}, pose: null }));

// Where they stand around the scorer, seen from him: beside and behind.
const RING = [[-2.1, 1.2], [2.2, 1], [-3.6, 0.2], [3.7, 0.4], [-0.9, 2.7], [1.2, 2.9]];
const REACH = 4.4; // nobody gets closer than this to the play

const STYLE = {
  joy: { ...POSES.joy, armL: [0.1, 2.5, 0.35], armR: [0.2, 2.6, 0.3] },
  fist: { ...POSES.idle, armL: [0.3, 0.3, 1.5], armR: [0.3, 2.6, 0.6] },
  despair: POSES.despair,
  protest: POSES.protest,
  calling: POSES.calling,
  point: { ...POSES.idle, armR: [1.45, 0.25, 0.1], armL: [0.1, 0.25, 0.4], headYaw: -0.15 },
  hips: { ...POSES.idle, handL: hand(-0.2, 1.04, 0.03), handR: hand(0.2, 1.04, 0.03), armL: [-0.3, 0.7, 1.5], armR: [-0.3, 0.7, 1.5] },
  knees: { ...POSES.idle, hip: 0.86, hipF: -0.12, lean: 0.75, footL: [-0.2, 0.08, 0], footR: [0.2, 0.08, 0], handL: hand(-0.2, 0.56, 0.12), handR: hand(0.2, 0.56, 0.12), headPitch: 0.1 },
  whistle: { ...POSES.idle, handR: hand(0.02, 1.6, 0.15), armR: [1.6, 0.2, 2], armL: [1.35, 0.5, 0.05] },
};
const clapping = (t) => {
  const gap = 0.05 + 0.11 * Math.abs(Math.sin(t * 8.5));
  return { ...POSES.idle, lean: 0.07, handL: hand(-gap, 1.27, 0.36), handR: hand(gap, 1.29, 0.36), armL: [0.95, -0.2, 1], armR: [0.95, -0.2, 1] };
};
const QUIET = ['calling', 'clap', 'hips', 'point', 'knees', 'clap'];

let clock = 0;
let party = -99; // the last moment he was celebrating a goal
let seen = null;
let last = 0;
let cut = null;

const feel = (who, name, delay, seconds) => { who.mood = { name, from: clock + delay, until: clock + delay + seconds }; };

// Notices goals, misses and whistles as the move passes them.
function react() {
  const { move, t } = match;
  if (move !== seen || t < last) last = 0;
  seen = move;
  if (!move) return;
  const passed = (time) => last < time && t >= time;
  const { shot, cues = [] } = move;
  if (shot && passed(shot.goal)) {
    for (const who of SQUAD) {
      if (who.team === 'home') feel(who, who.i % 2 ? 'joy' : 'fist', 0.1 + (who.i % 4) * 0.12, 7);
      if (who.team === 'away') feel(who, ['despair', 'hips', 'protest', 'knees'][who.i % 4], 0.3 + (who.i % 3) * 0.3, 6);
    }
  }
  if (shot && t >= shot.goal) party = clock;
  for (const [time, name] of cues) {
    if (!passed(time)) continue;
    for (const who of SQUAD) {
      if (name === 'groan' && who.team === 'home') feel(who, who.i % 3 ? 'despair' : 'protest', (who.i % 4) * 0.15, 1.8 + (who.i % 3) * 0.5);
      if (name === 'whistle' && who.team === 'referee') feel(who, 'whistle', -0.2, 2.6);
    }
  }
  last = t;
}

// Pushes a spot away from a point until it is far enough from it.
function clear(spot, x, f, reach, side) {
  const dx = spot[0] - x;
  const df = spot[1] - f;
  const gap = Math.hypot(dx, df);
  if (gap >= reach) return;
  const [ux, uf] = gap > 0.3 ? [dx / gap, df / gap] : [side, 0];
  spot[0] = x + ux * reach;
  spot[1] = f + uf * reach;
}
// The same for the line between the camera and the player.
function clearView(spot, [cx, , cf], player, reach) {
  const lx = player.x - cx;
  const lf = player.f - cf;
  const long = Math.max(lx * lx + lf * lf, 0.01);
  const along = clamp(((spot[0] - cx) * lx + (spot[1] - cf) * lf) / long);
  clear(spot, cx + lx * along, cf + lf * along, reach, spot[0] < 0 ? -1 : 1);
}

function target(who, now, ring) {
  const { player, camera } = now;
  const side = who.place[0] < 0 ? -1 : 1;
  if (ring.has(who)) {
    const [x, f] = RING[ring.get(who)];
    // Gives him room for the celebration, then crowds round.
    const wide = match.move && match.t < match.move.duration - 1.3 ? 1.9 : 1;
    return [player.x + x * wide, player.f + Math.min(f * wide, 4.6)];
  }
  const slow = clock * 0.16 + who.i * 1.9;
  let spot = who.at
    ? [who.at[0] + 1.2 * Math.sin(slow), who.at[1] + 0.8 * Math.sin(slow * 0.7)]
    : [who.place[0] + 1.6 * Math.sin(slow), player.f + who.place[1] + 2.2 * Math.sin(slow * 0.73 + 1)];
  spot[0] = clamp(spot[0], -31, 31);
  spot[1] = clamp(spot[1], -50, 50 - (who.i % 3));
  // Before kick-off both teams stay in their own half, outside the circle.
  if (match.page === 0 && !match.move) {
    if (who.team === 'home') spot[1] = Math.min(spot[1], -1.2 - (who.i % 3));
    if (who.team === 'away') spot[1] = Math.max(spot[1], 1.5 + (who.i % 3));
    if (who.team === 'away') clear(spot, 0, 0, 9.6, side);
  }
  for (const role of ROLES) if (now[role]) clear(spot, now[role].x, now[role].f, REACH, side);
  clear(spot, now.ball[0], now.ball[2], REACH, side);
  clearView(spot, camera, player, 2.6);
  return spot;
}

const ROLES = ['player', 'mate', 'defender', 'second', 'third', 'keeper'];
const paths = {}; // where the men in the move are heading
function readPaths(now, dt) {
  for (const role of ROLES) {
    const at = now[role];
    if (!at) {
      delete paths[role];
      continue;
    }
    const old = paths[role];
    const fits = old && dt > 0 && Math.hypot(at.x - old.x, at.f - old.f) < 0.7;
    paths[role] = { x: at.x, f: at.f, vx: fits ? (at.x - old.x) / dt : 0, vf: fits ? (at.f - old.f) / dt : 0 };
  }
}
// Steps aside for anyone running at him.
function dodge(who, free) {
  let hurry = 0;
  for (const role in paths) {
    const { x, f, vx, vf } = paths[role];
    const v2 = vx * vx + vf * vf;
    const ahead = v2 > 0.2 ? clamp(((who.x - x) * vx + (who.f - f) * vf) / v2, 0, 1.3) : 0;
    const before = [...free];
    clear(free, x + vx * ahead, f + vf * ahead, 2.3, who.x < x ? -1 : 1);
    hurry = Math.max(hurry, Math.hypot(free[0] - before[0], free[1] - before[1]));
  }
  return hurry;
}
// Two bodies never share one place.
function apart(who, x, f, reach, dt) {
  const dx = who.x - x;
  const df = who.f - f;
  const gap = Math.hypot(dx, df);
  if (gap >= reach) return;
  const push = (reach - gap) * (1 - Math.exp(-dt * 7));
  who.x += (gap > 0.02 ? dx / gap : Math.cos(who.i)) * push;
  who.f += (gap > 0.02 ? df / gap : Math.sin(who.i)) * push;
}

const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function advanceSquad(delta, still) {
  const { now } = match;
  if (!now) return;
  const dt = still ? 0 : delta;
  clock += dt;
  react();
  // A cut to another page: everyone is simply there.
  const jumped = cut && Math.hypot(now.player.x - cut[0], now.player.f - cut[1]) > 3;
  cut = [now.player.x, now.player.f];
  if (jumped) party = -99;

  readPaths(now, dt);
  const celebrating = clock - party < 7 && !(match.move && match.idle && !match.move.shot);
  const ring = new Map();
  if (celebrating) {
    SQUAD.filter((who) => who.team === 'home' && !who.at)
      .sort((a, b) => Math.hypot(a.x - now.player.x, a.f - now.player.f) - Math.hypot(b.x - now.player.x, b.f - now.player.f))
      .slice(0, RING.length)
      .sort((a, b) => a.x - b.x)
      .forEach((who, i) => ring.set(who, [2, 0, 4, 5, 1, 3][i]));
  }

  for (const who of SQUAD) {
    const spot = target(who, now, ring);
    if (who.fresh || jumped || still) {
      Object.assign(who, { x: spot[0], f: spot[1], vx: 0, vf: 0, ax: 0, af: 0, fresh: false, going: false, mood: jumped ? {} : who.mood });
      who.yaw = Math.atan2(who.x - now.ball[0], now.ball[2] - who.f);
      who.turning = 0;
      for (const other of SQUAD) if (other.i < who.i) apart(who, other.x, other.f, 1.6, 9);
    }
    const dx = spot[0] - who.x;
    const df = spot[1] - who.f;
    const gap = Math.hypot(dx, df);
    who.going = gap > (who.going ? 0.3 : 1.7) || (ring.has(who) && gap > 0.5);
    const hurry = ring.has(who) ? 6.6 : match.move && !match.idle ? 6 : 2.6;
    const pace = who.going ? Math.min(gap * (ring.has(who) ? 1.1 : 0.55), hurry) : 0;
    // Speeds up and slows down like a person, never in an instant.
    const push = 3.6;
    let ax = ((dx / (gap || 1)) * pace - who.vx) * 3;
    let af = ((df / (gap || 1)) * pace - who.vf) * 3;
    // Keeps an arm's length from everyone else.
    for (const other of SQUAD) {
      if (other === who) continue;
      const ox = who.x - other.x;
      const of = who.f - other.f;
      const near = Math.hypot(ox, of);
      if (near < 1.3 && near > 0.01) {
        ax += (ox / near) * (1.3 - near) * 9;
        af += (of / near) * (1.3 - near) * 9;
      }
    }
    // Goes round the camera's view instead of through it.
    const free = [who.x, who.f];
    let urgent = 0;
    if (!ring.has(who)) {
      urgent = dodge(who, free);
      ax += (free[0] - who.x) * 14;
      af += (free[1] - who.f) * 14;
    }
    if (!who.at) {
      [free[0], free[1]] = [who.x, who.f];
      clearView(free, now.camera, now.player, ring.has(who) ? 1.9 : 2.6);
      clear(free, now.camera[0], now.camera[2], 4, who.x < now.camera[0] ? -1 : 1);
      ax += (free[0] - who.x) * 7;
      af += (free[1] - who.f) * 7;
    }
    const force = Math.max(Math.hypot(ax, af) / (push + Math.min(urgent, 1) * 5), 1);
    const ease = 1 - Math.exp(-dt * 9);
    who.ax += (ax / force - who.ax) * ease;
    who.af += (af / force - who.af) * ease;
    who.vx += who.ax * dt;
    who.vf += who.af * dt;
    let speed = Math.hypot(who.vx, who.vf);
    if (!who.going && speed < 0.12) who.vx = who.vf = speed = 0;
    who.x += who.vx * dt;
    who.f += who.vf * dt;
    for (const other of SQUAD) if (other !== who) apart(who, other.x, other.f, 0.95, dt);
    for (const role in paths) apart(who, paths[role].x, paths[role].f, 1.05, dt);
    apart(who, now.camera[0], now.camera[2], 2.6, dt);

    // Runs where he is going, but watches the ball when he has time.
    const watch = ring.has(who) ? now.player : { x: now.ball[0], f: now.ball[2] };
    const toBall = Math.atan2(who.x - watch.x, watch.f - who.f);
    const ahead = Math.atan2(-who.vx, who.vf);
    const wanted = speed > 0.2 ? toBall + turnTo(toBall, ahead) * smooth(speed, 1.5, 2.8) : toBall;
    const off = turnTo(who.yaw, wanted);
    const spin = Math.abs(off) < 0.25 && speed < 0.3 ? 0 : clamp(off * 4, -4.5, 4.5);
    who.turning += (spin - who.turning) * (1 - Math.exp(-dt * 8));
    who.yaw += who.turning * dt;

    // Those round the scorer keep it going.
    if (ring.has(who) && !still && !(who.mood.until > clock)) feel(who, ['clap', 'joy', 'fist'][(who.i + Math.floor(clock)) % 3], 0, 2.2);
    // Now and then someone waves, claps, points or rests.
    if (!still && clock > (who.next ??= 2 + who.i * 1.3)) {
      who.next = clock + 9 + ((who.i * 7.3 + clock) % 11);
      if (!(who.mood.until > clock)) feel(who, who.team === 'referee' ? 'hips' : QUIET[Math.floor(clock + who.i) % QUIET.length], 0, 2.4);
    }

    let pose = stride(who, POSES.idle, dt);
    const { name, from, until } = who.mood;
    const w = name && !still ? bump(clock, from, from + 0.45, until - 0.5, until) : 0;
    if (w > 0) {
      const shape = name === 'clap' ? clapping(clock + who.i) : STYLE[name];
      const run = smooth(speed, 0.4, 1.6);
      // On the run only the arms join in.
      const upper = run > 0 && name !== 'hips' && name !== 'knees' && name !== 'whistle';
      const arms = { ...pose, armL: shape.armL, armR: shape.armR, headPitch: shape.headPitch };
      const whole = { ...shape, x: pose.x, f: pose.f, yaw: pose.yaw, tilt: pose.tilt, phase: pose.phase };
      pose = mix(pose, upper ? mix(whole, arms, run) : whole, upper ? w : w * (1 - run));
      if (name === 'joy' && run < 1) pose = { ...pose, y: 0.2 * w * (1 - run) * Math.max(Math.sin(clock * 9 + who.i), 0) };
    }
    // Eyes on the ball.
    pose.headYaw = clamp(turnTo(who.yaw, toBall), -1, 1) * 0.8;
    who.pose = alive(who.id, pose, dt);
  }
}

if (import.meta.env.DEV) window.squad = SQUAD;
