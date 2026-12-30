import { CatmullRomCurve3, Vector3 } from 'three';

// One stop per page section, in page order. The camera flies from stop to stop.
export const STOPS = [
  [0, 0, 0], // home
  [13, 3, -30], // about
  [-10, 1, -60], // skills
  [9, 6, -90], // experience
  [-8, 3, -120], // project: Code Buddy
  [10, 0, -150], // project: Plannar
  [-10, 4, -180], // project: Planet simulation
  [8, 7, -210], // project: Scrabble Game
  [0, 2, -245], // contact (the goal)
].map((p) => new Vector3(...p));

export const LAST = STOPS.length - 1;

// Even stops sit on the right of the screen (text left), odd stops on the left.
export const sideOf = (i) => (i % 2 === 0 ? 1 : -1);

// Sampled by stop index: u = 2.5 is halfway between stops 2 and 3.
class StopCurve extends CatmullRomCurve3 {
  constructor(points) {
    super(points, false, 'catmullrom', 0.5);
  }
  // Keep tube UVs in step with u instead of with arc length.
  getPointAt(t, target) {
    return this.getPoint(t, target);
  }
  getTangentAt(t, target) {
    return this.getTangent(t, target);
  }
  at(u, target) {
    return this.getPoint(Math.min(Math.max(u / LAST, 0), 1), target);
  }
}

export const stopCurve = new StopCurve(STOPS);

// Which side of the object the ball rests on. At the career steps it keeps
// clear of the lowest label.
const ballSide = (i) => (i === 3 ? 1 : sideOf(i));

export const ballCurve = new StopCurve(
  STOPS.map((stop, i) =>
    i === LAST
      ? stop.clone().add(new Vector3(0.9, 0.1, -1.1)) // back of the net
      : stop.clone().add(new Vector3(ballSide(i) * 1.7, -1.9, 3)),
  ),
);

const ease = (x) => x * x * (3 - 2 * x);

// Turns the current scroll position into u. A section holds its stop for as
// long as it fills the screen; travel happens while two sections swap over.
export function readScroll(sections) {
  const height = window.innerHeight;
  let u = 0;
  for (let i = 0; i < sections.length - 1; i++) {
    const { bottom } = sections[i].getBoundingClientRect();
    const travelled = 1 - bottom / height;
    if (travelled <= 0) break;
    u = i + ease(Math.min(travelled, 1));
  }
  return u;
}

// Live position shared by everything in the scene.
export const journey = { u: 0 };
