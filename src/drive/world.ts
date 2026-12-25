import * as THREE from "three";
import { fadeIntoSky } from "./air";
import { COLUMNS, ROWS, blocks } from "./peaks";
import { inShot } from "./view";
import {
  END,
  FINISH,
  RIVER,
  START,
  bedAt,
  biomeAt,
  headingAt,
  heightAt,
  biomes,
  centre,
  clamp,
  forks,
  gridX,
  lakes,
  landHeight,
  lerp,
  noise,
  otherRoad,
  random,
  riverAt,
  roadHalf,
  roadX,
  roadY,
  smooth,
  stopAt,
  streamAt,
} from "./land";

type Fonts = { sans: string; urdu: string };
type Stone = { id: string; urdu: string; metres: string };

const flat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true, ...extra });

/** Joins simple shapes, each in its own colour, into one mesh for instancing. */
function join(parts: [THREE.BufferGeometry, string][]) {
  const positions: number[] = [];
  const colours: number[] = [];
  const colour = new THREE.Color();
  for (const [part, value] of parts) {
    const geometry = part.index ? part.toNonIndexed() : part;
    colour.set(value);
    positions.push(...geometry.attributes.position.array);
    for (let i = 0; i < geometry.attributes.position.count; i++) {
      colours.push(colour.r, colour.g, colour.b);
    }
  }
  const joined = new THREE.BufferGeometry();
  joined.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  joined.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  joined.computeVertexNormals();
  return joined;
}

function* land() {
  // Columns follow the road and are packed close to it.
  const sides = 34;
  const offsets: number[] = [];
  for (let i = -sides; i <= sides; i++) {
    const t = Math.abs(i) / sides;
    const reach = t * 30 + t ** 2.2 * 275;
    offsets.push(Math.sign(i) * reach);
  }
  const step = 5.5;
  const rows = Math.ceil((START + 70 - (FINISH - 560)) / step);
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  const jitter = random(5);
  const colour = new THREE.Color();
  const other = new THREE.Color();
  const palette = new Map<string, THREE.Color>();
  const named = (value: string) => {
    if (!palette.has(value)) palette.set(value, new THREE.Color(value));
    return palette.get(value)!;
  };
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const normal = new THREE.Vector3();

  const point = (row: number, column: number) => {
    const z = START + 70 - row * step;
    const offset = offsets[column] + gridX(z) - roadX(z);
    return { x: roadX(z) + offset, y: landHeight(offset, z), z, offset };
  };
  type Corner = ReturnType<typeof point>;

  const chunk = 14;
  for (let first = 0; first < rows; first += chunk) {
    const last = Math.min(rows, first + chunk);
    const positions: number[] = [];
    const colours: number[] = [];
    let near = offsets.map((_, column) => point(first, column));

    const face = (p: Corner, q: Corner, r: Corner) => {
      a.set(p.x, p.y, p.z);
      b.set(q.x, q.y, q.z);
      c.set(r.x, r.y, r.z);
      normal.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      const z = (p.z + q.z + r.z) / 3;
      const offset = (p.offset + q.offset + r.offset) / 3;
      const height = (p.y + q.y + r.y) / 3 - roadY(z);
      const x = (p.x + q.x + r.x) / 3;
      const [from, to, t] = biomeAt(z);
      const pick = Math.floor(jitter() * 3);
      const patch = noise(x * 0.03, z * 0.03);

      const tint = (biome: (typeof biomes)[number], out: THREE.Color) => {
        const dune = biome.dunes && height < 22 && Math.abs(offset) < 95;
        const steep = !dune && normal.y < (biome.terraced ? 0.55 : 0.72);
        const high = height > 30 + patch * 20;
        out.copy(named(steep || high ? biome.rock[pick] : biome.ground[pick]));
        const line = biome.snow + (patch - 0.5) * 34;
        if (height > line && normal.y > 0.5) out.set("#f3f7fd");
        // Snow lies on the shaded faces of the dunes.
        if (biome.dunes && !steep && height < 24 && normal.z < -0.05 && Math.abs(offset) > 14) {
          out.set("#f4f3ef");
        }
        if (biome.terraced && height > 1 && height < 18 && normal.y > 0.9) {
          out.copy(named(["#8fb544", "#c3cf62", "#a9c152"][Math.floor(patch * 9) % 3]));
        }
      };
      tint(from, colour);
      if (t > 0) {
        tint(to, other);
        // Ragged boundary rather than a smear between two places.
        if (jitter() < t) colour.copy(other);
      }
      if (riverAt(offset, z) > 0.4 && Math.abs(offset) < 230) {
        colour.set(["#8f877b", "#a39a8c", "#7c756a"][pick]);
      }
      if (bedAt(offset, z) > 0.35) colour.set(["#a8a297", "#b8b1a4", "#979186"][pick]);
      colour.offsetHSL(0, 0, (jitter() - 0.5) * 0.035);
      positions.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
      for (let i = 0; i < 3; i++) colours.push(colour.r, colour.g, colour.b);
    };

    for (let row = first; row < last; row++) {
      const far = offsets.map((_, column) => point(row + 1, column));
      for (let i = 0; i < offsets.length - 1; i++) {
        if ((row + i) % 2) {
          face(near[i], near[i + 1], far[i]);
          face(near[i + 1], far[i + 1], far[i]);
        } else {
          face(near[i], near[i + 1], far[i + 1]);
          face(near[i], far[i + 1], far[i]);
        }
      }
      near = far;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
    yield;
  }
  return group;
}

/** A strip that follows the road, between two offsets from its centre. */
function strip(
  from: number,
  to: number,
  left: (z: number) => number,
  right: (z: number) => number,
  lift: number,
  middle: (z: number) => number = roadX,
  step = 2.5,
) {
  const positions: number[] = [];
  const index: number[] = [];
  const count = Math.max(1, Math.ceil((from - to) / step));
  for (let i = 0; i <= count; i++) {
    const z = from + ((to - from) * i) / count;
    const slope = (middle(z - 0.5) - middle(z + 0.5)) / -1;
    const length = Math.hypot(1, slope);
    for (const offset of [left(z), right(z)]) {
      positions.push(middle(z) + offset / length, roadY(z) + lift, z - (offset * slope) / length);
    }
    if (i < count) {
      const n = i * 2;
      index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function lettering(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Where two roads leaving a fork stop overlapping. */
function apart(fork: number) {
  let z = fork - 14;
  while (Math.abs(otherRoad(z) ?? 99) < 9.4) z -= 1;
  return z;
}

function road(fonts: Fonts) {
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const tarmac = new THREE.MeshStandardMaterial({ color: "#4a4b4e", roughness: 0.92 });
  const yellow = new THREE.MeshStandardMaterial({ color: "#ffc21a", roughness: 0.8 });
  const white = new THREE.MeshStandardMaterial({ color: "#f3f3ef", roughness: 0.8 });

  add(strip(START + 70, FINISH - 540, () => -roadHalf, () => roadHalf, 0.02), tarmac);
  const edge = (from: number, to: number, side: number, middle = roadX) =>
    add(
      strip(from, to, () => side * (roadHalf - 0.55) - 0.11, () => side * (roadHalf - 0.55) + 0.11, 0.05, middle),
      yellow,
    );
  for (const side of [-1, 1]) {
    // The line on the inside of each fork stops where the other road crosses it.
    let from = START + 70;
    for (const fork of forks) {
      if (side === fork.side) continue;
      edge(from, fork.z - 12, side);
      from = apart(fork.z);
    }
    edge(from, FINISH - 540, side);
  }

  // The road not taken, until it is out of sight through the ridge.
  const dash = (z: number, middle = roadX) => add(strip(z, z - 4, () => -0.12, () => 0.12, 0.05, middle), white);
  for (const fork of forks) {
    const middle = (z: number) => roadX(z) + (otherRoad(z) ?? 0);
    const end = fork.z - 545;
    add(strip(fork.z - 13, end, () => -5, () => 5, 0.01, middle), tarmac);
    edge(fork.z - 13, end, -fork.side, middle);
    edge(apart(fork.z), end, fork.side, middle);
  }
  for (let z = START + 66; z > FINISH - 260; z -= 9) {
    const other = otherRoad(z);
    // No middle line where the two roads part.
    if (forks.some((fork) => z < fork.z - 6 && z > apart(fork.z))) continue;
    if (other !== null) dash(z, (at) => roadX(at) + (otherRoad(at) ?? other));
    if (z < 24 && z > -20) continue; // GO FURTHER is painted here.
    dash(z);
  }

  // GO FURTHER, stretched the way road lettering is.
  const words = lettering(1024, 1024, (context) => {
    context.fillStyle = "#fff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.letterSpacing = "-6px";
    for (const [word, y] of [["GO", 270], ["FURTHER", 760]] as const) {
      context.save();
      context.translate(512, y);
      context.scale(1, 1.95);
      context.font = `900 208px ${fonts.sans}`;
      context.fillText(word, 0, 12);
      context.restore();
    }
    // Chips and scratches where tyres have worn the paint.
    const chip = random(3);
    context.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 2600; i++) {
      const size = chip() * 3.4;
      context.globalAlpha = 0.35 + chip() * 0.6;
      context.fillRect(chip() * 1024, chip() * 1024, size, size * (1 + chip() * 4));
    }
  });
  const paint = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 34).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: words, transparent: true, roughness: 0.8 }),
  );
  paint.position.set(0, 0.06, 1);
  paint.receiveShadow = true;
  group.add(paint);
  return group;
}

