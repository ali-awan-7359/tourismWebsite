/** Decides what grows, grazes and lies beside the road, and where. */

type Box = { left: number; right: number; top: number; bottom: number };
type Point = { x: number; y: number };

export type Terrain = {
  ground: string;
  /** Symbol id, share of attempts, radius at full size, and most per stop. */
  things: { id: string; weight: number; radius: number; max?: number }[];
};

export const terrains: Record<string, Terrain> = {
  skardu: {
    ground: "#f0ece1",
    things: [
      { id: "dune", weight: 5, radius: 62 },
      { id: "bare-tree", weight: 3, radius: 26, max: 16 },
      { id: "boulder", weight: 1, radius: 18, max: 12 },
    ],
  },
  "fairy-meadows": {
    ground: "#a8c873",
    things: [
      { id: "pine", weight: 14, radius: 30 },
      { id: "boulder", weight: 1, radius: 18, max: 12 },
      { id: "tent", weight: 1, radius: 24, max: 3 },
    ],
  },
  hunza: {
    ground: "#d6e09c",
    things: [
      { id: "blossom", weight: 6, radius: 34 },
      { id: "blossom-white", weight: 4, radius: 34 },
      { id: "goat", weight: 5, radius: 14, max: 14 },
    ],
  },
  passu: {
    ground: "#dcc09a",
    things: [
      { id: "boulder", weight: 6, radius: 18, max: 12 },
      { id: "outcrop", weight: 4, radius: 46 },
      { id: "scrub", weight: 4, radius: 12, max: 16 },
    ],
  },
  basho: {
    ground: "#b4d07e",
    things: [
      { id: "pine", weight: 12, radius: 30 },
      { id: "goat", weight: 3, radius: 14, max: 10 },
      { id: "boulder", weight: 1, radius: 18, max: 12 },
    ],
  },
  kachura: {
    ground: "#dcdc9f",
    things: [
      { id: "blossom-white", weight: 3, radius: 34 },
      { id: "pine", weight: 5, radius: 30 },
    ],
  },
  chunda: {
    ground: "#d3dc97",
    things: [
      { id: "blossom", weight: 6, radius: 34 },
      { id: "blossom-white", weight: 4, radius: 34 },
      { id: "goat", weight: 2, radius: 14, max: 8 },
    ],
  },
  deosai: {
    ground: "#c9c987",
    things: [
      { id: "boulder", weight: 4, radius: 18, max: 14 },
      { id: "scrub", weight: 7, radius: 12, max: 26 },
      { id: "tent", weight: 1, radius: 24, max: 2 },
    ],
  },
  sarfaranga: {
    ground: "#ecd9b4",
    things: [
      { id: "dune", weight: 7, radius: 62 },
      { id: "tent", weight: 1, radius: 24, max: 3 },
      { id: "boulder", weight: 1, radius: 18, max: 8 },
    ],
  },
  shigar: {
    ground: "#c3d28a",
    things: [
      { id: "blossom-white", weight: 4, radius: 34 },
      { id: "pine", weight: 3, radius: 30 },
      { id: "goat", weight: 2, radius: 14, max: 8 },
    ],
  },
  airport: {
    ground: "#e9d9b8",
    things: [
      { id: "scrub", weight: 5, radius: 12, max: 20 },
      { id: "boulder", weight: 3, radius: 18, max: 12 },
    ],
  },
  khaplu: {
    ground: "#13233c",
    things: [
      { id: "pine", weight: 6, radius: 30 },
      { id: "boulder", weight: 2, radius: 18, max: 12 },
    ],
  },
  kharmang: {
    ground: "#13233c",
    things: [
      { id: "pine", weight: 6, radius: 30 },
      { id: "boulder", weight: 4, radius: 18, max: 20 },
    ],
  },
  khunjerab: {
    ground: "#101c38",
    things: [
      { id: "snow-patch", weight: 6, radius: 56 },
      { id: "yak", weight: 3, radius: 20, max: 7 },
    ],
  },
};

/** Small seeded generator, so a resize never reshuffles the landscape. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function scatter({
  zones,
  width,
  keepClear,
  lines,
  blocked,
}: {
  zones: { id: string; top: number; bottom: number }[];
  width: number;
  /** Photos and text. Nothing is ever drawn under them. */
  keepClear: Box[];
  /** The road and the river, as points with a half-width. */
  lines: { points: Point[]; half: number }[];
  blocked: (x: number, y: number) => boolean;
}) {
  const size = width >= 768 ? 1 : 0.6;
  const placed: (Point & { radius: number })[] = [];
  let markup = "";

  zones.forEach((zone, index) => {
    const { things } = terrains[zone.id];
    const total = things.reduce((sum, thing) => sum + thing.weight, 0);
    const random = seeded(index * 977 + 11);
    const tries = Math.min(
      900,
      Math.round((width * (zone.bottom - zone.top)) / (3600 * size)),
    );

    // Largest first, so trees and dunes get their space before the small things.
    const queue = [...things]
      .sort((a, b) => b.radius - a.radius)
      .flatMap((thing) =>
        Array<typeof thing>(Math.ceil((tries * thing.weight) / total)).fill(
          thing,
        ),
      );
    const used: Record<string, number> = {};

    for (const thing of queue) {
      if (used[thing.id] >= (thing.max ?? Infinity)) continue;
      const x = random() * width;
      const y = zone.top + random() * (zone.bottom - zone.top);
      const scale = size * (0.7 + random() * 0.55);
      const turn = Math.round(random() * 360);
      const radius = thing.radius * scale;

      const clash =
        keepClear.some(
          (box) =>
            x > box.left - radius - 14 &&
            x < box.right + radius + 14 &&
            y > box.top - radius - 14 &&
            y < box.bottom + radius + 14,
        ) ||
        lines.some(({ points, half }) =>
          points.some(
            (point) =>
              Math.hypot(point.x - x, point.y - y) < half + radius + 8,
          ),
        ) ||
        placed.some(
          (other) =>
            Math.hypot(other.x - x, other.y - y) <
            (other.radius + radius) * 0.95,
        ) ||
        blocked(x, y) ||
        blocked(x - radius, y - radius) ||
        blocked(x + radius, y - radius);
      if (clash) continue;

      placed.push({ x, y, radius });
      used[thing.id] = (used[thing.id] ?? 0) + 1;
      // Light always falls from the top left, so only small animals are turned.
      const rotates = thing.id === "goat" || thing.id === "yak";
      markup += `<use href="#${thing.id}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${scale.toFixed(2)})${rotates ? ` rotate(${turn})` : ""}"/>`;
    }
  });

  return markup;
}
