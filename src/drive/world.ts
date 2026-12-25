import * as THREE from "three";
import { inShot } from "./view";
import {
  FINISH,
  RIVER,
  START,
  biomeAt,
  biomes,
  landHeight,
  noise,
  random,
  riverAt,
  roadHalf,
  roadX,
  roadY,
  smooth,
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

function land() {
  // Columns follow the road and are packed close to it.
  const sides = 34;
  const offsets: ((z: number) => number)[] = [];
  for (let i = -sides; i <= sides; i++) {
    const t = Math.abs(i) / sides;
    const reach = t * 30 + t ** 2.2 * 275;
    offsets.push((z) =>
      Math.sign(i) * (i === 0 ? 0 : reach + smooth(0, 0.2, t) * (roadHalf(z) - 5)),
    );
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
    const offset = offsets[column](z);
    return { x: roadX(z) + offset, y: landHeight(offset, z), z, offset };
  };
  type Corner = ReturnType<typeof point>;

  const chunk = 56;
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
        const dune = biome.id === "skardu" && height < 22 && Math.abs(offset) < 95;
        const steep = !dune && normal.y < (biome.id === "hunza" ? 0.55 : 0.72);
        const high = height > 30 + patch * 20;
        out.copy(named(steep || high ? biome.rock[pick] : biome.ground[pick]));
        const line = biome.snow + (patch - 0.5) * 34;
        if (height > line && normal.y > 0.5) out.set("#f3f7fd");
        // Skardu: snow lies on the shaded faces of the dunes.
        if (biome.id === "skardu" && !steep && height < 24 && normal.z < -0.05 && Math.abs(offset) > 14) {
          out.set("#f4f3ef");
        }
        if (biome.id === "hunza" && height > 1 && height < 18 && normal.y > 0.9) {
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
  step = 2.5,
) {
  const positions: number[] = [];
  const index: number[] = [];
  const count = Math.max(1, Math.ceil((from - to) / step));
  for (let i = 0; i <= count; i++) {
    const z = from + ((to - from) * i) / count;
    const slope = (roadX(z - 0.5) - roadX(z + 0.5)) / -1;
    const length = Math.hypot(1, slope);
    for (const offset of [left(z), right(z)]) {
      positions.push(roadX(z) + offset / length, roadY(z) + lift, z - (offset * slope) / length);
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

  add(strip(START + 70, FINISH - 540, (z) => -roadHalf(z), roadHalf, 0.02), tarmac);
  for (const side of [-1, 1]) {
    add(
      strip(START + 70, FINISH - 540, (z) => side * (roadHalf(z) - 0.55) - 0.11, (z) => side * (roadHalf(z) - 0.55) + 0.11, 0.05),
      yellow,
    );
  }
  for (let z = -22; z > FINISH - 260; z -= 9) {
    add(strip(z, z - 4, () => -0.12, () => 0.12, 0.05), white);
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
    new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: words, transparent: true, roughness: 0.8 }),
  );
  paint.position.set(0, 0.06, 2);
  paint.receiveShadow = true;
  group.add(paint);
  return group;
}

/** Scatters copies of one shape, skipping any spot the test turns down. */
function scatter(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  seed: number,
  count: number,
  spot: (next: () => number) => { z: number; offset: number; size: number; sink?: number } | null,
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
    const found = spot(next);
    if (!found) continue;
    const { z, offset, size, sink = 0 } = found;
    if (Math.abs(offset) < roadHalf(z) + 2.5 || riverAt(offset, z) > 0.02) continue;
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

function plants() {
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
  const clearing = (z: number, offset: number) =>
    // The meadow itself stays open, so the mountain can be seen across it.
    z < -480 && z > -575 && offset < -5 && offset > -62;

  scatter(group, bare, 11, 150, between(-60, -370, 70));
  scatter(group, rock("#8b7f74"), 12, 170, between(-40, -390, 95));
  scatter(group, pine, 13, 1150, (next) => {
    const place = between(-385, -668, 105, 7)(next);
    if (clearing(place.z, place.offset)) return null;
    return { ...place, size: 0.8 + next() * 0.95, sink: 0.3 };
  });
  scatter(group, rock("#7d8076"), 14, 90, between(-390, -660, 70));
  scatter(group, blossom("#e07aa2", "#f7b3cb"), 15, 230, between(-672, -893, 52));
  scatter(group, blossom("#f0cfd6", "#fff6f4"), 16, 140, between(-672, -893, 52));
  scatter(group, poplar, 17, 170, between(-680, -893, 66, 10));
  scatter(group, rock("#94714f"), 18, 260, between(-955, -1210, 85));
  scatter(group, rock("#b39671"), 19, 130, between(-955, -1200, 60));
  scatter(group, rock("#7a8090"), 20, 200, between(-1215, -1760, 70));

  // Drifts and dark, snow-dusted boulders on the pass.
  scatter(group, join([[new THREE.IcosahedronGeometry(1, 1).scale(2.4, 0.6, 1.8), "#f4f8ff"]]), 21, 420, between(-1200, -1760, 60));
  return group;
}

function animals() {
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
  scatter(group, goat("#7a4524", "#f0e6da"), 31, 16, herd(-792, 60, 9, 26, 1, 1.25));
  scatter(group, goat("#2a2320", "#efe8dc"), 32, 12, herd(-760, 70, 9, 24, -1, 1.25));
  scatter(group, yak, 33, 7, herd(-1345, 55, 10, 24, -1, 1.35));
  scatter(group, yak, 34, 4, herd(-1300, 30, 12, 22, 1, 1.35));
  return group;
}

/** A jagged spire: a cone with its rings knocked out of true. */
function spire(radius: number, height: number, seed: number, rock: string[], snowFrom: number) {
  const next = random(seed);
  const sides = 11;
  const rings = 9;
  const points: THREE.Vector3[][] = [];
  const lobes = Array.from({ length: sides }, () => 0.72 + next() * 0.55);
  for (let ring = 0; ring <= rings; ring++) {
    const t = ring / rings;
    const reach = radius * (1 - t) ** 1.25;
    points.push(
      Array.from({ length: sides }, (_, i) => {
        const angle = ((i + (ring % 2) * 0.5) / sides) * Math.PI * 2;
        const wobble = lobes[i] * (0.82 + next() * 0.36);
        return new THREE.Vector3(
          Math.cos(angle) * reach * wobble,
          height * t + (ring && ring < rings ? (next() - 0.5) * height * 0.07 : 0),
          Math.sin(angle) * reach * wobble,
        );
      }),
    );
  }
  const positions: number[] = [];
  const colours: number[] = [];
  const colour = new THREE.Color();
  const normal = new THREE.Vector3();
  const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    normal.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    const y = (a.y + b.y + c.y) / 3 / height;
    colour.set(rock[Math.floor(next() * rock.length)]);
    if (y > snowFrom + (next() - 0.5) * 0.24) colour.set("#f4f7fc");
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z);
      colours.push(colour.r, colour.g, colour.b);
    }
  };
  for (let ring = 0; ring < rings; ring++) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      face(points[ring][i], points[ring + 1][i], points[ring][j]);
      face(points[ring][j], points[ring + 1][i], points[ring + 1][j]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }),
  );
  return mesh;
}