/** Scatters copies of one shape, skipping any spot the test turns down. */
function* scatter(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  seed: number,
  count: number,
  spot: (next: () => number) => { z: number; offset: number; size: number; sink?: number; mid?: boolean } | null,
) {
  const next = random(seed);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const shade = new THREE.Color();
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const reach = Math.max(max.x - min.x, max.z - min.z) / 2;
  const tall = max.y > 1.6;
  let placed = 0;
  for (let tries = 0; tries < count * 6 && placed < count; tries++) {
    if (tries % 80 === 79) yield;
    const found = spot(next);
    if (!found) continue;
    const { z, size, sink = 0 } = found;
    const offset = found.offset + (found.mid ? gridX(z) - roadX(z) : 0);
    if (Math.abs(offset) < roadHalf + 2.5 || riverAt(offset, z) > 0.02 || bedAt(offset, z) > 0.02) continue;
    const other = otherRoad(z);
    if (other !== null && Math.abs(offset - other) < 7.5) continue;
    if (lakes.some((lake) => Math.hypot(roadX(z) + offset - roadX(lake.z) - lake.offset, z - lake.z) < lake.radius + 3)) continue;
    if (inShot(roadX(z) + offset, z, reach * size + (tall ? 3.2 : 1))) continue;
    const y = landHeight(offset, z) - sink;
    turn.setFromAxisAngle(up, next() * Math.PI * 2);
    matrix.compose(new THREE.Vector3(roadX(z) + offset, y, z), turn, new THREE.Vector3(size, size * (0.85 + next() * 0.35), size));
    mesh.setMatrixAt(placed, matrix);
    mesh.setColorAt(placed, shade.setScalar(0.82 + next() * 0.36));
    placed++;
  }
  mesh.count = placed;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  group.add(mesh);
}

function* plants() {
  const group = new THREE.Group();
  const cone = (radius: number, height: number, y: number) =>
    new THREE.ConeGeometry(radius, height, 7).translate(0, y, 0);
  const pine = join([
    [new THREE.CylinderGeometry(0.22, 0.32, 1.6, 5).translate(0, 0.6, 0), "#4a3524"],
    [cone(1.9, 3.2, 2.7), "#1f4f2f"],
    [cone(1.5, 2.9, 4.4), "#28613a"],
    [cone(1.0, 2.5, 6.0), "#347546"],
  ]);
  const puff = (x: number, y: number, z: number, r: number) =>
    new THREE.IcosahedronGeometry(r, 1).translate(x, y, z);
  const blossom = (dark: string, light: string) =>
    join([
      [new THREE.CylinderGeometry(0.16, 0.3, 2.2, 5).translate(0, 1, 0), "#4b352a"],
      [puff(0, 3.3, 0, 1.55), light],
      [puff(1.2, 2.7, 0.3, 1.1), dark],
      [puff(-1.1, 2.8, 0.5, 1.15), light],
      [puff(0.1, 2.7, -1.2, 1.1), dark],
      [puff(0.2, 2.6, 1.2, 1.0), light],
    ]);
  const poplar = join([
    [new THREE.CylinderGeometry(0.12, 0.2, 1.6, 5).translate(0, 0.7, 0), "#5a4632"],
    [new THREE.IcosahedronGeometry(1, 1).scale(0.85, 3.6, 0.85).translate(0, 4.6, 0), "#8fae3b"],
  ]);
  const twig = (angle: number, y: number, length: number) =>
    new THREE.CylinderGeometry(0.03, 0.08, length, 4)
      .translate(0, length / 2, 0)
      .rotateZ(0.75)
      .rotateY(angle)
      .translate(0, y, 0);
  const bare = join([
    [new THREE.CylinderGeometry(0.07, 0.18, 3.4, 5).translate(0, 1.7, 0), "#4d3f35"],
    ...[0, 1.1, 2.3, 3.4, 4.6, 5.6].map(
      (angle, i) => [twig(angle, 1.3 + i * 0.35, 1.9 - i * 0.18), "#5c4c40"] as [THREE.BufferGeometry, string],
    ),
  ]);
  const rock = (colour: string) =>
    join([[new THREE.IcosahedronGeometry(1, 0).scale(1.2, 0.75, 1), colour]]);

  const between = (from: number, to: number, spread: number, near = 8) =>
    (next: () => number) => ({
      z: from + (to - from) * next(),
      offset: (next() < 0.5 ? -1 : 1) * (near + next() ** 1.35 * spread),
      size: 0.75 + next() * 0.7,
    });
  /** Plants things around a stop, if this route goes there. */
  const plant = function* (id: string, geometry: () => THREE.BufferGeometry, seed: number, count: number, before: number, after: number, spread: number, near = 8) {
    const z = stopAt(id);
    if (z === undefined) return;
    // Round a fork, plants have to fall in the same places whichever road is taken.
    const spot = between(z + before, z - after, spread, near);
    yield* scatter(group, geometry(), seed, count, (next) => ({ ...spot(next), mid: id.startsWith("fork") }));
  };
  /** Forest, with a meadow left open so the mountains can be seen across it. */
  const forest = function* (id: string, seed: number, count: number, side: -1 | 1) {
    const stop = stopAt(id);
    if (stop === undefined) return;
    yield* scatter(group, pine, seed, count, (next) => {
      const place = between(stop + 140, stop - 138, 105, 7)(next);
      const across = place.offset * side;
      if (place.z < stop + 50 && place.z > stop - 48 && across > 5 && across < 62) return null;
      return { ...place, size: 0.8 + next() * 0.95, sink: 0.3 };
    });
  };
  const flowers = (colour: string) => () =>
    join([
      [puff(0, 0.32, 0, 0.2), colour],
      [puff(0.5, 0.26, 0.3, 0.17), colour],
      [puff(-0.4, 0.28, 0.4, 0.18), "#ffffff"],
      [new THREE.ConeGeometry(0.7, 0.3, 5).translate(0, 0.1, 0.2), "#5d8f35"],
    ]);

  yield* plant("raikot", () => rock("#8b7a66"), 12, 260, 150, 110, 70);
  yield;
  yield* plant("raikot", () => bare, 11, 62, 120, 100, 60);
  yield;
  yield* forest("fairy-meadows", 13, 1100, -1);
  yield;
  yield* plant("fairy-meadows", () => rock("#7d8076"), 14, 90, 135, 130, 70);
  yield;
  yield* plant("fork", () => rock("#8f7d69"), 22, 360, 120, 258, 150);
  yield;
  yield* plant("fork", () => bare, 23, 90, 110, 258, 130);
  yield;
  yield* plant("hunza", () => blossom("#e07aa2", "#f7b3cb"), 15, 230, 128, 93, 52);
  yield;
  yield* plant("hunza", () => blossom("#f0cfd6", "#fff6f4"), 16, 140, 128, 93, 52);
  yield;
  yield* plant("hunza", () => poplar, 17, 170, 120, 93, 66, 10);
  yield;
  yield* plant("passu", () => rock("#94714f"), 18, 260, 115, 140, 85);
  yield;
  yield* plant("passu", () => rock("#b39671"), 19, 130, 115, 130, 60);
  yield;
  yield* plant("khunjerab", () => rock("#7a8090"), 20, 200, 145, 400, 70);
  yield;

  yield* forest("basho", 24, 900, 1);
  yield;
  yield* plant("basho", flowers("#f7d23e"), 25, 260, 70, 70, 50, 5);
  yield;
  yield* plant("basho", flowers("#d96ba8"), 26, 200, 70, 70, 50, 5);
  yield;
  yield* plant("basho", () => rock("#807c72"), 27, 90, 110, 130, 70);
  yield;
  // Kachura's orchards, turning in autumn.
  yield* plant("kachura", () => blossom("#d98a2b", "#efb545"), 28, 170, 130, 120, 70);
  yield;
  yield* plant("kachura", () => poplar, 29, 260, 130, 125, 80, 10);
  yield;
  yield* plant("kachura", () => blossom("#a9b83c", "#c6cc55"), 30, 110, 130, 120, 70);
  yield;
  yield* plant("chunda", () => blossom("#e58fb0", "#fbd3e0"), 50, 190, 125, 125, 60);
  yield;
  yield* plant("chunda", () => blossom("#f1dfe2", "#ffffff"), 51, 110, 125, 125, 60);
  yield;
  yield* plant("chunda", () => poplar, 52, 150, 125, 125, 75, 10);
  yield;
  // Deosai has no trees: only flowers, in July and August, and stones.
  yield* plant("deosai", flowers("#f2cf3a"), 53, 420, 120, 140, 70, 6);
  yield;
  yield* plant("deosai", flowers("#9a6fd0"), 54, 380, 120, 140, 70, 6);
  yield;
  yield* plant("deosai", () => rock("#8b8172"), 55, 130, 130, 140, 90);
  yield;
  yield* plant("sarfaranga", () => rock("#93816d"), 56, 60, 130, 130, 95);
  yield;
  yield* plant("shigar", () => poplar, 57, 260, 130, 110, 75, 10);
  yield;
  yield* plant("shigar", () => blossom("#d9a441", "#e9c55c"), 58, 150, 130, 110, 60);
  yield;
  yield* plant("shigar", () => blossom("#7f9f3e", "#a3bd50"), 59, 150, 130, 110, 60);
  yield;
  yield* plant("airport", () => bare, 35, 60, 130, 130, 40);
  yield;
  yield* plant("airport", () => rock("#a08f79"), 36, 90, 130, 130, 60);
  yield;
  yield* plant("skardu", () => bare, 37, 130, 130, 125, 70);
  yield;
  yield* plant("skardu", () => rock("#8b7f74"), 38, 130, 130, 125, 95);
  yield;
  yield* plant("fork-two", () => rock("#87776a"), 39, 360, 125, 258, 150);
  yield;
  yield* plant("fork-two", () => poplar, 40, 110, 120, 258, 130, 12);
  yield;
  yield* plant("kharmang", () => blossom("#5f8f38", "#7fae49"), 41, 260, 130, 380, 60);
  yield;
  yield* plant("kharmang", () => poplar, 42, 260, 130, 400, 70, 10);
  yield;
  yield* plant("kharmang", () => rock("#7c746c"), 43, 320, 130, 420, 70);
  yield;
  yield* plant("khaplu", () => poplar, 44, 380, 130, 400, 75, 10);
  yield;
  yield* plant("khaplu", () => blossom("#d9a441", "#e9c55c"), 45, 190, 130, 400, 60);
  yield;
  yield* plant("khaplu", () => blossom("#7f9f3e", "#a3bd50"), 46, 210, 130, 400, 60);
  yield;

  // Drifts and dark, snow-dusted boulders on the pass.
  yield* plant("khunjerab", () => join([[new THREE.IcosahedronGeometry(1, 1).scale(2.4, 0.6, 1.8), "#f4f8ff"]]), 21, 420, 160, 400, 60);
  yield;
  return group;
}

