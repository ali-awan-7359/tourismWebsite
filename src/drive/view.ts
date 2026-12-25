import { FINISH, START, headingAt, lerp, roadX, smooth } from "./land";

/** How the camera sits at each stop: swing round the car, distance, height. */
const views = [
  { z: -100, swing: 0, back: 15, up: 5.2, ahead: 16, lift: 3.2, side: 0 },
  { z: -240, swing: -0.55, back: 17, up: 4.4, ahead: 8, lift: 4.6, side: 1 },
  { z: -385, swing: 0, back: 15, up: 6, ahead: 18, lift: 3.4, side: 0 },
  { z: -530, swing: 0.5, back: 17, up: 5, ahead: 12, lift: 8, side: -1 },
  { z: -660, swing: 0, back: 16, up: 7, ahead: 18, lift: 4, side: 0 },
  { z: -800, swing: -0.5, back: 18, up: 6.4, ahead: 10, lift: 5.5, side: 1 },
  { z: -890, swing: -0.1, back: 20, up: 8.5, ahead: 20, lift: 1, side: 0 },
  { z: -935, swing: 0.7, back: 25, up: 7.5, ahead: 4, lift: 4, side: 0 },
  { z: -1000, swing: 0, back: 16, up: 5, ahead: 20, lift: 9, side: 0 },
  { z: -1070, swing: 0.2, back: 17, up: 3.6, ahead: 20, lift: 10.5, side: -1 },
  { z: -1200, swing: 0, back: 16, up: 6, ahead: 16, lift: 3, side: 0 },
  { z: -1360, swing: -0.42, back: 18, up: 5.2, ahead: 10, lift: 4.4, side: 1 },
  { z: -1425, swing: 0, back: 17, up: 6, ahead: 18, lift: 5, side: 0 },
  { z: -1500, swing: 0, back: 19, up: 7, ahead: 18, lift: 8, side: 0 },
  // The last shot: the car drives off and the camera climbs away from it.
  { z: -1580, swing: 0.1, back: 30, up: 16, ahead: 34, lift: 9, side: 0 },
  { z: -1720, swing: 0, back: 74, up: 46, ahead: 90, lift: 28, side: 0 },
];

export function viewAt(z: number) {
  let next = views.findIndex((view) => view.z <= z);
  if (next === -1) next = views.length - 1;
  const b = views[next];
  const a = views[Math.max(0, next - 1)];
  const t = a === b ? 0 : smooth(a.z, b.z, z);
  const mix = (key: keyof typeof b) => lerp(a[key], b[key], t);
  return { swing: mix("swing"), back: mix("back"), up: mix("up"), ahead: mix("ahead"), lift: mix("lift"), side: mix("side") };
}

/** Ground the camera flies over, and its line to the car. Kept free of trees. */
const sightline = (() => {
  const points: { x: number; z: number }[] = [];
  for (let z = START; z > FINISH; z -= 3) {
    const { swing, back } = viewAt(z);
    for (const share of [0.7, 1]) {
      const angle = headingAt(z) + swing * share;
      for (const along of [0.45, 0.8, 1.15]) {
        points.push({
          x: roadX(z) + Math.sin(angle) * back * along,
          z: z + Math.cos(angle) * back * along,
        });
      }
    }
  }
  return points;
})();

export const inShot = (x: number, z: number, radius: number) =>
  sightline.some(
    (point) =>
      Math.abs(point.z - z) < radius && Math.hypot(point.x - x, point.z - z) < radius,
  );
