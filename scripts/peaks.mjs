/**
 * Writes src/drive/peaks.ts: the real shape of the mountains seen from each stop,
 * from public elevation data. Run it again only to add or reframe a mountain:
 *   node scripts/peaks.mjs
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const ZOOM = 11;
const COLUMNS = 60;
const ROWS = 40;

/** Middle of each block, the way you look at it (degrees), and its size in km. */
const blocks = {
  // The Raikot face, from Fairy Meadows.
  nanga: { at: [35.27, 74.588], look: 183, wide: 17, deep: 11 },
  // Rakaposhi and Diran, from Karimabad.
  rakaposhi: { at: [36.172, 74.505], look: 203, wide: 18, deep: 12 },
  haramosh: { at: [35.83, 74.87], look: 66, wide: 24, deep: 16 },
  // Ultar and Ladyfinger, above Karimabad.
  ultar: { at: [36.385, 74.7], look: 20, wide: 17, deep: 11 },
  // The Passu Cones, from Passu.
  tupopdan: { at: [36.535, 74.935], look: 22, wide: 13, deep: 9 },
  khunjerab: { at: [36.9, 75.46], look: 35, wide: 18, deep: 12 },
  basho: { at: [35.36, 75.27], look: 195, wide: 20, deep: 13 },
  kachura: { at: [35.36, 75.42], look: 205, wide: 20, deep: 13 },
  // Across the Indus from Skardu, and the range behind the town.
  skarduNorth: { at: [35.42, 75.62], look: 0, wide: 24, deep: 14 },
  skarduSouth: { at: [35.18, 75.6], look: 185, wide: 24, deep: 14 },
  // The range above Shigar.
  shigar: { at: [35.57, 75.8], look: 60, wide: 20, deep: 14 },
  // Masherbrum, up the Hushe valley from Khaplu.
  masherbrum: { at: [35.612, 76.305], look: 357, wide: 18, deep: 12 },
  kharmang: { at: [35.05, 76.2], look: 80, wide: 18, deep: 12 },
};

const tiles = new Map();
async function tile(x, y) {
  const key = `${x}/${y}`;
  if (!tiles.has(key)) {
    tiles.set(key, (async () => {
      const response = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${key}.png`);
      if (!response.ok) throw new Error(`Tile ${key}: ${response.status}`);
      return sharp(Buffer.from(await response.arrayBuffer())).removeAlpha().raw().toBuffer();
    })());
  }
  return tiles.get(key);
}

async function metresAt(lat, lon) {
  const size = 2 ** ZOOM;
  const rad = (lat * Math.PI) / 180;
  const x = ((lon + 180) / 360) * size;
  const y = ((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * size;
  const data = await tile(Math.floor(x), Math.floor(y));
  const at = (Math.floor((y % 1) * 256) * 256 + Math.floor((x % 1) * 256)) * 3;
  return data[at] * 256 + data[at + 1] + data[at + 2] / 256 - 32768;
}

let out = `/**
 * Real mountains, made by scripts/peaks.mjs from public elevation data. Do not edit.
 * Each block is a grid seen from the stop: rows run away from you, columns left to
 * right, one byte a point from \`low\` to \`high\` metres.
 */
export const COLUMNS = ${COLUMNS};
export const ROWS = ${ROWS};
export type Block = { wide: number; deep: number; low: number; high: number; data: string };
export const blocks = {
`;
for (const [name, { at, look, wide, deep }] of Object.entries(blocks)) {
  const turn = (look * Math.PI) / 180;
  const place = (across, away) => [
    at[0] + (away * Math.cos(turn) - across * Math.sin(turn)) / 111.1,
    at[1] + (away * Math.sin(turn) + across * Math.cos(turn)) / (111.32 * Math.cos((at[0] * Math.PI) / 180)),
  ];
  const cell = [wide / (COLUMNS - 1), deep / (ROWS - 1)];
  let best = { metres: 0 };
  const heights = await Promise.all(Array.from({ length: ROWS * COLUMNS }, async (_, i) => {
    const across = (i % COLUMNS) * cell[0] - wide / 2;
    const away = Math.floor(i / COLUMNS) * cell[1] - deep / 2;
    const around = [];
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const spot = place(across + (a * cell[0]) / 5, away + (b * cell[1]) / 5);
      const metres = await metresAt(...spot);
      if (metres > best.metres) best = { metres, spot, across, away };
      around.push(metres);
    }
    // Leaning towards the highest point keeps ridges sharp on a coarse grid.
    const mean = around.reduce((sum, value) => sum + value, 0) / around.length;
    return mean * 0.35 + Math.max(...around) * 0.65;
  }));
  const low = Math.floor(Math.min(...heights));
  const high = Math.ceil(Math.max(...heights));
  const data = Buffer.from(heights.map((value) => Math.round(((value - low) / (high - low)) * 255))).toString("base64");
  out += `  ${name}: { wide: ${wide}, deep: ${deep}, low: ${low}, high: ${high}, data: "${data}" },\n`;
  console.log(name.padEnd(12), `${low}-${high} m, highest ${Math.round(best.metres)} m at ${best.spot.map((v) => v.toFixed(3))}, ${best.across.toFixed(1)} km right, ${best.away.toFixed(1)} km back`);
}
writeFileSync(new URL("../src/drive/peaks.ts", import.meta.url), `${out}} satisfies Record<string, Block>;\n`);