function* animals() {
  const group = new THREE.Group();
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const legs = (x: number, z: number, h: number, w: number, colour: string) =>
    [-1, 1].flatMap((i) =>
      [-1, 1].map((j) => [box(w, h, w, x * i, h / 2, z * j), colour] as [THREE.BufferGeometry, string]),
    );
  const goat = (coat: string, patch: string) =>
    join([
      ...legs(0.17, 0.38, 0.55, 0.1, patch),
      [box(0.48, 0.5, 1.1, 0, 0.75, 0), coat],
      [box(0.5, 0.3, 0.4, 0, 0.7, 0.2), patch],
      [box(0.26, 0.34, 0.42, 0, 1.12, -0.7), coat],
      [box(0.06, 0.34, 0.1, 0.1, 1.42, -0.6), "#d8caa8"],
      [box(0.06, 0.34, 0.1, -0.1, 1.42, -0.6), "#d8caa8"],
    ]);
  const yak = join([
    ...legs(0.4, 0.8, 0.7, 0.26, "#17141a"),
    [box(1.15, 1.0, 2.3, 0, 1.15, 0), "#221d26"],
    [box(1.0, 0.45, 0.9, 0, 1.75, -0.55), "#2d2632"],
    [box(1.3, 0.5, 2.0, 0, 0.75, 0), "#18141b"],
    [box(0.55, 0.6, 0.65, 0, 1.2, -1.45), "#221d26"],
    [box(1.3, 0.1, 0.1, 0, 1.55, -1.4), "#d9d2c0"],
    [box(0.1, 0.4, 0.1, 0.62, 1.75, -1.4), "#d9d2c0"],
    [box(0.1, 0.4, 0.1, -0.62, 1.75, -1.4), "#d9d2c0"],
  ]);
  const herd = (z: number, spread: number, near: number, far: number, side: number, size: number) =>
    (next: () => number) => ({
      z: z + (next() - 0.5) * spread,
      offset: side * (near + next() * (far - near)),
      size: size * (0.85 + next() * 0.3),
    });
  const graze = function* (id: string, along: number, geometry: () => THREE.BufferGeometry, seed: number, count: number, spread: number, near: number, far: number, side: number, size: number) {
    const z = stopAt(id);
    if (z !== undefined) yield* scatter(group, geometry(), seed, count, herd(z + along, spread, near, far, side, size));
  };
  yield* graze("hunza", 8, () => goat("#7a4524", "#f0e6da"), 31, 16, 60, 9, 26, 1, 1.25);
  yield;
  yield* graze("hunza", 40, () => goat("#2a2320", "#efe8dc"), 32, 12, 70, 9, 24, -1, 1.25);
  yield;
  yield* graze("khunjerab", 15, () => yak, 33, 7, 55, 10, 24, -1, 1.35);
  yield;
  yield* graze("khunjerab", 60, () => yak, 34, 4, 30, 12, 22, 1, 1.35);
  yield;
  yield* graze("basho", 0, () => goat("#8a5a34", "#f3eadd"), 47, 15, 60, 10, 32, 1, 1.35);
  yield;
  // A Himalayan brown bear and her cub, which Deosai was made a park to protect.
  const bear = join([
    ...legs(0.34, 0.6, 0.62, 0.3, "#5b3d25"),
    [box(1.05, 0.95, 1.9, 0, 1.0, 0), "#7a5433"],
    [box(0.95, 0.4, 0.8, 0, 1.55, -0.45), "#8a6240"],
    [box(0.66, 0.6, 0.62, 0, 1.3, -1.2), "#7a5433"],
    [box(0.32, 0.28, 0.34, 0, 1.18, -1.62), "#c19a6d"],
    [box(0.18, 0.18, 0.1, 0.25, 1.68, -1.1), "#5b3d25"],
    [box(0.18, 0.18, 0.1, -0.25, 1.68, -1.1), "#5b3d25"],
  ]);
  yield* graze("deosai", -34, () => bear, 60, 1, 4, 10, 12, 1, 1.7);
  yield;
  yield* graze("deosai", -30, () => bear, 61, 1, 3, 16, 17, 1, 0.9);
  yield;
  yield* graze("chunda", 5, () => goat("#5a3a26", "#f0e6da"), 62, 12, 60, 10, 28, 1, 1.25);
  yield;
  yield* graze("khaplu", 10, () => goat("#3a2c24", "#efe8dc"), 48, 10, 60, 9, 22, -1, 1.25);
  yield;
  return group;
}

