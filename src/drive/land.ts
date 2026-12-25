/**
 * The shape of the world, with no drawing in it. The road runs towards -z and
 * everything is measured from it: `offset` is metres left (-) or right (+).
 */

export const clamp = (x: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export const START = 26;
export type Biome = {
  id: string;
  /** Where the car passes it. Filled in by the route. */
  z: number;
  /** World height of the road here. */
  height: number;
  ground: string[];
  rock: string[];
  /** Where the valley walls start, and how high they climb. */
  wallStart: number;
  wall: number;
  /** Height above the road where snow begins. */
  snow: number;
  /** Wind-blown sand, and fields stepped up the hillside. */
  dunes?: boolean;
  terraced?: boolean;
  /** Level ground beside the road, 1 being dead flat. */
  level?: number;
};

type Kind = Omit<Biome, "id" | "z">;

const kinds: Record<string, Kind> = {
  // The dry Indus gorge below Nanga Parbat, where the drive begins.
  raikot: {
    height: 0,
    ground: ["#cdb084", "#d8bd93", "#bfa176"],
    rock: ["#8c7a68", "#9d8a76", "#786857"],
    wallStart: 62, wall: 115, snow: 62,
  },
  "fairy-meadows": {
    height: 26,
    ground: ["#6fa23f", "#7fb14a", "#5f9138"],
    rock: ["#6f7268", "#84877b", "#5b5f55"],
    wallStart: 48, wall: 125, snow: 58,
  },
  fork: {
    height: 4,
    ground: ["#c9b08a", "#d5be99", "#b99f79"],
    rock: ["#86766a", "#998879", "#71635a"],
    wallStart: 58, wall: 120, snow: 66,
  },
  hunza: {
    height: 10,
    ground: ["#9dbb4e", "#b1c95e", "#8aab45"],
    rock: ["#8b7a68", "#a08d78", "#756657"],
    wallStart: 58, wall: 125, snow: 62, terraced: true,
  },
  passu: {
    height: 6,
    ground: ["#b39a78", "#c2aa87", "#a28a69"],
    rock: ["#a07650", "#b3875e", "#8a6545"],
    wallStart: 40, wall: 125, snow: 78,
  },
  khunjerab: {
    height: 72,
    ground: ["#e8eef7", "#f5f8fc", "#d6e0ee"],
    rock: ["#6c7180", "#7f8595", "#595e6d"],
    wallStart: 26, wall: 95, snow: -5,
  },
  basho: {
    height: 34,
    ground: ["#86b548", "#98c456", "#74a53f"],
    rock: ["#77736a", "#8b867b", "#625f57"],
    wallStart: 52, wall: 130, snow: 60,
  },
  kachura: {
    height: 10,
    ground: ["#a9b45c", "#bcc36b", "#97a350"],
    rock: ["#94806a", "#a8937b", "#7e6c59"],
    wallStart: 66, wall: 120, snow: 60,
  },
  // Terraces high above the valley floor.
  chunda: {
    height: 36,
    ground: ["#a3bd52", "#b5cb63", "#91ab47"],
    rock: ["#8d7d6c", "#a08f7c", "#776859"],
    wallStart: 54, wall: 120, snow: 56, terraced: true,
  },
  // A high open plain, with low hills a long way back.
  deosai: {
    height: 52,
    ground: ["#a5a958", "#b7b868", "#93994e"],
    rock: ["#857a69", "#978b78", "#71675a"],
    wallStart: 125, wall: 62, snow: 30, level: 0.55,
  },
  sarfaranga: {
    height: 10,
    ground: ["#e0c394", "#ead0a4", "#d3b382"],
    rock: ["#8c7b6c", "#9e8c7b", "#796a5d"],
    wallStart: 105, wall: 115, snow: 52, dunes: true,
  },
  shigar: {
    height: 14,
    ground: ["#93b14c", "#a5c15b", "#82a042"],
    rock: ["#8f7c69", "#a18d79", "#7a6a59"],
    wallStart: 62, wall: 125, snow: 62,
  },
  airport: {
    height: 10,
    ground: ["#d8c096", "#e2cca5", "#cbb286"],
    rock: ["#8f8174", "#a29384", "#7d7066"],
    wallStart: 118, wall: 105, snow: 46, level: 0.9,
  },
  skardu: {
    height: 10,
    ground: ["#dcb878", "#e6c78c", "#cfa765"],
    rock: ["#8f8174", "#a29384", "#7d7066"],
    wallStart: 75, wall: 105, snow: 42, dunes: true,
  },
  "fork-two": {
    height: 8,
    ground: ["#c4ab84", "#d0b892", "#b49a73"],
    rock: ["#84766c", "#97887b", "#70645b"],
    wallStart: 56, wall: 115, snow: 58,
  },
  kharmang: {
    height: 22,
    ground: ["#7da34a", "#8fb258", "#6c9340"],
    rock: ["#7b726b", "#8f857c", "#676059"],
    wallStart: 44, wall: 130, snow: 74,
  },
  khaplu: {
    height: 26,
    ground: ["#a3b84f", "#b7c85f", "#90a845"],
    rock: ["#93806c", "#a8947e", "#7d6c5a"],
    wallStart: 60, wall: 125, snow: 64, terraced: true,
  },
};

/** The forks: left (-1) or right (1) at each, as driven. */
type Fork = { z: number; side: -1 | 1 };
type Lake = { z: number; offset: number; radius: number };
/** A river beside the road: [z, metres across from the road, width]. */
type Stream = [number, number, number][];
type Route = { stops: [string, number][]; forks: Fork[]; river: number; lakes: Lake[]; stream: Stream };

const start: Route["stops"] = [["raikot", -60], ["fairy-meadows", -290], ["fork", -560], ["fork-out", -990]];
const toSkardu: Route["stops"] = [
  ...start, ["basho", -1190], ["kachura", -1460], ["chunda", -1730], ["airport", -2000], ["skardu", -2270],
  ["deosai", -2570], ["deosai-out", -2655], ["sarfaranga", -2870], ["shigar", -3140], ["fork-two", -3400], ["fork-two-out", -3830],
];
const kachura: Lake = { z: -1478, offset: -52, radius: 36 };
/** Sheosar, at the far edge of the Deosai plains. */
const sheosar: Lake = { z: -2650, offset: 46, radius: 32 };

// As on the real roads: the Indus at Raikot, the Hunza River to Passu, the Indus
// again at Skardu, then the Shyok to Khaplu or the Indus to Kharmang.
const indusGorge: Stream = [[-34, -62, 0], [-62, -46, 20], [-140, -48, 18], [-188, -52, 0]];
/** The Indus again, along the edge of the Sarfaranga dunes. */
const sarfarangaBank: Stream = [[-2745, 60, 0], [-2790, 62, 38], [-2870, 68, 46], [-2960, 62, 38], [-3010, 60, 0]];
const lastStretch: Stream = [[-3910, -52, 0], [-3950, -52, 30], [-4030, -56, 42], [-4180, -62, 44], [-4760, -62, 40]];
const skarduValley: Stream = [
  [-1865, -58, 0], [-1920, -60, 30], [-2000, -66, 46], [-2130, -88, 46], [-2270, -98, 46], [-2344, -108, 34], [-2440, -84, 0],
];

// Past each fork, an "out" stop holds the same land on both roads, so choosing one
// changes nothing in view. The two only start to differ behind a ridge. Deosai has one
// to keep its plain level as far as the lake.

/** Every road from Raikot Bridge to an end. They are the same up to each fork. */
const routes = {
  north: {
    stops: [...start, ["hunza", -1190], ["passu", -1460], ["khunjerab", -1750]],
    forks: [{ z: -560, side: -1 }],
    river: -1315,
    lakes: [],
    stream: [
      ...indusGorge, [-1100, -50, 0], [-1140, -50, 22], [-1315, -52, 26], [-1400, -50, 36], [-1470, -55, 44], [-1570, -52, 32], [-1625, -52, 0],
    ],
  },
  khaplu: {
    stops: [...toSkardu, ["khaplu", -4030]],
    forks: [{ z: -560, side: 1 }, { z: -3400, side: -1 }],
    river: -1115,
    lakes: [kachura, sheosar],
    stream: [...indusGorge, ...skarduValley, ...sarfarangaBank, ...lastStretch],
  },
  kharmang: {
    stops: [...toSkardu, ["kharmang", -4030]],
    forks: [{ z: -560, side: 1 }, { z: -3400, side: 1 }],
    river: -1115,
    lakes: [kachura, sheosar],
    stream: [...indusGorge, ...skarduValley, ...sarfarangaBank, ...lastStretch],
  },
} satisfies Record<string, Route>;

export type RouteId = keyof typeof routes;

export let routeId: RouteId = "north";
export let biomes: Biome[] = [];
export let forks: Fork[] = [];
export let lakes: Lake[] = [];
/** Where the last shot begins, and where the car is when it ends. */
export let END = 0;
export let FINISH = 0;
export let RIVER = 0;
let stream: Stream = [];
// Land is worked out row by row, so the last answer is usually the next one too.
let flowing = { z: NaN, offset: 0, width: 0 };
let opened = { z: NaN, shares: [1, 1] };

/** Everything in this file answers for one route at a time. */
export function setRoute(id: RouteId) {
  const route: Route = routes[id];
  routeId = id;
  biomes = route.stops.map(([name, z]) => ({ id: name, z, ...kinds[name.replace("-out", "")] }));
  forks = route.forks;
  lakes = route.lakes;
  RIVER = route.river;
  stream = route.stream;
  flowing.z = opened.z = NaN;
  END = biomes[biomes.length - 1].z - 140;
  FINISH = END - 220;
}
setRoute("north");

/** Where a stop is on this route, if it is on it. */
export const stopAt = (id: string) => biomes.find((biome) => biome.id === id)?.z;

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export function noise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  return lerp(
    lerp(hash(ix, iy), hash(ix + 1, iy), u),
    lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), u),
    v,
  );
}

