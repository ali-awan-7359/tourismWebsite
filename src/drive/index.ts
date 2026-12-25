import * as THREE from "three";
import { createCar } from "./car";
import { END, FINISH, START, biomes, clamp, headingAt, heightAt, lerp, roadX, roadY, smooth } from "./land";
import { createLight, lightAt } from "./light";
import { viewAt } from "./view";
import { createWorld } from "./world";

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
  const uniforms = {
    top: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    sun: { value: new THREE.Color() },
    from: { value: new THREE.Vector3(0, 1, 0) },
    night: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
        varying vec3 dir;
        void main() {
          dir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 top, horizon, sun, from;
        uniform float night;
        varying vec3 dir;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        void main() {
          vec3 d = normalize(dir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 c = mix(horizon, top, pow(smoothstep(0.0, 0.62, h), 0.72));
          float s = max(dot(d, normalize(from)), 0.0);
          float disc = mix(smoothstep(0.9992, 0.9996, s), smoothstep(0.9988, 0.9991, s), night);
          c += sun * (disc * 1.6 + pow(s, 90.0) * 0.35 + pow(s, 9.0) * 0.16) * mix(1.0, 0.55, night);
          vec3 cell = floor(d * 190.0);
          float star = step(0.9972, hash(cell));
          float dot_ = 1.0 - smoothstep(0.12, 0.42, length(fract(d * 190.0) - 0.5));
          c += star * dot_ * night * smoothstep(0.02, 0.3, h) * (0.5 + hash(cell + 3.0));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, uniforms };
}

export type Drive = {
  /** Where the car should be, how far the opening shot has played, card side. */
  aim: (z: number, opening: number) => void;
  /** Compiles and uploads everything ahead of time, out of sight. */
  warm: () => Promise<void>;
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
    onMove: (z: number) => void;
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
  const world = createWorld(options.fonts, options.stops);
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
  scene.add(world.group, car, sky.mesh, weather.points, sun, sun.target, fill);

  const light = createLight();
  const ground = new THREE.Color("#8a7a66");
  const from = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const above = new THREE.Vector3();
  const aboveLook = new THREE.Vector3();
  const seat = new THREE.Vector3();
  const waves = world.water.geometry.attributes.position;

  let width = 1;
  let height = 1;
  let target = { z: START + 10, opening: 0 };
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

    // If frames keep arriving late, render fewer pixels.
    if (ready && ++frames > 20) {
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
    z = Math.abs(target.z - z) > 260 ? target.z : lerp(z, target.z, 1 - Math.exp(-gap * 4.2));
    opening = lerp(opening, target.opening, 1 - Math.exp(-gap * 5));
    const pace = (before - z) / gap;
    const braking = clamp((speed - pace) * 0.03);
    speed = lerp(speed, pace, 0.12);
    travelled += before - z;

    const heading = headingAt(z);
    steer = lerp(steer, heading, 0.2);
    const x = roadX(z);
    const y = roadY(z) + 0.05;
    car.position.set(x + 1.7 * smooth(-10, -70, z), y, z);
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
    look.set(lerp(x, roadX(front), 0.7), lerp(y, roadY(front), 0.6) + view.lift, front);

    // Opening shot: straight down at the painted words, then swoop in behind.
    const swoop = smooth(0, 1, opening);
    if (swoop < 0.999) {
      above.set(0, narrow ? 31 : 17.5, 2.6 - opening * 26);
      aboveLook.set(0, 0, above.z - 0.02 - swoop * 10);
      const rise = Math.sin(swoop * Math.PI) * 7;
      eye.lerpVectors(above, seat.copy(eye), swoop);
      eye.y += rise;
      look.lerpVectors(aboveLook, look, swoop ** 0.8);
      camera.up.set(0, Math.max(0.0001, swoop), -(1 - swoop)).normalize();
    } else {
      camera.up.set(0, 1, 0);
    }
    camera.position.copy(eye);
    // Tall phone screens need a wider lens to keep both road edges in view, and
    // wide screens need one to keep the car in the last, climbing shot.
    camera.fov = narrow ? 62 : lerp(50, 64, smooth(-1490, -1600, z));
    camera.updateProjectionMatrix();
    camera.lookAt(look);
    // Slide the picture sideways so the car is never hidden behind a card.
    if (!narrow) {
      camera.setViewOffset(width, height, -view.side * width * 0.2, 0, width, height);
    } else {
      camera.clearViewOffset();
    }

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
    sky.uniforms.top.value.copy(light.top);
    sky.uniforms.horizon.value.copy(light.horizon);
    sky.uniforms.sun.value.copy(light.sun);
    sky.uniforms.from.value.copy(from);
    sky.uniforms.night.value = light.night;
    sky.mesh.position.copy(camera.position);
    world.clouds.material.color.copy(light.horizon).lerp(light.sun, 0.55);
    world.clouds.material.opacity = 0.75 - light.night * 0.55;
    for (const cloud of world.clouds.group.children) {
      cloud.position.x += cloud.userData.drift * gap;
      if (cloud.position.x > 330) cloud.position.x = -330;
    }
    const lamps = smooth(0.1, 0.6, light.night);
    lights(lamps, braking);
    for (const pane of world.windows) pane.emissiveIntensity = 0.25 + lamps * 3;
    world.sign.emissiveIntensity = lamps * 0.75;

    // Weather by stop: blossom petals in Hunza, snow on the pass.
    const petals = smooth(-690, -760, z) * smooth(-900, -850, z);
    const snow = smooth(-1180, -1290, z) * smooth(-1490, -1440, z);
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
      for (let i = 0; i < waves.count; i++) {
        waves.setY(i, Math.sin(waves.getX(i) * 0.33 - clock * 3) * 0.16 + Math.sin(waves.getZ(i) * 0.7 + clock * 2 + i) * 0.12);
      }
      waves.needsUpdate = true;
    }

    renderer.render(scene, camera);
    options.onMove(z);
    if (!ready) {
      ready = true;
      options.onReady();
    }
  };

  resize();

  return {
    aim(nextZ, nextOpening) {
      target = { z: clamp(nextZ, FINISH, START + 14), opening: clamp(nextOpening) };
    },
    async warm() {
      await renderer.compileAsync(scene, camera);
      if (stopped) return;
      // One tiny frame with nothing skipped sends every shape and texture over.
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
      resize();
      if (refused) throw new Error(`The graphics chip refused a shader: ${refused}`);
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
      scene.traverse((item) => {
        if (item instanceof THREE.Mesh || item instanceof THREE.Points || item instanceof THREE.Line) {
          item.geometry.dispose();
          for (const material of [item.material].flat()) {
            (material as THREE.MeshStandardMaterial).map?.dispose();
            material.dispose();
          }
        }
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}

export { biomes, END, FINISH, START };