type Looks = { snow: number; /** Slope that sheds snow. */ steep?: number; rock: string[]; low: string[] };
const looks = {
  // Granite and ice above scree.
  high: { snow: 4700, rock: ["#7c7a7c", "#8b8785", "#6b6a6e"], low: ["#8d8174", "#9b8d7d", "#7d7369"] },
  // Nanga Parbat rises straight out of forest.
  forest: { snow: 4700, steep: 0.4, rock: ["#74767c", "#85868a", "#62656c"], low: ["#4d6a3c", "#5b7746", "#6f7a5c"] },
  // The sheer, warm grey limestone of the Passu Cones, with little snow on it.
  cones: { snow: 5650, rock: ["#a58c6f", "#b79d7e", "#8d765d"], low: ["#a89072", "#b8a183", "#957e64"] },
  // Dry brown mountains round Skardu, white only along the tops.
  dry: { snow: 4600, rock: ["#8d7c6c", "#9d8b79", "#7a6b5e"], low: ["#a38f77", "#b39e84", "#917e69"] },
  pass: { snow: 4350, rock: ["#777c89", "#898e9a", "#686d7a"], low: ["#c9d2de", "#dbe2ec", "#aeb8c6"] },
} satisfies Record<string, Looks>;

/** Real mountains, standing where you would see them from each stop. */
function* peaks() {
  const group = new THREE.Group();
  // Mountain air is clear: haze hides the big peaks less than the valley.
  // Far off they fade out, as haze alone would leave flat cut-outs on the sky.
  const stone = (gone: number) => {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, transparent: true });
    fadeIntoSky(material, 0.42, gone);
    return material;
  };
  const near = stone(720);
  // Nanga Parbat can be seen from the very start of the road.
  const far = stone(1000);

  /** `turn` in degrees, positive facing left. `size` and `tall` are metres here to a real km. */
  const massif = (name: keyof typeof blocks, look: keyof typeof looks, x: number, z: number, turn: number, size: number, tall: number, floor = 0.12, clear = 60) => {
    const { wide, deep, low, high, data } = blocks[name];
    const { snow, rock, low: scree, steep = 0.85 } = looks[look] as Looks;
    const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
    const crowd = name === "nanga" ? 26 : 0;
    const yaw = THREE.MathUtils.degToRad(turn);
    const ground = roadY(z);
    const points = Array.from(bytes, (byte, i) => {
      const u = (i % COLUMNS) / (COLUMNS - 1);
      const v = Math.floor(i / COLUMNS) / (ROWS - 1);
      const across = (u - 0.5) * wide * size;
      const away = (v - 0.5) * deep * size;
      const px = x + Math.cos(yaw) * across - Math.sin(yaw) * away;
      const pz = z - Math.sin(yaw) * across - Math.cos(yaw) * away;
      // Run the edges into the ground, and keep every road clear.
      const other = otherRoad(pz);
      // Nanga Parbat reaches as far as the first fork, and stands back from it.
      const near = Math.min(Math.abs(px - roadX(pz)), other === null ? Infinity : Math.abs(px - roadX(pz) - other));
      const fade = smooth(0, 0.14, u) * smooth(1, 0.86, u) * smooth(0, 0.12, v) * smooth(1, 0.94, v) * smooth(clear, clear * 2.6, near - crowd * smooth(-470, -540, pz));
      // Elevation data smooths off the needles that make the Passu Cones.
      const needles = look === "cones" ? 0.72 + 0.62 * Math.abs(noise(u * 19, v * 7) * 2 - 1) : 1;
      const share = (byte / 255) * needles;
      const spot = new THREE.Vector3(px, lerp(Math.min(ground, roadY(pz)), ground, fade) - 14 + Math.max(0, share - floor) * ((high - low) / 1000) * tall * fade + fade * 10, pz);
      return { spot, metres: low + (byte / 255) * (high - low) };
    });
    const positions: number[] = [];
    const colours: number[] = [];
    const next = random(name.length * 31 + Math.round(-z));
    const colour = new THREE.Color();
    const normal = new THREE.Vector3();
    const one = new THREE.Vector3();
    const face = (...corners: (typeof points)[number][]) => {
      const [a, b, c] = corners;
      normal.crossVectors(b.spot.clone().sub(a.spot), one.copy(c.spot).sub(a.spot)).normalize();
      const metres = (a.metres + b.metres + c.metres) / 3;
      const pick = Math.floor(next() * 3);
      // Snow stays off the steepest faces until high up. Heights are stretched
      // for effect, so judge the slope as it really is.
      const slope = Math.sqrt(1 / Math.max(0.02, normal.y) ** 2 - 1) / (tall / size);
      const line = snow + (next() - 0.5) * 420 + clamp((slope - steep) / 0.8) * 1500;
      if (metres > line) colour.set(["#f4f7fc", "#e9eff8", "#fbfcff"][pick]);
      else colour.set((metres > low + (high - low) * 0.3 || slope > 1 ? rock : scree)[pick]);
      for (const { spot } of corners) {
        positions.push(spot.x, spot.y, spot.z);
        colours.push(colour.r, colour.g, colour.b);
      }
    };
    for (let row = 0; row < ROWS - 1; row++) {
      for (let i = 0; i < COLUMNS - 1; i++) {
        const n = row * COLUMNS + i;
        const [a, b, c, d] = [points[n], points[n + 1], points[n + COLUMNS], points[n + COLUMNS + 1]];
        if ((row + i) % 2) {
          face(a, b, c);
          face(b, d, c);
        } else {
          face(a, b, d);
          face(a, d, c);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    group.add(new THREE.Mesh(geometry, name === "nanga" ? far : near));
  };
  type View = [name: keyof typeof blocks, look: keyof typeof looks, along: number, offset: number, turn: number, size: number, tall: number, floor?: number, clear?: number];
  const seen = (id: string, list: View[]) => {
    const stop = stopAt(id);
    if (stop === undefined) return;
    for (const [name, look, along, offset, ...rest] of list) {
      // What can be seen from a fork must not move when a road is picked.
      const z = forks.some((fork) => stop >= fork.z && stop < fork.z + 300) ? stop : stop + along;
      massif(name, look, centre(z) + offset, stop + along, ...rest);
    }
  };

  const north = stopAt("hunza") !== undefined;
  seen("fairy-meadows", [["nanga", "forest", -330, -215, 24, 25, 68, 0.08, 44]]);
  yield;
  // Where the Himalaya, Karakoram and Hindu Kush meet.
  seen("fork", [["haramosh", "high", -225, 335, -34, 15, 46], ["rakaposhi", "high", -225, -345, 34, 19, 46]]);
  yield;
  seen("hunza", [["rakaposhi", "high", -290, 265, -38, 22, 46, 0.1], ["ultar", "high", -190, -300, 40, 18, 38]]);
  yield;
  seen("passu", [["tupopdan", "cones", -265, -125, 14, 25, 74, 0.1, 30], ["khunjerab", "dry", -200, 290, -35, 16, 60]]);
  yield;
  seen("khunjerab", [["khunjerab", "pass", -290, -270, 28, 18, 62], ["khunjerab", "pass", -210, 300, -45, 16, 60]]);
  yield;
  seen("basho", [["basho", "high", -200, 300, -45, 16, 62], ["kachura", "forest", -220, -300, 35, 15, 50]]);
  yield;
  seen("kachura", [["kachura", "dry", -200, -310, 46, 17, 56], ["skarduSouth", "dry", -260, 310, -30, 14, 50]]);
  yield;
  seen("chunda", [["skarduNorth", "dry", -230, 335, -42, 16, 54], ["skarduSouth", "dry", -240, -335, 42, 15, 46]]);
  yield;
  // On a clear day Nanga Parbat stands over Sheosar Lake.
  seen("deosai", [["nanga", "high", -350, 215, -20, 17, 34], ["skarduSouth", "dry", -260, -350, 40, 15, 26]]);
  yield;
  seen("sarfaranga", [["shigar", "high", -400, -150, 16, 17, 50], ["skarduNorth", "dry", -230, 350, -42, 15, 48]]);
  yield;
  seen("shigar", [["shigar", "high", -330, 230, -26, 18, 54], ["kharmang", "dry", -230, -335, 42, 15, 48]]);
  yield;
  seen("airport", [["skarduSouth", "dry", -190, 350, -48, 16, 58], ["skarduNorth", "dry", -260, -340, 35, 15, 52]]);
  yield;
  seen("skardu", [["skarduNorth", "dry", -200, -340, 48, 16, 56], ["kharmang", "dry", -260, 320, -32, 16, 52]]);
  yield;
  seen("fork-two", [["kharmang", "dry", -225, 335, -34, 16, 56], ["basho", "dry", -225, -340, 34, 16, 56]]);
  yield;
  // Masherbrum, across the Shyok.
  seen("khaplu", [["masherbrum", "high", -470, -225, 15, 23, 54, 0.1, 95], ["kharmang", "dry", -230, 320, -42, 15, 50]]);
  yield;
  seen("kharmang", [["basho", "dry", -260, -310, 32, 16, 56], ["kharmang", "dry", -300, 330, -34, 16, 56]]);
  yield;
  // Beyond the last stop, for the final shot.
  const last = centre(FINISH);
  massif(north ? "khunjerab" : "haramosh", north ? "pass" : "high", last - 60, END - 860, 0, 24, 74);
  yield;
  massif(north ? "tupopdan" : "masherbrum", "high", last + 330, END - 520, -30, north ? 26 : 23, north ? 62 : 50);
  yield;
  return group;
}

function* buildings(fonts: Fonts, stones: Stone[]) {
  const group = new THREE.Group();
  const windows: THREE.MeshStandardMaterial[] = [];
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const place = (z: number, offset: number, lift = 0) => {
    const spot = new THREE.Group();
    spot.position.set(roadX(z) + offset, landHeight(offset, z) + lift, z);
    group.add(spot);
    return spot;
  };

  const walls = ["#d8c4a3", "#c9b08a", "#e3d3b6"].map((colour) => flat(colour));
  const timber = flat("#5b4130");
  const glow = new THREE.MeshStandardMaterial({ color: "#3a2f28", emissive: "#ffb347", emissiveIntensity: 0 });
  windows.push(glow);
  const still = new THREE.MeshStandardMaterial({ color: "#4d93bd", roughness: 0.08, metalness: 0.35 });

  /** Flat-roofed houses stepping up the hillside. */
  const village = (from: number, length: number, count: number, near: number, seed: number) => {
    const next = random(seed);
    for (let i = 0; i < count; i++) {
      const side = i % 3 ? 1 : -1;
      const spot = [from - next() * length, side * (near + next() * 32)] as const;
      if (bedAt(spot[1] - 5, spot[0]) || bedAt(spot[1] + 5, spot[0])) continue;
      const house = place(...spot, -0.4);
      const w = 3.6 + next() * 2.6;
      const h = 2.6 + next() * 1.8;
      add(house, box(w, h, w * 0.85), walls[i % 3], 0, h / 2, 0);
      add(house, box(w + 0.5, 0.22, w * 0.85 + 0.5), timber, 0, h, 0);
      for (const x of [-0.24, 0.24]) add(house, box(0.62, 0.72, 0.1), glow, x * w, h * 0.55, w * 0.43);
      house.rotation.y = (next() - 0.5) * 0.7 - side * 0.35;
    }
  };
  /** A log cabin with a pitched roof. */
  const cabin = (z: number, offset: number, colour: string, roofColour: string, turn = 0) => {
    const hut = place(z, offset, -0.2);
    add(hut, box(5, 2.6, 4), flat(colour), 0, 1.3, 0);
    const roof = add(hut, new THREE.CylinderGeometry(0.01, 3.4, 2, 4).rotateY(Math.PI / 4), flat(roofColour), 0, 3.5, 0);
    roof.scale.set(1.15, 1, 0.95);
    add(hut, box(0.8, 0.9, 0.1), glow, 1.2, 1.5, 2.03);
    hut.rotation.y = turn;
  };

  const hunza = stopAt("hunza");
  if (hunza !== undefined) {
    village(hunza + 78, 150, 26, 24, 77);
    const fort = place(hunza - 62, 60, -1);
    add(fort, box(15, 9, 10), walls[2], 0, 4.5, 0);
    add(fort, box(9, 6, 8), walls[0], -1.5, 11.5, 0);
    add(fort, box(3.6, 5, 3.6), walls[2], 4.8, 11, 1.5);
    add(fort, box(10, 0.4, 9), timber, -1.5, 14.6, 0);
    add(fort, box(16, 0.4, 11), timber, 0, 9.1, 0);
    for (let i = 0; i < 6; i++) add(fort, box(1, 1.4, 0.2), glow, -6 + i * 2.4, 6, 5.05);
    for (let i = 0; i < 3; i++) add(fort, box(1.1, 1.6, 0.2), glow, -4.2 + i * 2.6, 12, 4.05);
  }

  yield;
  // Fairy Meadows: tents, log cabins and the pond.
  const meadow = stopAt("fairy-meadows");
  if (meadow !== undefined) {
    const tent = new THREE.ConeGeometry(2, 2.3, 4).rotateY(Math.PI / 4);
    ["#ffc21a", "#d9482b", "#ffc21a", "#2f7fb5"].forEach((colour, i) => {
      add(place(meadow - 15 - i * 11, -(17 + (i % 2) * 7)), tent, flat(colour), 0, 1.1, 0);
    });
    for (let i = 0; i < 3; i++) cabin(meadow - 18 - i * 17, -(42 + i * 3), "#7a5232", "#4c3423");
    const pond = new THREE.Mesh(new THREE.CircleGeometry(9, 20).rotateX(-Math.PI / 2), still);
    pond.position.set(roadX(meadow - 42) - 29, landHeight(-29, meadow - 42) + 0.75, meadow - 42);
    group.add(pond);
  }

  yield;
  // Basho: herders' huts at the top of the jeep track.
  const basho = stopAt("basho");
  if (basho !== undefined) {
    ([[-12, 24], [-24, 38], [-34, 26], [-46, 44], [4, 46]] as const).forEach(([along, offset], i) =>
      cabin(basho + along, offset, i % 2 ? "#8a6a48" : "#7a5a3b", "#5d4a38", -0.3 - i * 0.12),
    );
  }

  yield;
  // Kachura: the lake, and Shangrila's red roofs along its shore.
  if (stopAt("kachura") !== undefined) {
    for (const other of lakes.slice(1)) {
      const mere = new THREE.Mesh(new THREE.CircleGeometry(other.radius * 1.16, 40).rotateX(-Math.PI / 2), still);
      mere.position.set(roadX(other.z) + other.offset, landHeight(other.offset, other.z) + 1.5, other.z);
      group.add(mere);
    }
    const lake = lakes[0];
    const x = roadX(lake.z) + lake.offset;
    const y = landHeight(lake.offset, lake.z) + 1.5;
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(lake.radius * 1.16, 40).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: "#1f9c97", roughness: 0.12, metalness: 0.3 }),
    );
    water.position.set(x, y, lake.z);
    group.add(water);
    const red = flat("#c8352b");
    const cream = flat("#f3ead8");
    /** A cottage whose red roof turns up at the corners. */
    const cottage = (px: number, py: number, pz: number, size: number, turn: number, tiers = 1) => {
      const house = new THREE.Group();
      house.position.set(px, py, pz);
      house.rotation.y = turn;
      house.scale.setScalar(size);
      group.add(house);
      for (let tier = 0; tier < tiers; tier++) {
        const width = 1 - tier * 0.28;
        const base = tier * 4.1;
        add(house, box(5.4 * width, 2.7, 4.6 * width), cream, 0, base + 1.35, 0);
        for (const side of [-1, 1]) add(house, box(0.9 * width, 1.1, 0.1), glow, side * 1.4 * width, base + 1.5, 2.33 * width);
        const eaves = add(house, new THREE.CylinderGeometry(2.6 * width, 5.2 * width, 0.9, 4).rotateY(Math.PI / 4), red, 0, base + 3.1, 0);
        eaves.scale.z = 0.9;
        const roof = add(house, new THREE.CylinderGeometry(0.05, 2.9 * width, 1.5, 4).rotateY(Math.PI / 4), red, 0, base + 4.2, 0);
        roof.scale.z = 0.9;
      }
    };
    for (let i = 0; i < 9; i++) {
      const angle = 1.75 + i * 0.36;
      const reach = lake.radius * 1.36;
      const px = x + Math.cos(angle) * reach * -1 * Math.sign(Math.cos(1.75));
      const pz = lake.z - Math.sin(angle) * reach;
      cottage(px, heightAt(px, pz) - 0.2, pz, 1.15, Math.atan2(x - px, lake.z - pz));
    }
    // The pavilion on its island.
    const island = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 7.6, 1.6, 12), flat("#8fa04a"));
    island.position.set(x - 4, y + 0.1, lake.z - 6);
    group.add(island);
    cottage(x - 4, y + 0.8, lake.z - 6, 1.25, 0.5, 2);
  }

  yield;
  // Skardu airport, on the open valley floor.
  let plane: THREE.Group | undefined;
  let runway = { x: 0, y: 0, z: 0 };
  const airport = stopAt("airport");
  if (airport !== undefined) {
    const x = centre(airport) + 66;
    const y = roadY(airport) + 0.45;
    runway = { x, y, z: airport };
    const slab = (w: number, d: number, px: number, pz: number, colour: string, lift = 0) => {
      const mesh = add(group, box(w, 0.5, d), flat(colour), px, y - 0.25 + lift, pz);
      mesh.castShadow = false;
    };
    slab(17, 320, x, airport - 25, "#46484c");
    slab(26, 44, x + 20, airport - 48, "#5a5c60");
    for (let i = 0; i < 17; i++) slab(0.5, 8, x, airport + 120 - i * 18, "#f3f3ef", 0.03);
    for (const end of [128, -178]) for (let i = 0; i < 6; i++) slab(1.1, 9, x - 6 + i * 2.4, airport + end, "#f3f3ef", 0.03);
    const hall = new THREE.Group();
    hall.position.set(x + 33, y, airport - 50);
    hall.rotation.y = -Math.PI / 2;
    group.add(hall);
    add(hall, box(34, 6, 11), flat("#efe9dc"), 0, 3, 0);
    add(hall, box(36, 0.7, 13), flat("#075c36"), 0, 6.3, 0);
    for (let i = 0; i < 9; i++) add(hall, box(2.6, 2.6, 0.2), glow, -14 + i * 3.5, 2.9, 5.55);
    const tower = new THREE.Group();
    tower.position.set(x + 30, y, airport - 78);
    group.add(tower);
    add(tower, box(4, 15, 4), flat("#e6dfd0"), 0, 7.5, 0);
    add(tower, new THREE.CylinderGeometry(4, 3, 3.2, 8), flat("#35505f"), 0, 16.5, 0);
    add(tower, new THREE.CylinderGeometry(4.4, 4.4, 0.5, 8), flat("#efe9dc"), 0, 18.3, 0);

    plane = new THREE.Group();
    plane.scale.setScalar(1.25);
    const body = flat("#f7f7f4");
    const green = flat("#0b7a45");
    add(plane, new THREE.CylinderGeometry(1.35, 1.35, 15, 10).rotateX(Math.PI / 2), body, 0, 0, 0);
    add(plane, new THREE.SphereGeometry(1.35, 10, 8).scale(1, 1, 1.7), body, 0, 0, -7.5);
    add(plane, new THREE.CylinderGeometry(0.35, 1.35, 4.6, 10).rotateX(Math.PI / 2).translate(0, 0.35, 0), body, 0, 0, 9.7);
    for (const side of [-1, 1]) {
      const wing = add(plane, box(9, 0.28, 2.7), body, side * 5, -0.4, 0.8);
      wing.rotation.set(0, side * -0.42, side * 0.07);
      const flap = add(plane, box(3.4, 0.2, 1.4), body, side * 2, 0.7, 10.4);
      flap.rotation.y = side * -0.4;
      add(plane, new THREE.CylinderGeometry(0.62, 0.55, 2.4, 9).rotateX(Math.PI / 2), green, side * 3.7, -1.15, -0.6);
    }
    const fin = add(plane, box(0.24, 3.6, 2.4), green, 0, 2.5, 10.4);
    fin.rotation.x = 0.42;
    group.add(plane);
  }

  yield;
  // Skardu: the town, and Kharpocho fort on its rock.
  const skardu = stopAt("skardu");
  if (skardu !== undefined) {
    village(skardu - 60, 70, 20, 30, 78);
    const rock = place(skardu - 74, -64, -3);
    const crag = add(rock, new THREE.IcosahedronGeometry(1, 1).scale(21, 22, 16), flat("#8d7b69"), 0, 2, 0);
    crag.receiveShadow = true;
    add(rock, box(15, 5, 7), walls[1], 0, 25, 0);
    for (const side of [-1, 1]) add(rock, box(4, 8, 5), walls[0], side * 7, 26, 0);
    add(rock, box(6, 4, 5), walls[2], 0, 29, 0);
    for (let i = 0; i < 4; i++) add(rock, box(0.8, 1.1, 0.2), glow, -4.5 + i * 3, 25.6, 3.55);
  }

  yield;
  const chunda = stopAt("chunda");
  if (chunda !== undefined) village(chunda + 10, 130, 26, 18, 81);

  // Sarfaranga: jeeps on the dunes, as at the rally, and a camp.
  const sarfaranga = stopAt("sarfaranga");
  if (sarfaranga !== undefined) {
    const dark = flat("#1d1e20");
    ([[-34, -15, "#d9482b", 0.5], [-52, -30, "#2f7fb5", 0.2], [-76, -20, "#f3f3ef", 0.75]] as const).forEach(([along, offset, colour, turn]) => {
      const jeep = place(sarfaranga + along, offset, 0.1);
      jeep.rotation.y = turn;
      jeep.scale.setScalar(1.2);
      add(jeep, box(2, 0.8, 4.2), flat(colour), 0, 1.05, 0);
      add(jeep, box(1.8, 0.85, 1.9), dark, 0, 1.85, 0.4);
      add(jeep, box(1.7, 0.12, 1.8), flat(colour), 0, 2.33, 0.4);
      for (const x of [-0.95, 0.95]) for (const z of [-1.35, 1.35]) {
        add(jeep, new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10).rotateZ(Math.PI / 2), dark, x, 0.55, z);
      }
      add(jeep, box(0.05, 2.6, 0.05), dark, 0.8, 2.6, 2);
      add(jeep, box(0.05, 0.55, 0.9), flat("#ffc21a"), 0.8, 3.6, 2.45);
    });
    const tent = new THREE.ConeGeometry(2.6, 2.8, 4).rotateY(Math.PI / 4);
    ["#ffc21a", "#d9482b", "#f3f3ef", "#2f7fb5"].forEach((colour, i) => {
      add(place(sarfaranga - 74 - i * 9, -(38 + (i % 2) * 9)), tent, flat(colour), 0, 1.3, 0);
    });
  }

  yield;
  // Shigar: the fort on its great boulder, Amburiq mosque and the village.
  const shigar = stopAt("shigar");
  if (shigar !== undefined) {
    village(shigar + 90, 130, 18, 28, 82);
    const carved = flat("#6b472c");
    const stone = flat("#b7a58c");
    const fort = place(shigar - 80, 34, -1);
    fort.rotation.y = -0.45;
    add(fort, new THREE.IcosahedronGeometry(1, 1).scale(15, 7, 11), flat("#8d7f70"), 0, 1.5, 0);
    add(fort, box(20, 8, 12), stone, 0, 10, 0);
    for (const y of [7.4, 9.6, 11.8, 14]) add(fort, box(20.5, 0.45, 12.5), carved, 0, y, 0);
    add(fort, box(9, 4.4, 9), flat("#e6d9c2"), -3.5, 16.2, 0);
    add(fort, box(10, 0.5, 10), carved, -3.5, 18.6, 0);
    add(fort, box(5, 3, 1.8), carved, 5, 12, 6.6);
    add(fort, box(4.2, 1.9, 0.3), glow, 5, 12.1, 7.55);
    for (const x of [-7.6, -4.6, -1.6]) add(fort, box(1.2, 1.7, 0.2), glow, x, 11, 6.1);
    for (const x of [-5.6, -1.6]) add(fort, box(1.2, 1.7, 0.2), glow, x, 16.2, 4.6);

    const mosque = place(shigar - 50, 20, -0.6);
    mosque.rotation.y = -0.4;
    add(mosque, box(8, 4.6, 8), flat("#eee4d0"), 0, 2.3, 0);
    for (const y of [1.6, 3.4, 4.8]) add(mosque, box(8.5, 0.4, 8.5), carved, 0, y, 0);
    add(mosque, new THREE.CylinderGeometry(0.4, 6.2, 2.4, 4).rotateY(Math.PI / 4), flat("#7d5a3c"), 0, 6.1, 0);
    add(mosque, new THREE.ConeGeometry(1.5, 3.8, 4).rotateY(Math.PI / 4), flat("#7d5a3c"), 0, 8.9, 0);
    for (const x of [-2.2, 2.2]) add(mosque, box(1, 1.6, 0.2), glow, x, 2.5, 4.1);
  }

  yield;
  // Kharmang: Manthokha waterfall, down a dark rock face.
  let falls: THREE.Texture | undefined;
  const kharmang = stopAt("kharmang");
  if (kharmang !== undefined) {
    village(kharmang + 100, 60, 9, 26, 79);
    const face = place(kharmang - 40, 40, -2);
    face.rotation.y = -0.62;
    const next = random(91);
    for (let i = 0; i < 15; i++) {
      const across = (i % 5) - 2;
      const row = Math.floor(i / 5);
      const slab = add(
        face,
        new THREE.IcosahedronGeometry(1, 1).scale(10 + next() * 4, 13 + next() * 4, 7 + next() * 3),
        flat(["#5f5a57", "#6d6762", "#544f4d"][i % 3]),
        across * 11 + (next() - 0.5) * 4,
        8 + row * 14 - Math.abs(across) * 3,
        -9 - row * 3 - (across ? 0 : 3),
      );
      slab.rotation.y = next() * 3;
    }
    falls = lettering(256, 1024, (context) => {
      const drop = random(17);
      for (let i = 0; i < 420; i++) {
        const across = 0.5 + (drop() - 0.5) * (0.35 + drop() * 0.65);
        context.globalAlpha = 0.25 + drop() * 0.6;
        context.fillStyle = drop() < 0.3 ? "#cfeaf5" : "#ffffff";
        context.fillRect(across * 256, drop() * 1024, 2 + drop() * 8, 60 + drop() * 260);
      }
    });
    falls.wrapT = THREE.RepeatWrapping;
    const spray = new THREE.MeshStandardMaterial({ map: falls, transparent: true, depthWrite: false, emissive: "#ffffff", emissiveMap: falls, emissiveIntensity: 0.35, side: THREE.DoubleSide });
    const water = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.4, 40, 12, 1, true, -1.2, 2.4), spray);
    water.position.set(0, 20, -2);
    face.add(water);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(12, 22).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#58b9c4", roughness: 0.15, metalness: 0.2 }));
    pool.position.set(0, 2.9, 7);
    face.add(pool);
    const foam = new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, roughness: 1, flatShading: true });
    for (let i = 0; i < 9; i++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + next() * 1.3, 1), foam);
      puff.position.set((next() - 0.5) * 9, 3, 2 + next() * 3.4);
      puff.scale.y = 0.55;
      face.add(puff);
    }
  }

  yield;
  // Khaplu: the palace, with its carved wooden balconies, and Chaqchan mosque.
  const khaplu = stopAt("khaplu");
  if (khaplu !== undefined) {
    village(khaplu + 100, 150, 22, 28, 80);
    const white = flat("#f0e8d8");
    const carved = flat("#6b472c");
    const palace = place(khaplu - 56, 33, -1);
    palace.rotation.y = -0.5;
    add(palace, box(30, 4, 17), flat("#a5937d"), 0, 1.4, 0);
    add(palace, box(25, 12, 13), white, 0, 9, 0);
    for (const y of [6.6, 10.4, 14.2]) add(palace, box(25.5, 0.55, 13.5), carved, 0, y, 0);
    add(palace, box(26.6, 0.6, 14.6), carved, 0, 15.3, 0);
    for (let tier = 0; tier < 4; tier++) {
      const w = 6.4 - tier * 0.35;
      add(palace, box(w, 0.4, 2.8), carved, 0, 4.7 + tier * 3.4, 7.6);
      add(palace, box(w - 0.7, 2.5, 1.9), glow, 0, 6.3 + tier * 3.4, 7.2);
      for (const x of [-0.5, -0.17, 0.17, 0.5]) add(palace, box(0.34, 3, 0.34), carved, x * (w - 0.5), 6.3 + tier * 3.4, 8.6);
    }
    add(palace, box(7.6, 0.5, 4.4), carved, 0, 18.4, 7);
    for (const x of [-10, -7, 7, 10]) for (const y of [8.4, 12.3]) add(palace, box(1.4, 1.9, 0.2), glow, x, y, 6.6);

    const mosque = place(khaplu - 24, 30, -0.6);
    mosque.rotation.y = -0.4;
    add(mosque, box(10, 6, 10), white, 0, 3, 0);
    for (const y of [2.2, 4.4, 6.2]) add(mosque, box(10.5, 0.45, 10.5), carved, 0, y, 0);
    add(mosque, new THREE.CylinderGeometry(0.4, 7.6, 3.2, 4).rotateY(Math.PI / 4), flat("#7d5a3c"), 0, 8, 0);
    add(mosque, box(2.2, 2, 2.2), carved, 0, 10.2, 0);
    add(mosque, new THREE.ConeGeometry(2, 4.4, 4).rotateY(Math.PI / 4), flat("#7d5a3c"), 0, 13.3, 0);
    for (const x of [-3, 0, 3]) add(mosque, box(1.3, 2, 0.2), glow, x, 3.3, 5.1);
  }

  yield;
  // A gantry over each fork, naming both roads.
  const boards: Record<number, [string, string]> = { 0: ["HUNZA", "SKARDU"], 1: ["KHAPLU", "KHARMANG"] };
  forks.forEach((fork, i) => {
    const z = fork.z - 22;
    const gantry = new THREE.Group();
    gantry.position.set(roadX(z) + (otherRoad(z) ?? 0) / 2, roadY(z), z);
    gantry.rotation.y = headingAt(fork.z);
    group.add(gantry);
    const steel = flat("#8f979e");
    for (const side of [-1, 1]) add(gantry, box(0.5, 10.5, 0.5), steel, side * 11.5, 5, 0);
    add(gantry, box(23.5, 0.5, 0.5), steel, 0, 10, 0);
    boards[i].forEach((word, right) => {
      const map = lettering(1024, 320, (context) => {
        context.fillStyle = "#075c36";
        context.fillRect(0, 0, 1024, 320);
        context.strokeStyle = "#fff";
        context.lineWidth = 12;
        context.strokeRect(18, 18, 988, 284);
        context.fillStyle = "#fff";
        context.textAlign = "center";
        context.textBaseline = "middle";
        // Shrink long names until they clear the arrow.
        context.font = `900 160px ${fonts.sans}`;
        const fit = Math.min(1, 690 / context.measureText(word).width);
        context.font = `900 ${Math.floor(160 * fit)}px ${fonts.sans}`;
        context.fillText(word, right ? 412 : 612, 174);
        context.save();
        context.translate(right ? 900 : 124, 160);
        context.rotate(right ? 0.8 : -0.8);
        context.beginPath();
        for (const [px, py] of [[0, -84], [66, -10], [26, -10], [26, 84], [-26, 84], [-26, -10], [-66, -10]]) context.lineTo(px, py);
        context.fill();
        context.restore();
      });
      add(gantry, new THREE.PlaneGeometry(10.6, 3.3), new THREE.MeshStandardMaterial({ map, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.12 }), right ? 5.6 : -5.6, 9.6, 0.4);
    });
  });

  yield;
  // The river, and a suspension bridge to carry the road over it.
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(560, 62, 90, 6).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#3cc4d0", roughness: 0.55, flatShading: true }),
  );
  yield;
  // And the river that keeps the road company, silty in the Indus gorge.
  const running = (from: number, to: number, colour: string) => {
    const bank = (side: number) => (z: number) => {
      const { offset, width } = streamAt(z);
      return offset + side * (width ? width / 2 + 5 : 0);
    };
    const mesh = new THREE.Mesh(strip(from, to, bank(-1), bank(1), -3.5, roadX, 5), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.32, metalness: 0.1 }));
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  running(-34, -188, "#8a9d96");
  if (stopAt("hunza") !== undefined) running(-1050, -1625, "#57b4bb");
  else {
    running(-1865, -2440, "#6fa9b0");
    running(-2745, -3010, "#6fa9b0");
    running(-3910, FINISH - 260, stopAt("khaplu") === undefined ? "#6fa9b0" : "#86aaa9");
  }
  water.position.set(roadX(RIVER), roadY(RIVER) - 7.6, RIVER);
  group.add(water);
  const concrete = flat("#d9d2c4");
  const red = flat("#b5402a");
  for (const z of [RIVER + 27, RIVER - 27]) {
    for (const side of [-1, 1]) {
      const tower = new THREE.Group();
      tower.position.set(roadX(z) + side * 6.1, roadY(z), z);
      group.add(tower);
      add(tower, box(1, 26, 1.3), red, 0, 2.5, 0);
    }
    const beam = new THREE.Group();
    beam.position.set(roadX(z), roadY(z), z);
    group.add(beam);
    add(beam, box(13.2, 1, 1.1), red, 0, 14.6, 0);
    add(beam, box(13.2, 0.7, 1), red, 0, 11, 0);
  }
  const deck = strip(RIVER + 30, RIVER - 30, () => -6, () => 6, -0.35);
  group.add(new THREE.Mesh(deck, concrete));
  const cable = new THREE.LineBasicMaterial({ color: "#3b2b26" });
  for (const side of [-1, 1]) {
    const line: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const z = RIVER + 52 - (104 * i) / 40;
      const from = Math.abs(z - RIVER);
      const sag = from < 27 ? 4 + 11 * (from / 27) ** 2 : 15 - ((from - 27) / 25) * 15;
      const top = new THREE.Vector3(roadX(z) + side * 6.1, roadY(z) + sag, z);
      line.push(top);
      if (from < 27) {
        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([top, new THREE.Vector3(top.x, roadY(z), z)]),
            cable,
          ),
        );
      }
    }
    const rope = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 60, 0.13, 5);
    group.add(new THREE.Mesh(rope, flat("#3b2b26")));
    const rail = strip(RIVER + 28, RIVER - 28, () => side * 5.7 - 0.12, () => side * 5.7 + 0.12, 0.95);
    group.add(new THREE.Mesh(rail, concrete));
  }

  yield;
  // Khunjerab: the border gate.
  let sign: THREE.MeshStandardMaterial | undefined;
  const khunjerab = stopAt("khunjerab");
  if (khunjerab !== undefined) {
    const gate = new THREE.Group();
    gate.position.set(roadX(khunjerab - 58), roadY(khunjerab - 58), khunjerab - 58);
    group.add(gate);
    const stone = flat("#cfd3da");
    for (const side of [-1, 1]) {
      add(gate, box(4.4, 17, 5), stone, side * 9.4, 8.5, 0);
      add(gate, box(5.2, 0.9, 5.8), stone, side * 9.4, 17.2, 0);
      for (let i = 0; i < 4; i++) add(gate, box(1.1, 1.5, 0.2), glow, side * 9.4, 3.4 + i * 3.4, 2.55);
    }
    add(gate, box(23.4, 4.4, 4.4), stone, 0, 14.4, 0);
    const banner = add(gate, new THREE.PlaneGeometry(13.6, 3), new THREE.MeshStandardMaterial({
      map: lettering(1088, 240, (context) => {
        context.fillStyle = "#075c36";
        context.fillRect(0, 0, 1088, 240);
        context.strokeStyle = "#fff";
        context.lineWidth = 8;
        context.strokeRect(14, 14, 1060, 212);
        context.fillStyle = "#fff";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = `900 104px ${fonts.sans}`;
        context.fillText("KHUNJERAB PASS", 544, 130);
      }),
      emissive: "#ffffff",
      emissiveIntensity: 0,
    }), 0, 14.4, 2.24);
    sign = banner.material as THREE.MeshStandardMaterial;
    sign.emissiveMap = sign.map;
  }

  yield;
  // A milestone at every stop, white with a yellow cap.
  stones.forEach((place_) => {
    const biome = biomes.find((item) => item.id === place_.id);
    if (!biome) return;
    const z = biome.z - 13;
    for (const side of [-1, 1]) {
      const stoneGroup = new THREE.Group();
      stoneGroup.position.set(roadX(z) + side * 7.4, landHeight(side * 7.4, z) - 0.1, z);
      group.add(stoneGroup);
      const shape = new THREE.Shape();
      shape.moveTo(-0.8, 0).lineTo(-0.8, 1.6).absarc(0, 1.6, 0.8, Math.PI, 0, true).lineTo(0.8, 0);
      add(stoneGroup, new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false }), flat("#f4f4f0"), 0, 0, -0.25);
      add(
        stoneGroup,
        new THREE.PlaneGeometry(1.6, 2.4),
        new THREE.MeshStandardMaterial({
          transparent: true,
          map: lettering(256, 384, (context) => {
            context.beginPath();
            context.arc(128, 128, 126, Math.PI, 0);
            context.lineTo(254, 150);
            context.lineTo(2, 150);
            context.fillStyle = "#ffc21a";
            context.fill();
            context.fillStyle = "#1d1e20";
            context.textAlign = "center";
            context.direction = "rtl";
            context.font = `700 46px ${fonts.urdu}`;
            context.fillText(place_.urdu, 128, 112);
            context.direction = "ltr";
            context.font = `900 76px ${fonts.sans}`;
            context.fillText(place_.metres, 128, 262);
            context.font = `700 40px ${fonts.sans}`;
            context.fillText("m", 128, 318);
          }),
        }),
        0,
        1.2,
        0.27,
      );
    }
  });

  /** The plane takes off beside the car, and the waterfall falls. */
  const move = (z: number, clock: number) => {
    if (falls) falls.offset.y = (clock * 0.42) % 1;
    if (plane) {
      const run = smooth(runway.z + 95, runway.z - 95, z);
      const climb = smooth(0.42, 1.15, run) * 1.35;
      plane.position.set(runway.x, runway.y + 2.6 + climb * 62, runway.z + 88 - run * 330);
      plane.rotation.x = Math.min(0.24, climb * 1.2);
      plane.visible = Math.abs(z - runway.z) < 420;
    }
  };
  return { group, water, windows, sign, move };
}