const ridged = (x: number, y: number) => {
  let sum = 0;
  let strength = 0.6;
  for (let octave = 0; octave < 4; octave++) {
    const ridge = 1 - Math.abs(noise(x, y) * 2 - 1);
    sum += ridge * ridge * strength;
    strength *= 0.45;
    x = x * 2.1 + 13.7;
    y = y * 2.1 + 7.3;
  }
  return sum;
};

const armWidth = 62;
const swerve = (fork: Fork, z: number) => armWidth * smooth(fork.z - 12, fork.z - 190, z);

/** The middle of the valley, without the road's own bends. */
export const centre = (z: number) =>
  forks.reduce((x, fork) => x + fork.side * swerve(fork, z), 0);

/** Bends are stretched out past a fork, where the roads should run fairly straight. */
const bend = (z: number) => {
  const u = z + forks.reduce((sum, fork) => sum + 360 * smooth(fork.z - 12, fork.z - 572, z), 0);
  return smooth(0, -90, z) * (34 * Math.sin(u / 92) + 13 * Math.sin(u / 47 + 0.6));
};

export const roadX = (z: number) => bend(z) + centre(z);

const leaving = (z: number) => forks.find((fork) => z < fork.z - 12 && z > fork.z - 565);

/** Metres from our road to the one not taken, or null where there is only one. */
export function otherRoad(z: number) {
  const fork = leaving(z);
  return fork ? -2 * fork.side * swerve(fork, z) : null;
}