function peaks() {
  const group = new THREE.Group();
  const add = (x: number, z: number, y: number, radius: number, height: number, seed: number, rock: string[], snow: number) => {
    const mesh = spire(radius, height, seed, rock, snow);
    mesh.position.set(x, y, z);
    group.add(mesh);
  };
  const ice = ["#8b93a3", "#79818f", "#9aa2b1"];
  // Nanga Parbat across the meadow, and Rakaposhi over Hunza.
  add(-235, -885, 0, 150, 270, 41, ice, 0.22);
  add(-370, -800, 0, 150, 215, 42, ice, 0.26);
  add(270, -1120, 0, 140, 265, 43, ice, 0.24);
  // The Passu Cones, straight ahead where the road swings away.
  const cones = ["#a06c44", "#b57e52", "#8a5c3a", "#c2905f"];
  (
    [
      [-92, -1205, 48, 150],
      [-58, -1262, 40, 172],
      [-128, -1262, 46, 178],
      [78, -1238, 40, 138],
      [112, -1200, 46, 156],
      [140, -1268, 52, 185],
      [-165, -1190, 48, 140],
    ] as const
  ).forEach(([offset, z, radius, height], i) => {
    // Shoulder each one aside until the road passes clear of its foot.
    let x = roadX(z) + offset;
    for (let near = z - radius * 1.3; near < z + radius * 1.3; near += 6) {
      const clear = Math.sqrt(Math.max(0, (radius * 1.3) ** 2 - (near - z) ** 2)) + 16;
      x = offset < 0 ? Math.min(x, roadX(near) - clear) : Math.max(x, roadX(near) + clear);
    }
    add(x, z, 0, radius, height, 50 + i, cones, 0.78);
  });
  // Beyond the pass.
  add(-255, -1990, 40, 150, 235, 61, ice, 0.2);
  add(215, -2060, 40, 170, 290, 62, ice, 0.2);
  add(-120, -2330, 40, 190, 300, 64, ice, 0.2);
  add(330, -1800, 40, 130, 190, 65, ice, 0.2);
  // Far end of the first valley.
  add(190, -470, 0, 130, 170, 63, ice, 0.38);
  return group;
}

