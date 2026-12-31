// What he gets up to when someone stays on a page for a while. Every one starts
// and ends where he waits, and the page stays readable the whole time.
import { act, BALL, kick, runner, shoot, siuuu } from './gait';
import { HABITS } from './habits';
import { pickFrom } from './plays';
import { passing, spot, touch } from './skills';
import { arguing, breathe, CELEBRATE, celebrating, FINALE, GOAL, IN_NET, inNet, juggling, mixBall, NET, park, PARKED, REST, STOPS, WIDE_BALL } from './moves';
import { bump, clamp, POSES, reach, smooth, track } from './pose';

// Eases out of the waiting pose and back into it.
function home(t, end, player, ball) {
  const w = Math.max(1 - smooth(t, 0, 0.4), smooth(t, end - 0.6, end));
  const b = mixBall(ball, PARKED, w);
  return { player: w > 0 ? park(player, b, w) : player, ball: b };
}
const BACK = [-1.2, 1.4, 6, -0.1, 0.92, -0.6, 36];
const stepBack = (end) => track([0, REST], [1.4, BACK], [end - 1.6, BACK], [end, REST]);

const keepUps = {
  duration: 8, touches: [0.5],
  sample(t) {
    const up = bump(t, 0.35, 0.85, 6.6, 7.2);
    const show = juggling(t);
    const ball = mixBall(PARKED, show.ball, up);
    return { ...home(t, 8, act(breathe(t), show.player, up), ball), camera: REST };
  },
};

// Sole of each boot on the ball in turn, then side to side between the feet.
const toeTaps = {
  duration: 7.5, touches: [],
  sample(t) {
    const spotOn = [0, BALL, 0.36];
    const taps = bump(t, 0.4, 0.8, 3.5, 3.8);
    const beat = Math.sin(t * 11);
    const rolls = bump(t, 3.6, 4, 6.4, 6.8);
    const side = Math.sin(t * 6.5);
    const ball = mixBall(mixBall(PARKED, spotOn, Math.max(taps, rolls)), [0.21 * side, BALL, 0.34], rolls);
    let player = act(breathe(t), { ...POSES.idle, hip: 0.89, lean: 0.16, headPitch: -0.45, armL: [0.1, 0.5, 0.7], armR: [0.1, 0.5, 0.7] }, Math.max(taps, rolls));
    player = { ...player, y: 0.03 * Math.abs(Math.cos(t * 11)) * taps, roll: player.roll + 0.08 * side * rolls, hipX: 0.05 * beat * taps - 0.07 * side * rolls, pelvis: [0, 0.1 * side * rolls, 0.05 * beat * taps] };
    const sole = [0, BALL * 2 + 0.07, 0.26];
    player = reach(player, 'footR', sole, taps * smooth(beat, -0.1, 0.8));
    player = reach(player, 'footL', sole, taps * smooth(-beat, -0.1, 0.8));
    player = reach(player, 'footR', [ball[0] + 0.17, 0.1, 0.3], rolls * smooth(side, 0, 0.7));
    player = reach(player, 'footL', [ball[0] - 0.17, 0.1, 0.3], rolls * smooth(-side, 0, 0.7));
    return { ...home(t, 7.5, player, ball), camera: REST };
  },
};

const stepOvers = {
  duration: 6, touches: [4.35],
  sample(t) {
    const ball = mixBall(PARKED, [0, BALL, 0.5], bump(t, 0.3, 0.8, 4.9, 5.5));
    const on = bump(t, 0.5, 0.9, 4.3, 4.8);
    let player = act(breathe(t), { ...POSES.idle, hip: 0.8, lean: 0.2, headPitch: -0.3, armL: [0.2, 0.75, 0.6], armR: [0.2, 0.75, 0.6] }, on);
    [1, 1.75, 2.5, 3.25].forEach((from, i) => {
      const side = i % 2 ? -1 : 1;
      const s = smooth(t, from, from + 0.55);
      const w = bump(t, from - 0.12, from, from + 0.55, from + 0.7);
      player = reach(player, side > 0 ? 'footR' : 'footL', [side * (-0.12 + 0.54 * s), 0.12 + 0.26 * Math.sin(Math.PI * s), 0.36 + 0.5 * Math.sin(Math.PI * s)], w);
      player = { ...player, hip: player.hip + 0.03 * w, hipX: player.hipX - 0.1 * side * bump(t, from - 0.2, from + 0.05, from + 0.3, from + 0.6) + 0.07 * side * bump(t, from + 0.35, from + 0.6, from + 0.65, from + 0.85), roll: player.roll - 0.24 * side * bump(t, from + 0.1, from + 0.5, from + 0.6, from + 0.85), twist: player.twist - 0.32 * side * w };
    });
    return { ...home(t, 6, player, ball), camera: REST };
  },
};

