import { Color } from "three";
import { clamp, lerp } from "./land";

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

/** Morning at Skardu, sunset on the Passu Cones, night on the pass, then sunrise beyond it. */
const hours: Hour[] = [
  { z: 30, top: "#1c62b8", horizon: "#b5dcf2", sun: "#fff0d2", power: 3.3, fill: 1.25, from: [-0.6, 0.62, 0.35], night: 0, haze: 0.0023 },
  { z: -330, top: "#1c62b8", horizon: "#bfe0f0", sun: "#fff3da", power: 3.4, fill: 1.25, from: [-0.6, 0.65, 0.35], night: 0, haze: 0.0023 },
  { z: -560, top: "#1a63bd", horizon: "#c8e4ef", sun: "#fff6e2", power: 3.5, fill: 1.3, from: [0.55, 0.75, 0.4], night: 0, haze: 0.0022 },
  { z: -820, top: "#3a78bd", horizon: "#f8dcb4", sun: "#ffdca0", power: 3.5, fill: 1.15, from: [0.75, 0.42, 0.5], night: 0, haze: 0.0024 },
  { z: -1040, top: "#3f4f96", horizon: "#ffb07a", sun: "#ffa766", power: 4.0, fill: 1.15, from: [0.72, 0.24, 0.66], night: 0.05, haze: 0.0024 },
  { z: -1130, top: "#2b2f70", horizon: "#e0637a", sun: "#ff7a55", power: 2.6, fill: 0.8, from: [0.75, 0.16, 0.64], night: 0.4, haze: 0.0028 },
  { z: -1230, top: "#0b1130", horizon: "#2c3568", sun: "#9db8ff", power: 0.9, fill: 0.55, from: [-0.45, 0.6, 0.4], night: 1, haze: 0.0036 },
  { z: -1400, top: "#070c24", horizon: "#1d2a58", sun: "#9db8ff", power: 1.0, fill: 0.55, from: [-0.45, 0.6, 0.4], night: 1, haze: 0.0036 },
  { z: -1460, top: "#3b5aa6", horizon: "#ffbe98", sun: "#ffc39a", power: 2.0, fill: 0.9, from: [-0.5, 0.22, -0.8], night: 0.25, haze: 0.0026 },
  { z: -1520, top: "#2f55b0", horizon: "#ffb487", sun: "#ffc792", power: 2.9, fill: 1.0, from: [-0.3, 0.2, -0.93], night: 0.05, haze: 0.002 },
  { z: -1600, top: "#1a59c0", horizon: "#ffd3b4", sun: "#ffdcab", power: 3.6, fill: 1.2, from: [-0.42, 0.3, -0.85], night: 0, haze: 0.0014 },
  { z: -1720, top: "#0a47b4", horizon: "#9fd3f5", sun: "#ffedcb", power: 4.2, fill: 1.3, from: [-0.6, 0.42, -0.68], night: 0, haze: 0.0011 },
];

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