function buildings(fonts: Fonts, stones: Stone[]) {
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

  // Hunza: flat-roofed houses stepping up the terraces, and a fort on top.
  const walls = ["#d8c4a3", "#c9b08a", "#e3d3b6"].map((colour) => flat(colour));
  const timber = flat("#5b4130");
  const glow = new THREE.MeshStandardMaterial({ color: "#3a2f28", emissive: "#ffb347", emissiveIntensity: 0 });
  windows.push(glow);
  const next = random(77);
  for (let i = 0; i < 26; i++) {
    const side = i % 3 ? 1 : -1;
    const house = place(-722 - next() * 150, side * (24 + next() * 32), -0.4);
    const w = 3.6 + next() * 2.6;
    const h = 2.6 + next() * 1.8;
    add(house, box(w, h, w * 0.85), walls[i % 3], 0, h / 2, 0);
    add(house, box(w + 0.5, 0.22, w * 0.85 + 0.5), timber, 0, h, 0);
    for (const x of [-0.24, 0.24]) add(house, box(0.62, 0.72, 0.1), glow, x * w, h * 0.55, w * 0.43);
    house.rotation.y = (next() - 0.5) * 0.7 - side * 0.35;
  }
  const fort = place(-862, 60, -1);
  add(fort, box(15, 9, 10), walls[2], 0, 4.5, 0);
  add(fort, box(9, 6, 8), walls[0], -1.5, 11.5, 0);
  add(fort, box(3.6, 5, 3.6), walls[2], 4.8, 11, 1.5);
  add(fort, box(10, 0.4, 9), timber, -1.5, 14.6, 0);
  add(fort, box(16, 0.4, 11), timber, 0, 9.1, 0);
  for (let i = 0; i < 6; i++) add(fort, box(1, 1.4, 0.2), glow, -6 + i * 2.4, 6, 5.05);
  for (let i = 0; i < 3; i++) add(fort, box(1.1, 1.6, 0.2), glow, -4.2 + i * 2.6, 12, 4.05);

  // Fairy Meadows: tents, log cabins and the pond.
  const tent = new THREE.ConeGeometry(2, 2.3, 4).rotateY(Math.PI / 4);
  ["#ffc21a", "#d9482b", "#ffc21a", "#2f7fb5"].forEach((colour, i) => {
    add(place(-545 - i * 11, -(17 + (i % 2) * 7)), tent, flat(colour), 0, 1.1, 0);
  });
  for (let i = 0; i < 3; i++) {
    const cabin = place(-548 - i * 17, -(42 + i * 3), -0.2);
    add(cabin, box(5, 2.6, 4), flat("#7a5232"), 0, 1.3, 0);
    const roof = add(cabin, new THREE.CylinderGeometry(0.01, 3.4, 2, 4).rotateY(Math.PI / 4), flat("#4c3423"), 0, 3.5, 0);
    roof.scale.set(1.15, 1, 0.95);
  }
  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(9, 20).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#4d93bd", roughness: 0.08, metalness: 0.35 }),
  );
  pond.position.set(roadX(-572) - 29, landHeight(-29, -572) + 0.75, -572);
  group.add(pond);

  // The river, and a suspension bridge to carry the road over it.
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(560, 62, 90, 6).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#3cc4d0", roughness: 0.55, flatShading: true }),
  );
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

  // Khunjerab: the border gate.
  const gate = new THREE.Group();
  gate.position.set(roadX(-1418), roadY(-1418), -1418);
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
  const sign = banner.material as THREE.MeshStandardMaterial;
  sign.emissiveMap = sign.map;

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

  return { group, water, windows, sign };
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
  for (let i = 0; i < 46; i++) {
    const z = -120 - (i / 46) * 1500;
    const side = i % 2 ? 1 : -1;
    const sprite = new THREE.Sprite(material);
    const size = 70 + next() * 85;
    sprite.scale.set(size * 1.7, size * 0.8, 1);
    sprite.position.set(roadX(z) + side * (105 + next() * 120), roadY(z) + 78 + next() * 52, z);
    sprite.userData.drift = 0.6 + next();
    group.add(sprite);
  }
  return { group, material };
}

export function createWorld(fonts: Fonts, stones: Stone[]) {
  const group = new THREE.Group();
  const built = buildings(fonts, stones);
  const sky = clouds();
  group.add(land(), road(fonts), plants(), animals(), peaks(), built.group, sky.group);
  return {
    group,
    water: built.water,
    windows: built.windows,
    sign: built.sign,
    clouds: sky,
  };
}