/** Soft cloud banks caught on the peaks, as in the hero photograph. */
function clouds() {
  const texture = lettering(256, 256, (context) => {
    const next = random(9);
    for (let i = 0; i < 26; i++) {
      const angle = next() * Math.PI * 2;
      const reach = next() ** 0.7 * 74;
      const x = 128 + Math.cos(angle) * reach;
      const y = 138 + Math.sin(angle) * reach * 0.55;
      const r = 24 + next() * 34;
      const puff = context.createRadialGradient(x, y, 0, x, y, r);
      puff.addColorStop(0, "rgba(255,255,255,.42)");
      puff.addColorStop(1, "rgba(255,255,255,0)");
      context.fillStyle = puff;
      context.fillRect(0, 0, 256, 256);
    }
  });
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0.9 });
  const group = new THREE.Group();
  const next = random(21);
  const count = Math.round((-120 - FINISH) / 34);
  for (let i = 0; i < count; i++) {
    const z = -120 - i * 34;
    const side = i % 2 ? 1 : -1;
    const sprite = new THREE.Sprite(material);
    const size = 70 + next() * 85;
    sprite.scale.set(size * 1.7, size * 0.8, 1);
    sprite.position.set(side * (105 + next() * 120), roadY(z) + 78 + next() * 52, z);
    sprite.userData.from = sprite.position.x;
    sprite.userData.drift = 0.6 + next();
    group.add(sprite);
  }
  return { group, material };
}

/** Builds a world a little at a time: each step is short enough to fit in a frame. */
export function* buildWorld(fonts: Fonts, stones: Stone[]) {
  const group = new THREE.Group();
  const built = yield* buildings(fonts, stones);
  yield;
  const sky = clouds();
  group.add(road(fonts), built.group, sky.group);
  yield;
  for (const part of [land, plants, animals, peaks]) group.add(yield* part());
  group.traverse((item) => {
    const { material } = item as THREE.Mesh;
    if (material instanceof THREE.MeshStandardMaterial && !material.transparent) fadeIntoSky(material);
  });
  return {
    group,
    water: built.water,
    windows: built.windows,
    sign: built.sign,
    move: built.move,
    clouds: sky,
  };
}

export type World = ReturnType<typeof buildWorld> extends Generator<unknown, infer Made> ? Made : never;

/** All the steps at once. */
export function createWorld(fonts: Fonts, stones: Stone[]): World {
  const steps = buildWorld(fonts, stones);
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}