/** What the ground is laid out along: midway between two roads, then our own. */
export const gridX = (z: number) =>
  roadX(z) - forks.reduce((x, fork) => x + fork.side * swerve(fork, z) * (1 - smooth(fork.z - 510, fork.z - 620, z)), 0);

/** Which way the road points, as a turn about the vertical. */
export const headingAt = (z: number) =>
  -Math.atan((roadX(z - 1.5) - roadX(z + 1.5)) / 3);

export function roadY(z: number) {
  if (z >= biomes[0].z) return biomes[0].height;
  const next = biomes.findIndex((biome) => biome.z <= z);
  if (next === -1) {
    // Past the pass the road tips gently over the far side.
    const last = biomes[biomes.length - 1];
    return last.height + smooth(last.z, END - 60, z) * 5;
  }
  const a = biomes[next - 1];
  const b = biomes[next];
  return lerp(a.height, b.height, smooth(a.z, b.z, z));
}

/** From the middle of the road to its edge. */
export const roadHalf = 5;

/** Which two stops this point lies between, and how far along. */
export function biomeAt(z: number): [Biome, Biome, number] {
  for (let i = 0; i < biomes.length - 1; i++) {
    const middle = (biomes[i].z + biomes[i + 1].z) / 2;
    if (z > middle - 35) {
      return [biomes[i], biomes[i + 1], smooth(middle + 35, middle - 35, z)];
    }
  }
  const last = biomes[biomes.length - 1];
  return [last, last, 0];
}

