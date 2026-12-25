import { Color } from "three";
import { END, FINISH, clamp, lerp, routeId, stopAt, type RouteId } from "./land";

type Hour = {
  z: number;
  top: string;
  horizon: string;
  sun: string;
  /** Strength of the sun or moon, and of the light from the sky. */
  power: number;
  fill: number;
  /** Direction the light comes from. */
  from: [number, number, number];
  night: number;
  haze: number;
};

type Sky = Omit<Hour, "z">;
const sky = (top: string, horizon: string, sun: string, power: number, fill: number, from: Sky["from"], night: number, haze: number): Sky =>
  ({ top, horizon, sun, power, fill, from, night, haze });

const morning = sky("#0f55b4", "#b5dcf2", "#fff0d2", 3.5, 1.25, [0.72, 0.56, 0.5], 0, 0.0023);
const noon = sky("#1a63bd", "#c8e4ef", "#fff6e2", 3.5, 1.3, [0.55, 0.75, 0.4], 0, 0.0022);
/** Hides the far land at a fork, where the two roads start to differ. */
const hazy: Sky = { ...noon, haze: 0.0027 };
const afternoon = sky("#2a70bd", "#dfe8e2", "#fff0cf", 3.6, 1.25, [0.68, 0.56, 0.46], 0, 0.0021);
const golden = sky("#3a78bd", "#f8dcb4", "#ffdca0", 3.5, 1.15, [0.75, 0.42, 0.5], 0, 0.0024);
const sunset = sky("#3f4f96", "#ffb07a", "#ffa766", 4, 1.15, [0.72, 0.24, 0.66], 0.05, 0.0024);
const dusk = sky("#2b2f70", "#e0637a", "#ff7a55", 2.6, 0.8, [0.75, 0.16, 0.64], 0.4, 0.0028);
const night = sky("#0b1130", "#2c3568", "#9db8ff", 0.9, 0.55, [-0.45, 0.6, 0.4], 1, 0.0036);
const midnight = sky("#070c24", "#1d2a58", "#9db8ff", 1, 0.55, [-0.45, 0.6, 0.4], 1, 0.0036);
const firstLight = sky("#3b5aa6", "#ffbe98", "#ffc39a", 2, 0.9, [-0.5, 0.22, -0.8], 0.25, 0.0026);

/** Time of day at each stop, by metres before (+) or after (-) it. */
const days: Record<RouteId, [string, number, Sky][]> = {
  // Morning below Nanga Parbat, sunset on the Passu Cones, night on the pass.
  north: [
    ["raikot", 90, morning], ["fairy-meadows", 0, morning], ["fork", 0, hazy],
    ["hunza", -20, golden], ["passu", 30, sunset], ["passu", -60, dusk],
    ["khunjerab", 130, night], ["khunjerab", -40, midnight], ["khunjerab", -100, firstLight],
  ],
  // Sunset over the Sarfaranga dunes, night at the fork, first light at the end.
  khaplu: [],
  kharmang: [],
};
days.khaplu = [
  ["raikot", 90, morning], ["fairy-meadows", 0, morning], ["fork", 0, hazy],
  ["basho", 0, noon], ["kachura", 0, noon], ["chunda", 0, noon], ["airport", 0, afternoon],
  ["skardu", 0, afternoon], ["deosai", 0, golden], ["sarfaranga", 10, sunset], ["shigar", 20, dusk],
  ["fork-two", 40, night],
  ["khaplu", 150, midnight], ["khaplu", 35, { ...firstLight, night: 0.45, power: 1.8, haze: 0.0022 }],
  ["khaplu", -60, { ...firstLight, night: 0.2 }],
];
days.kharmang = days.khaplu.map(([id, along, hour]) => [id === "khaplu" ? "kharmang" : id, along, hour]);

let hours: Hour[] = [];
let ready = "";

/** Lays the day out along the road, then ends it with a sunrise. */
function prepare() {
  if (ready === routeId) return;
  ready = routeId;
  hours = [
    ...days[routeId].map(([id, along, hour]) => ({ z: stopAt(id)! + along, ...hour })),
    { z: END - 20, ...sky("#2f55b0", "#ffb487", "#ffc792", 2.9, 1, [-0.3, 0.2, -0.93], 0.05, 0.002) },
    { z: END - 100, ...sky("#1a59c0", "#ffd3b4", "#ffdcab", 3.6, 1.2, [-0.42, 0.3, -0.85], 0, 0.0014) },
    { z: FINISH, ...sky("#0a47b4", "#9fd3f5", "#ffedcb", 4.2, 1.3, [-0.6, 0.42, -0.68], 0, 0.0011) },
  ];
}

const mix = (a: string, b: string, t: number, out: Color) =>
  out.set(a).lerp(scratch.set(b), t);
const scratch = new Color();

export type Light = ReturnType<typeof createLight>;

export const createLight = () => ({
  top: new Color(),
  horizon: new Color(),
  sun: new Color(),
  power: 0,
  fill: 0,
  from: [0, 1, 0] as [number, number, number],
  night: 0,
  haze: 0,
});

export function lightAt(z: number, out: Light) {
  prepare();
  let next = hours.findIndex((hour) => hour.z <= z);
  if (next === -1) next = hours.length - 1;
  const b = hours[next];
  const a = hours[Math.max(0, next - 1)];
  const t = a === b ? 0 : clamp((z - a.z) / (b.z - a.z));
  mix(a.top, b.top, t, out.top);
  mix(a.horizon, b.horizon, t, out.horizon);
  mix(a.sun, b.sun, t, out.sun);
  out.power = lerp(a.power, b.power, t);
  out.fill = lerp(a.fill, b.fill, t);
  out.night = lerp(a.night, b.night, t);
  out.haze = lerp(a.haze, b.haze, t);
  out.from = [0, 1, 2].map((i) => lerp(a.from[i], b.from[i], t)) as Light["from"];
  return out;
}