// Sells the shot, stops, then really sends one at the screen.
const atTheScreen = (() => {
  const strike = 3.7;
  const lens = [0.75, 1.2, 4.05];
  return {
    duration: 7.4, touches: [strike, 4.2, 5.35], cues: [[4.2, 'kick', 1]],
    sample(t) {
      const ready = [0.2, BALL, 0.55];
      const holder = () => mixBall(PARKED, ready, smooth(t, 0.3, 0.8));
      const ball = passing(t, holder, [strike, 4.2, spot(...lens), 0.15], [4.2, 5.3, spot(0.17, BALL, 0.5), 0.5]);
      let player = breathe(t);
      // Everything but the last tenth of a second of the kick.
      player = act(player, kick(track([1.2, -0.44], [1.62, -0.1], [1.8, -0.06], [2.5, -0.3])(t)), bump(t, 1.2, 1.4, 1.95, 2.5));
      player = shoot(player, t, strike);
      player = touch(player, 'footR', ball, bump(t, 5.05, 5.3, 5.4, 5.8));
      player = { ...player, headYaw: 0, headPitch: 0.05 };
      const knock = Math.exp(-Math.max(t - 4.2, 0) * 7) * (t > 4.2 ? 1 : 0) * Math.sin(t * 60) * 0.05;
      return { ...home(t, 7.4, player, ball), camera: REST.map((v, i) => (i < 5 ? v + knock * (i % 2 ? 1 : -1) : v)) };
    },
  };
})();

// A few passes with a teammate, who then wanders off.
const passAround = (() => {
  const to = 2.65; // which way the teammate is
  const end = 11;
  const P = runner({ stand: POSES.idle, face: [[0.9, 1.6, to, 8.6, 9.5]] }, [0, 0, 0], [end, 0, 0]);
  const M = runner({ face: [[1.6, 2, to - Math.PI, 8.3, 8.8]] }, [0, -6.5, -6], [2, -1.75, -3.3], [8.4, -1.75, -3.3], [10.8, -8, -7]);
  const mine = P.feet;
  const legs = [[2.6, 3.4, M.feet], [3.95, 4.75, mine], [5.2, 6, M.feet, 0.9], [6.7, 7.5, mine]];
  return {
    duration: end, touches: [2.6, 3.95, 5.2, 6.7],
    sample(t) {
      const early = () => mixBall(PARKED, mine(t), smooth(t, 0.9, 1.7));
      const holder = t < 2.6 ? early : mine;
      const ball = passing(t, holder, ...legs);
      const tap = (at) => bump(t, at - 0.16, at, at + 0.05, at + 0.28);
      let player = P(t);
      player = touch(player, 'footR', mine(2.6), Math.max(tap(2.6), tap(5.2)));
      player = touch(player, 'footR', ball, Math.max(tap(4.78), tap(7.5)));
      let mate = M(t);
      mate = touch(mate, 'footR', M.feet(4), Math.max(tap(3.95), tap(6.7)));
      mate = act(mate, { ...POSES.calling, armL: POSES.idle.armL, armR: [0.3, 2.5, 0.3] }, bump(t, 7.7, 8, 8.2, 8.6));
      return { ...home(t, end, player, ball), mate, camera: stepBack(end)(t) };
    },
  };
})();