const riverBend = (offset: number) => 9 * Math.sin(offset * 0.028);

/** 1 in the river bed, 0 on dry land. */
export const riverAt = (offset: number, z: number) =>
  smooth(27, 12, Math.abs(z - RIVER - riverBend(offset)));

/** The river beside the road here: metres across to its middle, and its width. */
export function streamAt(z: number) {
  if (z !== flowing.z) flowing = { z, ...measureStream(z) };
  return flowing;
}

function measureStream(z: number) {
  const next = stream.findIndex((point) => point[0] <= z);
  if (next < 1) return { offset: 0, width: 0 };
  const a = stream[next - 1];
  const b = stream[next];
  const t = smooth(a[0], b[0], z);
  return { offset: lerp(a[1], b[1], t) + 4 * Math.sin(z / 31), width: lerp(a[2], b[2], t) };
}

/** 1 in the bed of the river beside the road, 0 on dry land. */
export function bedAt(offset: number, z: number) {
  const { offset: middle, width } = streamAt(z);
  if (width < 1) return 0;
  return smooth(width / 2 + 7, width / 2 - 1, Math.abs(offset - middle)) * smooth(1, 12, width);
}

/**
 * Where the valley side drops away so the mountains behind it can be seen:
 * side, metres before and after the stop, and how much of the slope is left.
 */
const openings: Record<string, [side: -1 | 1, before: number, after: number, left: number][]> = {
  "fairy-meadows": [[-1, 40, 260, 0.1], [1, -90, 200, 0.5]],
  fork: [[-1, 40, 250, 0.35], [1, 40, 250, 0.35]],
  hunza: [[1, 50, 150, 0.25], [-1, 110, 90, 0.45]],
  passu: [[-1, 90, 200, 0.1]],
  khunjerab: [[1, 60, 110, 0.35], [-1, 60, 300, 0.35]],
  basho: [[1, 50, 130, 0.25]],
  kachura: [[-1, 60, 130, 0.25]],
  chunda: [[1, 60, 150, 0.2]],
  deosai: [[1, 90, 260, 0.3], [-1, 80, 200, 0.5]],
  sarfaranga: [[-1, 80, 190, 0.25], [1, 80, 160, 0.4]],
  shigar: [[1, 50, 180, 0.3]],
  airport: [[1, 70, 135, 0.2], [-1, 70, 135, 0.4]],
  skardu: [[-1, 60, 150, 0.2], [1, 80, 120, 0.5]],
  "fork-two": [[1, 40, 250, 0.4], [-1, 40, 250, 0.4]],
  khaplu: [[-1, 60, 420, 0.25], [1, 40, 120, 0.5]],
  kharmang: [[-1, 60, 420, 0.4]],
};


function slopeLeft(side: number, near: number, z: number) {
  if (z !== opened.z) opened = { z, shares: [openAt(-1, z), openAt(1, z)] };
  return lerp(1, opened.shares[side < 0 ? 0 : 1], smooth(0, 30, near));
}

