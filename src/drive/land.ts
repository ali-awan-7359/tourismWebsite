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
export const END = -1500;
/** Where the car is when the last shot ends, on the road down the far side. */
export const FINISH = -1720;
export const RIVER = -925;

export type Biome = {
  id: string;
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
};

export const biomes: Biome[] = [
  {
    id: "skardu",
    z: -240,
    height: 0,
    ground: ["#dcb878", "#e6c78c", "#cfa765"],
    rock: ["#8f8174", "#a29384", "#7d7066"],
    wallStart: 75,
    wall: 105,
    snow: 42,
  },
  {
    id: "fairy-meadows",
    z: -530,
    height: 30,
    ground: ["#6fa23f", "#7fb14a", "#5f9138"],
    rock: ["#6f7268", "#84877b", "#5b5f55"],
    wallStart: 48,
    wall: 125,
    snow: 58,
  },
  {
    id: "hunza",
    z: -800,
    height: 10,
    ground: ["#9dbb4e", "#b1c95e", "#8aab45"],
    rock: ["#8b7a68", "#a08d78", "#756657"],
    wallStart: 58,
    wall: 125,
    snow: 62,
  },
  {
    id: "passu",
    z: -1070,
    height: 6,
    ground: ["#b39a78", "#c2aa87", "#a28a69"],
    rock: ["#a07650", "#b3875e", "#8a6545"],
    wallStart: 40,
    wall: 125,
    snow: 78,
  },
  {
    id: "khunjerab",
    z: -1360,
    height: 72,
    ground: ["#e8eef7", "#f5f8fc", "#d6e0ee"],
    rock: ["#6c7180", "#7f8595", "#595e6d"],
    wallStart: 26,
    wall: 95,
    snow: -5,
  },
];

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

export const roadX = (z: number) => {
  const settle = smooth(0, -90, z);
  return settle * (34 * Math.sin(z / 92) + 13 * Math.sin(z / 47 + 0.6));
};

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

/** The road opens out into a wide apron where the page above meets it. */
export const roadHalf = (z: number) => lerp(5, 32, smooth(-42, 4, z));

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

export function landHeight(offset: number, z: number) {
  const x = roadX(z) + offset;
  const base = roadY(z);
  const away = Math.max(0, Math.abs(offset) - roadHalf(z) - 1.5);
  const [a, b, t] = biomeAt(z);
  const weight = (id: string) =>
    (a.id === id ? 1 - t : 0) + (b.id === id ? t : 0);

  let height = (noise(x * 0.06, z * 0.06) - 0.4) * Math.min(3.5, away * 0.16);

  // Skardu: long wind-blown dunes, steep on one side.
  const dunes = weight("skardu");
  if (dunes) {
    const wave = (x * 0.6 + z) / 34 + noise(x * 0.02, z * 0.02) * 2.4;
    const phase = wave - Math.floor(wave);
    const crest = phase < 0.72 ? phase / 0.72 : (1 - phase) / 0.28;
    height += dunes * crest * crest * 7 * smooth(3, 24, away);
  }

  // Hunza: fields stepped up the hillside.
  const terraces = weight("hunza");
  if (terraces) {
    const rise = clamp((away - 9) / 48) * 15;
    height += terraces * (Math.floor(rise / 2.2) * 2.2);
  }

  const start = lerp(a.wallStart, b.wallStart, t);
  const wall = lerp(a.wall, b.wall, t);
  // The mouth of the valley is lower, so the first view opens on sky and peaks.
  const climb = smooth(start, 215, Math.abs(offset));
  height += climb * wall * (0.25 + ridged(x * 0.0125, z * 0.0125) * 1.15);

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