// Goes for goal from wherever he is standing.
const longShot = (page) => {
  const net = GOAL.f - STOPS[page];
  const strike = 2.6;
  const goal = strike + 0.75 + net / 55;
  const back = goal + 1.7;
  const end = back + 3.3;
  const shot = { strike, goal, target: [2.4, 1.7, net + 1.7] };
  const P = runner({ stand: POSES.idle, face: [[0, 0.1, 0]] }, [0, 0, 0], [0.8, 0, 0], [1.6, -0.6, -1.3], [1.95, -0.6, -1.3], [strike, -0.12, 0.05], [strike + 0.7, 0, 0.35], [back, 0, 0.35], [back + 0.8, 0, 0], [end, 0, 0]);
  const camera = track([0, REST], [1.5, [2.8, 1.5, -0.6, 0, 1, 1.5, 44]], [strike - 0.1, [1.5, 1.35, -4.6, 0.2, 1.1, 8, 38]], [goal - 0.2, [1.1, 1.6, -3.4, 1, 1.5, net, 28]], [goal + 0.7, [1.1, 1.6, -3.4, 1, 1.6, net, 27]], [back + 0.5, [3.2, 1.4, 1, 0, 1, 0.6, 42]], [end - 0.6, REST]);
  return {
    duration: end, shot, touches: [strike, end - 1],
    sample(t) {
      const ball = t < goal + 1.7
        ? passing(t, spot(...PARKED), [strike, goal, inNet(shot.target, goal), 2 + net / 22, -1.2])
        : passing(t, spot(-7, BALL, -5), [back, end - 1, spot(...PARKED)]); // somebody rolls him another
      const player = act(shoot(P(t), t, strike), POSES.joy, bump(t, goal + 0.05, goal + 0.3, goal + 1, goal + 1.5));
      return { ...home(t, end, player, ball), camera: camera(t) };
    },
  };
};

// Gets bored, runs up and scores, and jogs back.
const goScore = (page) => {
  const net = GOAL.f - STOPS[page];
  const far = net - 11;
  const strike = 1.6 + far / 6;
  const goal = strike + 0.6;
  const turn = goal + 1.6;
  const back = turn + 0.6 + far / 4.6;
  const end = back + 1.2;
  const shot = { strike, goal, target: [-2.5, 0.8, net + 1.65] };
  const P = runner({ face: [[back - 0.5, back + 0.5, 0]] }, [0, 0, 0], [0.5, 0, 0.15], [1, 0.05, 1.3], [strike * 0.6, 0.5, far * 0.54], [strike, 0, far], [goal, 0, far + 1.4], [turn - 0.4, 0.2, far + 1.7], [turn + 0.6, 0.6, far], [back - 0.4, 0.2, 0.7], [back, 0, 0], [end, 0, 0]);
  return {
    duration: end, shot, touches: [0.5, 1.1, strike * 0.6, strike, end - 0.8], loud: [[strike - 1, strike, 0.35]],
    sample(t) {
      const ball = t < turn
        ? passing(t, P.feet, [strike, goal, inNet(shot.target, goal), 0.1, 0.4])
        : passing(t, spot(-7, BALL, -5), [back - 1.2, end - 0.8, spot(...PARKED)]);
      const { x, f } = P(t);
      const player = act(shoot(P(t), t, strike), { ...POSES.joy, armL: [0, 1.65, 0.05], armR: [0, 1.65, 0.05] }, bump(t, goal + 0.05, goal + 0.35, turn, turn + 0.5));
      const chase = bump(t, 0.4, 1.7, turn - 0.2, back - 0.3);
      const behind = [x + 1.6, 1.5, Math.max(f - 4.4, -3.4), -0.4, 1, f + 6, 42];
      return { ...home(t, end, player, ball), camera: mixBall(REST, behind, chase) };
    },
  };
};

/* ---------- On the last page, in front of goal ---------- */

const again = {
  duration: 4.4, touches: [], cues: [[1.6, 'siu', 0.8]],
  sample(t) {
    const spin = smooth(t, 1.02, 1.63);
    const stand = { ...POSES.idle, f: CELEBRATE, yaw: Math.PI + 2 * Math.PI * spin };
    const base = act(stand, POSES.siu, 1 - smooth(t, 0.1, 0.6));
    const player = siuuu(act(base, { ...POSES.idle, hip: 0.72, lean: 0.25, armL: [-0.6, 0.3, 0.3], armR: [-0.6, 0.3, 0.3] }, bump(t, 0.5, 0.85, 0.9, 1.1)), t, 1);
    return { player, ball: IN_NET, camera: FINALE };
  },
};