function openAt(facing: number, z: number) {
  let left = 1;
  for (const biome of biomes) {
    for (const [side, before, after, share] of openings[biome.id] ?? []) {
      if (side !== facing) continue;
      const along = smooth(biome.z + before + 45, biome.z + before, z) * smooth(biome.z - after - 45, biome.z - after, z);
      left = Math.min(left, lerp(1, share, along));
    }
  }
  return left;
}

export function landHeight(offset: number, z: number) {
  const x = roadX(z) + offset;
  const base = roadY(z);
  // Both roads get flat ground at a fork, until a spur closes off the other one.
  let near = Math.abs(offset);
  const other = otherRoad(z);
  if (other !== null) {
    near = Math.min(near, Math.abs(offset - other) + 260 * smooth(leaving(z)!.z - 500, leaving(z)!.z - 562, z));
  }
  // The ground here isn't laid out along the road, so keep it level a little wider.
  const loose = Math.max(0, ...forks.map((fork) => smooth(fork.z - 12, fork.z - 60, z) * smooth(fork.z - 650, fork.z - 610, z)));
  const away = Math.max(0, near - roadHalf - 1.5 - 6 * loose);
  const [a, b, t] = biomeAt(z);
  const weight = (key: "dunes" | "terraced" | "level") =>
    Number(a[key] ?? 0) * (1 - t) + Number(b[key] ?? 0) * t;

  let height = (noise(x * 0.06, z * 0.06) - 0.4) * Math.min(3.5, away * 0.16);

  // Long wind-blown dunes, steep on one side.
  const dunes = weight("dunes");
  if (dunes) {
    const wave = (x * 0.6 + z) / 34 + noise(x * 0.02, z * 0.02) * 2.4;
    const phase = wave - Math.floor(wave);
    const crest = phase < 0.72 ? phase / 0.72 : (1 - phase) / 0.28;
    height += dunes * crest * crest * 7 * smooth(3, 24, away);
  }

  // Fields stepped up the hillside.
  const terraces = weight("terraced");
  if (terraces) {
    const rise = clamp((away - 9) / 48) * 15;
    height += terraces * (Math.floor(rise / 2.2) * 2.2);
  }

  height *= 1 - weight("level");

  const start = lerp(a.wallStart, b.wallStart, t);
  const wall = lerp(a.wall, b.wall, t);
  // The mouth of the valley is lower, so the first view opens on sky and peaks.
  const climb = smooth(start, 215, near);
  height += climb * wall * slopeLeft(offset - (other ?? 0) / 2, near, z) * (0.25 + ridged(x * 0.0125, z * 0.0125) * 1.15);

  // The ridge that closes off a junction, cut through by each road, and the
  // long hill that keeps the two apart behind it.
  for (const fork of forks) {
    const ridge = smooth(fork.z - 262, fork.z - 320, z) * smooth(fork.z - 400, fork.z - 335, z);
    if (ridge) height += ridge * clamp((near - 11) / 50) ** 0.8 * (60 + 95 * ridged(x * 0.02, z * 0.02));
    const hill = smooth(fork.z - 330, fork.z - 360, z) * smooth(fork.z - 555, fork.z - 500, z);
    if (hill && Math.abs(offset - (other ?? 0) / 2) < armWidth) height += hill * smooth(16, 58, near) * (42 + 20 * noise(x * 0.05, z * 0.05));
  }

  for (const lake of lakes) {
    const bank = Math.hypot(x - roadX(lake.z) - lake.offset, z - lake.z);
    height = lerp(-2.4, height, smooth(lake.radius * 0.86, lake.radius * 1.25, bank));
  }

  // Rivers here run in many threads between bars of grey gravel.
  const bed = bedAt(offset, z);
  if (bed) height = lerp(height, noise(x * 0.09, z * 0.035) * 4.4 - 5.6, bed);

  const river = riverAt(offset, z);
  return base - 0.18 + lerp(height, height * 0.18 - 11, river);
}

/** Height at any world position, for the camera. */
export const heightAt = (x: number, z: number) => landHeight(x - roadX(z), z);

/** Seeded, so the world is the same on every visit. */
export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
