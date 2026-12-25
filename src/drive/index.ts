import * as THREE from "three";
import { air, skyColour } from "./air";
import { createCar } from "./car";
import { END, FINISH, START, biomes, clamp, forks, headingAt, heightAt, lerp, otherRoad, roadX, roadY, routeId, setRoute, smooth, stopAt, type RouteId } from "./land";
import { createLight, lightAt } from "./light";
import { viewAt } from "./view";
import { buildWorld, createWorld, type World } from "./world";

export type Stop = { id: string; urdu: string; metres: string };

/** Points drifting around the camera: dust, petals and snow by turns. */
function createWeather() {
  const count = 1500;
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      eye: { value: new THREE.Vector3() },
      colour: { value: new THREE.Color() },
      amount: { value: 0 },
      size: { value: 1 },
      fall: { value: 1 },
      pixels: { value: 1 },
    },
    vertexShader: `
      uniform float time, size, fall, pixels, amount;
      uniform vec3 eye;
      varying float show;
      void main() {
        vec3 box = vec3(64.0, 34.0, 64.0);
        vec3 p = position * box;
        p.y -= time * fall * (0.7 + position.x * 0.6);
        p.x += sin(time * 0.7 + position.z * 40.0) * 1.3 + time * 1.4;
        p = mod(p - eye, box) - box * 0.5 + eye;
        vec4 view = viewMatrix * vec4(p, 1.0);
        float d = -view.z;
        show = step(fract(position.y * 7.31), amount) * smoothstep(1.5, 5.0, d) * (1.0 - smoothstep(22.0, 32.0, d));
        gl_PointSize = size * pixels * (0.6 + position.z * 0.8) / max(d, 1.0);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform vec3 colour;
      varying float show;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(colour, smoothstep(0.5, 0.25, r) * show * 0.9);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, uniforms: material.uniforms };
}

function createSky() {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: air,
      vertexShader: `
        varying vec3 dir;
        void main() {
          dir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        ${skyColour}
        varying vec3 dir;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        void main() {
          vec3 d = normalize(dir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 c = skyColour(d);
          float s = max(dot(d, normalize(from)), 0.0);
          float disc = mix(smoothstep(0.9992, 0.9996, s), smoothstep(0.9988, 0.9991, s), night);
          c += sun * disc * 1.6 * mix(1.0, 0.55, night);
          vec3 cell = floor(d * 190.0);
          float star = step(0.9972, hash(cell));
          float dot_ = 1.0 - smoothstep(0.12, 0.42, length(fract(d * 190.0) - 0.5));
          c += star * dot_ * night * smoothstep(0.02, 0.3, h) * (0.5 + hash(cell + 3.0));
          gl_FragColor = vec4(c, 1.0);
          // Left out of the tone mapping, as fog is, so that far land melts into it.
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

/** The camera that took the hero picture, measured from the car. */
const heroEye = new THREE.Vector3(0, 6.5, 27);
const heroLook = new THREE.Vector3(-0.139, 0.075, -0.99).normalize();
const heroFov = 40;
/** Focal length in pixels for a picture this many pixels high. */
const lens = (pixels: number, fov: number) => pixels / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2));

export type Drive = {
  /** Where the car should be, how far the opening shot has played, card side. */
  aim: (z: number, opening: number) => void;
  /** Compiles and uploads everything ahead of time, out of sight. */
  warm: () => Promise<void>;
  /** Starts building another road out of sight, a little in each frame. */
  prepare: (route: RouteId) => void;
  /** Changes road. `still` is handed the last picture of the old one. */
  take: (route: RouteId, still: (picture: HTMLCanvasElement) => void) => void;
  resize: () => void;
  /** What the graphics chip says about itself, for the check panel. */
  describe: () => string;
  run: (on: boolean) => void;
  dispose: () => void;
};

export function createDrive(
  canvas: HTMLCanvasElement,
  options: {
    fonts: { sans: string; urdu: string };
    stops: Stop[];
    route: RouteId;
    onMove: (z: number, opening: number) => void;
    onReady: () => void;
  },
): Drive {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    // Dense screens already hide the edges that smoothing is for.
    antialias: window.devicePixelRatio < 2,
  });
  // Some phones' graphics chips refuse code that others accept.
  let refused = "";
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    refused ||= [
      gl.getProgramInfoLog(program),
      gl.getShaderInfoLog(vertex),
      gl.getShaderInfoLog(fragment),
    ]
      .filter(Boolean)
      .join(" ")
      .slice(0, 600) || "no reason given";
  };
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let ratio = Math.min(window.devicePixelRatio, small ? 1.75 : 1.6);

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2("#ffffff", 0.0023);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 1600);
  setRoute(options.route);
  let world = createWorld(options.fonts, options.stops);
  const { car, roll, lights } = createCar();
  car.scale.setScalar(1.12);
  const sky = createSky();
  const weather = createWeather();
  const sun = new THREE.DirectionalLight("#fff", 3);
  const reach = 62;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 420 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.35;
  const fill = new THREE.HemisphereLight("#fff", "#8a7a66", 1);
  scene.add(world.group, car, sky, weather.points, sun, sun.target, fill);

  const light = createLight();
  const ground = new THREE.Color("#8a7a66");
  const from = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const start = new THREE.Vector3();
  const startLook = new THREE.Vector3();

  let width = 1;
  let height = 1;
  let target = { z: START + 14, opening: 0 };
  let z = target.z;
  let opening = 0;
  let speed = 0;
  let travelled = 0;
  let steer = 0;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let slow = 0;
  let frames = 0;
  let ready = false;
  let stopped = false;

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    weather.uniforms.pixels.value = height * ratio * 0.05;
  };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const gap = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    clock += gap;

    // If frames keep arriving late, render fewer pixels. Building the spare road
    // makes a few late by itself, so those don't count.
    if (ready && !busy() && ++frames > 20) {
      slow = lerp(slow, gap, 0.04);
      if (slow > 0.026 && ratio > 0.8) {
        ratio = Math.max(0.8, ratio * 0.82);
        slow = 0.016;
        frames = -30;
        resize();
      }
    }

    // The car pulls away, coasts and brakes instead of sticking to the scrollbar.
    const before = z;
    // A long jump, such as a menu link, goes straight there, camera and all.
    const jump = Math.abs(target.z - z) > 420;
    z = jump ? target.z : lerp(z, target.z, 1 - Math.exp(-gap * 4.2));
    opening = jump ? target.opening : lerp(opening, target.opening, 1 - Math.exp(-gap * (target.opening ? 2.6 : 4.5)));
    const pace = (before - z) / gap;
    const braking = clamp((speed - pace) * 0.03);
    speed = lerp(speed, pace, 0.12);
    travelled += before - z;

    const heading = headingAt(z);
    steer = lerp(steer, heading, 0.2);
    const x = roadX(z);
    const y = roadY(z) + 0.05;
    car.position.set(x + 1.7, y, z);
    car.rotation.set(
      Math.atan((roadY(z - 2) - roadY(z + 2)) / 4),
      steer,
      clamp((steer - heading) * 1.4, -0.07, 0.07),
      "YXZ",
    );
    car.position.y += Math.sin(clock * 21) * 0.008 * clamp(Math.abs(speed) / 12);
    roll(travelled);

    // Chase view.
    const view = viewAt(z);
    const narrow = camera.aspect < 1;
    const angle = heading + view.swing * (narrow ? 0.7 : 1) + Math.sin(clock * 0.23) * 0.018;
    const back = view.back * (narrow ? 1.12 : 1);
    eye.set(x + Math.sin(angle) * back, 0, z + Math.cos(angle) * back);
    eye.y = Math.max(
      y + view.up + Math.sin(clock * 0.31) * 0.12,
      heightAt(eye.x, eye.z) + 2.2,
    );
    const front = z - view.ahead;
    // Waiting at a fork, look between the roads; then turn to follow ours.
    const undecided = forks.reduce((most, fork) => Math.max(most, smooth(fork.z - 80, fork.z - 5, z) * smooth(fork.z + 120, fork.z + 60, z)), 0);
    const lead = roadX(front) + ((otherRoad(front) ?? 0) / 2) * undecided;
    look.set(lerp(x, lead, 0.7), lerp(y, roadY(front), 0.6) + view.lift, front);

    // Tall phone screens need a wider lens to keep both road edges in view, and
    // wide screens need one to keep the car in the last, climbing shot.
    const fov = narrow ? 62 : lerp(50, 64, smooth(END + 10, END - 100, z));
    let focal = lens(height, fov);
    // Slide the picture sideways so the car is never hidden behind a card.
    let slideX = narrow ? 0 : -view.side * width * 0.2;
    // On a phone the card is below, so there the picture moves up instead.
    let slideY = narrow ? Math.abs(view.side) * height * 0.13 : 0;

    // The drive opens on the very shot in the hero picture, so that the picture
    // can dissolve into it, then the camera drops in behind the car.
    const swoop = smooth(0, 1, opening);
    if (swoop < 0.999) {
      const side = Math.max(window.innerWidth, height);
      start.copy(car.position).add(heroEye);
      startLook.copy(start).addScaledVector(heroLook, 34);
      eye.lerpVectors(start, eye, swoop);
      look.lerpVectors(startLook, look, swoop);
      focal = lerp(lens(side, heroFov), focal, swoop);
      slideX *= swoop;
      // The picture is a square resting on the bottom of the screen.
      slideY = lerp(side / 2 - height / 2, slideY, swoop);
    }
    camera.position.copy(eye);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / 2 / focal));
    camera.lookAt(look);
    camera.setViewOffset(width, height, slideX, slideY, width, height);

    lightAt(z, light);
    from.fromArray(light.from).normalize();
    sun.color.copy(light.sun);
    sun.intensity = light.power;
    sun.target.position.set(x, y, z - 22);
    sun.position.copy(sun.target.position).addScaledVector(from, 210);
    fill.color.copy(light.horizon).lerp(light.top, 0.35);
    fill.groundColor.copy(ground).multiplyScalar(1 - light.night * 0.7);
    fill.intensity = light.fill * (1 + light.night * 0.5);
    fog.color.copy(light.horizon);
    fog.density = light.haze;
    air.top.value.copy(light.top);
    air.horizon.value.copy(light.horizon);
    air.sun.value.copy(light.sun);
    air.from.value.copy(from);
    air.night.value = light.night;
    sky.position.copy(camera.position);
    world.clouds.material.color.copy(light.horizon).lerp(light.sun, 0.55);
    world.clouds.material.opacity = (0.75 - light.night * 0.55) * swoop;
    for (const cloud of world.clouds.group.children) {
      cloud.position.x += cloud.userData.drift * gap;
      if (cloud.position.x > 330) cloud.position.x = -330;
    }
    const lamps = smooth(0.1, 0.6, light.night);
    lights(lamps, braking);
    for (const pane of world.windows) pane.emissiveIntensity = 0.25 + lamps * 3;
    if (world.sign) world.sign.emissiveIntensity = lamps * 0.75;
    world.move(z, clock);

    // Weather by stop: blossom petals in Hunza, snow on the pass.
    const near = (id: string, before: number, full: number, fade: number, after: number) => {
      const stop = stopAt(id);
      return stop === undefined ? 0 : smooth(stop + before, stop + full, z) * smooth(stop - after, stop - fade, z);
    };
    const petals = near("hunza", 110, 40, 50, 100);
    const snow = near("khunjerab", 180, 70, 80, 130);
    weather.points.visible = petals + snow > 0.01;
    if (weather.points.visible) {
      const isSnow = snow > petals;
      weather.uniforms.time.value = clock;
      weather.uniforms.eye.value.copy(camera.position);
      weather.uniforms.colour.value.set(isSnow ? "#ffffff" : "#ffc4d8");
      weather.uniforms.amount.value = isSnow ? snow : petals * 0.2;
      weather.uniforms.size.value = isSnow ? 3.4 : 4.6;
      weather.uniforms.fall.value = isSnow ? 3.6 : 1.3;
    }

    if (Math.abs(z - world.water.position.z) < 260) {
      const waves = world.water.geometry.attributes.position;
      for (let i = 0; i < waves.count; i++) {
        waves.setY(i, Math.sin(waves.getX(i) * 0.33 - clock * 3) * 0.16 + Math.sin(waves.getZ(i) * 0.7 + clock * 2 + i) * 0.12);
      }
      waves.needsUpdate = true;
    }

    renderer.render(scene, camera);
    if (ready) potter();
    options.onMove(z, opening);
    if (!ready) {
      ready = true;
      options.onReady();
    }
  };

  /** Compiles everything, then draws one tiny frame with nothing skipped. */
  const prime = async () => {
    await renderer.compileAsync(scene, camera);
    if (stopped) return;
    const culled: THREE.Object3D[] = [];
    scene.traverse((item) => {
      if (item.frustumCulled) culled.push(item);
      item.frustumCulled = false;
    });
    weather.points.visible = true;
    renderer.setPixelRatio(1);
    renderer.setSize(64, 40, false);
    renderer.render(scene, camera);
    for (const item of culled) item.frustumCulled = true;
    // Ready the little programs that upload() uses, too.
    const meshes: THREE.Object3D[] = [];
    world.group.traverse((item) => {
      if (item instanceof THREE.Mesh) meshes.push(item);
    });
    upload(meshes);
    resize();
    if (refused) throw new Error(`The graphics chip refused a shader: ${refused}`);
  };

  /** Another road, being built or ready to swap in. */
  type Spare = { route: RouteId; steps?: ReturnType<typeof buildWorld>; world?: World; waiting: THREE.Object3D[] };
  let spare: Spare | undefined;
  let previous = options.route;
  const drop = () => {
    if (spare?.world) scrap(spare.world.group);
    spare = undefined;
  };
  const step = (next: Spare) => {
    const made = next.steps!.next();
    if (!made.done) return;
    next.world = made.value;
    next.world.group.traverse((item) => {
      if (item instanceof THREE.Mesh) next.waiting.push(item);
    });
  };

  /** Sends finished shapes to the graphics chip through a one-pixel picture. */
  const pixel = new THREE.WebGLRenderTarget(1, 1);
  const loading = new THREE.Scene();
  loading.overrideMaterial = new THREE.MeshBasicMaterial();
  const upload = (items: THREE.Object3D[]) => {
    // Listed rather than added, so that nothing leaves the world it belongs to.
    loading.children = items;
    const culled = items.map((item) => item.frustumCulled);
    for (const item of items) {
      item.frustumCulled = false;
      const { map } = (item as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (map) renderer.initTexture(map);
    }
    renderer.setRenderTarget(pixel);
    renderer.render(loading, camera);
    renderer.setRenderTarget(null);
    items.forEach((item, i) => (item.frustumCulled = culled[i]));
    loading.children = [];
  };

  const busy = () => Boolean(spare && (!spare.world || spare.waiting.length));

  /** A few milliseconds' work on the spare road, between frames. */
  const potter = () => {
    if (!spare || !busy()) return;
    const until = performance.now() + 5;
    if (!spare.world) {
      const here = routeId;
      setRoute(spare.route);
      while (!spare.world && performance.now() < until) step(spare);
      setRoute(here);
      if (spare.world) void renderer.compileAsync((spare.world as World).group, camera, scene);
      return;
    }
    while (spare.waiting.length && performance.now() < until) upload(spare.waiting.splice(0, 6));
  };

  const scrap = (root: THREE.Object3D) =>
    root.traverse((item) => {
      if (item instanceof THREE.Mesh || item instanceof THREE.Points || item instanceof THREE.Line || item instanceof THREE.Sprite) {
        item.geometry.dispose();
        if (item instanceof THREE.InstancedMesh) item.dispose();
        for (const material of [item.material].flat()) {
          (material as THREE.MeshStandardMaterial).map?.dispose();
          material.dispose();
        }
      }
    });

  resize();

  return {
    aim(nextZ, nextOpening) {
      target = { z: clamp(nextZ, FINISH, START + 14), opening: clamp(nextOpening) };
    },
    warm: prime,
    prepare(route) {
      if (route === routeId || route === spare?.route) return;
      drop();
      spare = { route, steps: buildWorld(options.fonts, options.stops), waiting: [] };
    },
    take(route, still) {
      if (route === routeId) return;
      renderer.render(scene, camera);
      still(canvas);
      if (spare?.route !== route) {
        drop();
        spare = { route, steps: buildWorld(options.fonts, options.stops), waiting: [] };
      }
      // Whatever is left to build has to be done now.
      setRoute(route);
      while (!spare.world) step(spare);
      const old = { route: previous, world, waiting: [] };
      scene.remove(world.group);
      world = spare.world;
      // The clouds stay where they had drifted to.
      world.clouds.group.children.forEach((cloud, i) => {
        const same = old.world.clouds.group.children[i];
        if (same) cloud.position.x = cloud.userData.from + same.position.x - same.userData.from;
      });
      scene.add(world.group);
      previous = route;
      // Kept, as people go back to a fork to try the other road.
      spare = old;
    },
    resize,
    describe() {
      const gl = renderer.getContext();
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const chip = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
      return `${chip}, canvas ${canvas.width}x${canvas.height}, graphics error ${gl.getError()}, lost ${gl.isContextLost()}`;
    },
    run(on) {
      cancelAnimationFrame(frame);
      if (on) {
        last = performance.now();
        frames = 0;
        frame = requestAnimationFrame(draw);
      }
    },
    dispose() {
      stopped = true;
      cancelAnimationFrame(frame);
      scrap(scene);
      drop();
      pixel.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}

export { biomes, END, FINISH, START, forks };
export type { RouteId };