// The ball comes back out, and he puts it in the net again.
const oneMore = (after) => {
  const strike = 3.5;
  const end = 7;
  const from = { goal: 0, team: 0.36, argue: 0.52 }[after];
  const shot = { strike, goal: 4.1, target: [-2.4, 1.6, NET + 1.65] };
  const P = runner({ from: after === 'argue' ? 1.95 : Math.PI, face: [[1, 1.8, 0, 5, 5.7], [5, 5.7, Math.PI]] }, [0, from, CELEBRATE], [1, from, CELEBRATE], [1.8, 0, CELEBRATE], [2.7, 0, CELEBRATE], [strike, 0, CELEBRATE + 0.6], [4.6, 0, CELEBRATE + 0.9], [5.6, 0, CELEBRATE], [end, 0, CELEBRATE]);
  const M = runner({ from: after === 'argue' ? -1.95 : Math.PI }, [0, -from, CELEBRATE], [0.6, -from, CELEBRATE], [3.2, -8, CELEBRATE - 5]);
  return {
    duration: end, shot, touches: [strike], after: 'goal', cues: [[5.9, 'siu', 0.7]],
    sample(t) {
      const start = after === 'argue' ? WIDE_BALL : IN_NET;
      const ball = passing(t, spot(...start), [0.7, 2.6, spot(0.22, BALL, CELEBRATE + 1.12)], [strike, shot.goal, inNet(shot.target, shot.goal), 0.2, -0.3]);
      const old = { goal: POSES.siu, team: POSES.joy, argue: arguing(t).player }[after];
      let player = act(P(t), old, 1 - smooth(t, 0.2, 0.9));
      player = act(shoot(player, t, strike), POSES.siu, smooth(t, 5.7, 6.1));
      return { player, mate: after === 'goal' || t > 3.2 ? undefined : M(t), ball, camera: track([0, FINALE], [2.4, [-1.6, 1.6, CELEBRATE - 5.6, 0, 1.2, CELEBRATE + 1.5, 42]], [4.8, [-1.6, 1.6, CELEBRATE - 5.6, 0, 1.2, CELEBRATE + 1.5, 42]], [6.6, FINALE])(t) };
    },
  };
};

/* ---------- Waiting around ---------- */

const waiting = ({ end, sample }) => ({
  duration: end, touches: [],
  sample(t) {
    const { player, mate } = sample(t);
    return { ...home(t, end, player, PARKED), mate, camera: REST };
  },
});
// The same habits after a goal, where he stands the other way round.
const waitingAtGoal = ({ end, sample }) => ({
  duration: end + 1, touches: [],
  sample(t) {
    const { player } = sample(clamp(t - 0.5, 0, end));
    const turned = { ...player, x: -player.x, f: CELEBRATE - player.f, yaw: player.yaw + Math.PI };
    return { player: act(turned, celebrating(t).player, 1 - bump(t, 0, 0.6, end + 0.3, end + 0.95)), ball: IN_NET, camera: FINALE };
  },
});
const HABIT = Object.fromEntries(Object.entries(HABITS).map(([name, habit]) => [name, waiting(habit)]));

/* ---------- Who decides ---------- */

const TRICKS = [keepUps, toeTaps, stepOvers, atTheScreen, passAround];
const BY_PAGE = [0, 1, 2, 3, 4].map((page) => [
  ...Object.values(HABIT),
  ...TRICKS.filter((trick) => page !== 2 || trick !== keepUps), // already doing keep-ups there
  longShot(page),
  ...(page > 2 ? [goScore(page)] : []),
]);
const AT_GOAL = { goal: [again, oneMore('goal'), ...['tieShoe', 'thighStretch', 'socks', 'breather'].map((name) => waitingAtGoal(HABITS[name]))], team: [oneMore('team')], argue: [oneMore('argue')] };
export const IDLES = { ...HABIT, tieAtGoal: AT_GOAL.goal[2], keepUps, toeTaps, stepOvers, atTheScreen, passAround, longShot: BY_PAGE[1].at(-1), goScore: BY_PAGE[4].at(-1), again, oneMore: AT_GOAL.goal[1], makeUp: AT_GOAL.argue[0] };

export const chooseIdle = (page, after) => pickFrom(page === 5 ? AT_GOAL[after] : BY_PAGE[page]);
