import { END, FINISH, START, biomes, lerp, otherRoad, roadX, routeId, smooth } from "./land";

/**
 * How the camera sits at each stop: swing round the car, distance, height.
 * `side` slides the picture so the car clears the card: 1 for a card on the left.
 */
type View = { swing: number; back: number; up: number; ahead: number; lift: number; side: number };
const view = (swing: number, back: number, up: number, ahead: number, lift: number, side = 0): View =>
  ({ swing, back, up, ahead, lift, side });

/** Shots around each stop, by metres before (+) or after (-) it. */
const shots: Record<string, [number, View][]> = {
  raikot: [[-20, view(0, 15, 5.2, 16, 3.2)]],
  "fairy-meadows": [[130, view(0, 15, 6, 18, 3.4)], [0, view(0.8, 18, 4.6, 10, 7, -0.7)], [-130, view(0, 16, 7, 18, 4)]],
  // High enough to see both roads leave.
  fork: [[60, view(0, 18, 7, 20, 4)], [16, view(0, 24, 10.5, 46, 4.5)], [-60, view(0, 18, 7, 20, 4)]],
  "fork-out": [[0, view(0, 16, 6, 18, 4)]],
  "fork-two-out": [[0, view(0, 16, 6, 18, 4)]],
  hunza: [[0, view(-0.5, 18, 6.4, 10, 5.5, 1)], [-90, view(-0.1, 20, 8.5, 20, 1)], [-135, view(0.7, 25, 7.5, 4, 4)]],
  passu: [[70, view(0, 16, 5, 20, 9)], [0, view(0.2, 17, 3.6, 20, 10.5, -1)], [-130, view(0, 16, 6, 16, 3)]],
  khunjerab: [[0, view(-0.42, 18, 5.2, 10, 4.4, 1)], [-65, view(0, 17, 6, 18, 5)]],
  basho: [[165, view(-0.1, 20, 8.5, 20, 1)], [122, view(0.7, 25, 7.5, 4, 4)], [70, view(0, 16, 6, 18, 4)], [0, view(-0.5, 17, 5.2, 12, 7, 1)], [-130, view(0, 16, 7, 18, 4)]],
  kachura: [[0, view(0.62, 20, 8, 8, 2.5, -1)], [-130, view(0, 16, 6, 18, 4)]],
  chunda: [[0, view(-0.5, 18, 7, 12, 4.5, 1)], [-130, view(0, 16, 6, 18, 4)]],
  deosai: [[120, view(0, 16, 6, 18, 5)], [0, view(-0.42, 19, 6.5, 14, 5, 1)]],
  "deosai-out": [[-50, view(0, 16, 7, 18, 4)]],
  sarfaranga: [[0, view(0.55, 18, 5.2, 8, 5, -1)], [-130, view(0, 16, 6, 18, 4)]],
  shigar: [[0, view(-0.5, 18, 6, 10, 6, 1)], [-110, view(0, 17, 6.5, 18, 4)]],
  airport: [[0, view(-0.5, 19, 6.5, 14, 4, 1)], [-130, view(0, 16, 6, 18, 4)]],
  skardu: [[0, view(0.55, 17, 4.6, 8, 4.6, -1)], [-120, view(0, 16, 6, 18, 4)]],
  "fork-two": [[60, view(0, 18, 7, 20, 4)], [16, view(0, 24, 10.5, 46, 4.5)], [-60, view(0, 18, 7, 20, 4)]],
  kharmang: [[70, view(0, 16, 6, 18, 5)], [0, view(-0.55, 18, 5.4, 10, 7.5, 1)], [-70, view(0, 17, 6, 18, 5)]],
  khaplu: [[70, view(0, 16, 6, 18, 5)], [0, view(-0.5, 18, 6, 10, 6, 1)], [-70, view(0, 17, 6, 18, 5)]],
};

let views: (View & { z: number })[] = [];
/** Spots the camera looks across, in bands along the road so few need checking. */
let ground = new Map<number, { x: number; z: number }[]>();
const band = 16;
let ready = "";
const paths = new Map<string, { views: typeof views; ground: typeof ground }>();

/** Works out the camera's path, once for each route. */
function prepare() {
  if (ready === routeId) return;
  ready = routeId;
  const kept = paths.get(routeId);
  if (kept) {
    ({ views, ground } = kept);
    return;
  }
  views = [
    ...biomes.flatMap((biome) => shots[biome.id].map(([along, shot]) => ({ z: biome.z + along, ...shot }))),
    // The last shot: the car drives off and the camera climbs away from it.
    { z: END, ...view(0, 19, 7, 18, 8) },
    { z: END - 80, ...view(0.1, 30, 16, 34, 9) },
    { z: FINISH, ...view(0, 74, 46, 90, 28) },
  ];
  ground = new Map();
  for (let z = START + 14; z > FINISH; z -= 3) {
    const { swing, back } = viewAt(z);
    // Past a fork, look down both roads, so both leave the same trees standing.
    for (const road of otherRoad(z) === null ? [roadX] : [roadX, (at: number) => roadX(at) + (otherRoad(at) ?? otherRoad(z)!)]) {
      const heading = -Math.atan((road(z - 1.5) - road(z + 1.5)) / 3);
      for (const share of [0.7, 1]) {
        const angle = heading + swing * share;
        for (const along of [0.45, 0.8, 1.15]) {
          const spot = { x: road(z) + Math.sin(angle) * back * along, z: z + Math.cos(angle) * back * along };
          const row = Math.floor(spot.z / band);
          ground.set(row, [...(ground.get(row) ?? []), spot]);
        }
      }
    }
  }
  paths.set(routeId, { views, ground });
}

export function viewAt(z: number): View {
  prepare();
  let next = views.findIndex((item) => item.z <= z);
  if (next === -1) next = views.length - 1;
  const b = views[next];
  const a = views[Math.max(0, next - 1)];
  const t = a === b ? 0 : smooth(a.z, b.z, z);
  const mix = (key: keyof View) => lerp(a[key], b[key], t);
  return { swing: mix("swing"), back: mix("back"), up: mix("up"), ahead: mix("ahead"), lift: mix("lift"), side: mix("side") };
}

/** Whether something here would block the camera. Kept free of trees. */
export function inShot(x: number, z: number, radius: number) {
  prepare();
  for (let row = Math.floor((z - radius) / band); row <= Math.floor((z + radius) / band); row++) {
    for (const spot of ground.get(row) ?? []) {
      if (Math.hypot(spot.x - x, spot.z - z) < radius) return true;
    }
  }
  return false;
}
