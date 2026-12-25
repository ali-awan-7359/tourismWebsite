import * as THREE from "three";

/** A black Prado, built nose towards -z with its wheels on y = 0. */
export function createCar() {
  const car = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: "#262a31", roughness: 0.3, metalness: 0.15 });
  const glass = new THREE.MeshStandardMaterial({ color: "#6c8da3", roughness: 0.15, metalness: 0.1 });
  const steel = new THREE.MeshStandardMaterial({ color: "#b9bfc4", roughness: 0.4, metalness: 0.5 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#17181a", roughness: 0.95 });
  const headlight = new THREE.MeshStandardMaterial({ color: "#fff6da", emissive: "#fff0c0", emissiveIntensity: 0.4 });
  const tail = new THREE.MeshStandardMaterial({ color: "#a80f16", emissive: "#ff1a20", emissiveIntensity: 0.5 });
  const plate = new THREE.MeshStandardMaterial({ color: "#ffc21a", roughness: 0.6 });

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    car.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  /** Side profile as [distance from the nose, height], pulled out to a width. */
  const profile = (points: [number, number][], width: number, bevel: number) => {
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: width - bevel * 2,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
    });
    geometry.translate(0, 0, -(width - bevel * 2) / 2);
    geometry.rotateY(-Math.PI / 2);
    return geometry;
  };

  add(
    profile([[-2.3, 0.55], [-2.35, 1.0], [-2.2, 1.16], [-0.95, 1.27], [2.3, 1.27], [2.4, 0.95], [2.35, 0.5]], 1.94, 0.1),
    paint,
  );
  add(
    profile([[-1.0, 1.25], [-0.32, 1.86], [2.02, 1.9], [2.3, 1.25]], 1.68, 0.08),
    glass,
  );
  add(profile([[-0.38, 1.86], [-0.2, 1.95], [2.0, 1.99], [2.12, 1.88]], 1.62, 0.06), paint);
  for (const side of [-1, 1]) {
    // Pillars, roof rails, mirrors and arches.
    for (const [z, tilt] of [[-0.62, 0.83], [0.55, 0], [1.5, 0]] as const) {
      const pillar = add(box(0.05, tilt ? 0.95 : 0.66, 0.11), paint, side * 0.86, 1.57, z);
      pillar.rotation.x = tilt;
    }
    add(box(0.06, 0.06, 2.0), steel, side * 0.7, 2.1, 0.9);
    add(box(0.24, 0.17, 0.12), paint, side * 1.1, 1.36, -0.55);
    add(box(0.12, 0.09, 1.7), steel, side * 1.0, 0.5, 0.05);
    add(box(0.42, 0.2, 0.08), headlight, side * 0.72, 0.98, -2.42);
    add(box(0.18, 0.42, 0.08), tail, side * 0.86, 1.0, 2.46);
  }
  add(box(0.86, 0.26, 0.08), steel, 0, 0.97, -2.44);
  add(box(1.96, 0.2, 0.2), steel, 0, 0.55, -2.4);
  add(box(1.96, 0.2, 0.18), steel, 0, 0.55, 2.44);
  add(box(0.56, 0.17, 0.05), plate, 0, 0.76, 2.52);
  add(box(0.56, 0.17, 0.05), plate, 0, 0.72, -2.52);
  // Luggage on the roof.
  add(box(1.1, 0.26, 0.8), new THREE.MeshStandardMaterial({ color: "#c4511f", roughness: 0.9 }), 0, 2.16, 0.55);
  add(box(0.9, 0.2, 0.6), new THREE.MeshStandardMaterial({ color: "#2f6b4a", roughness: 0.9 }), 0.05, 2.13, 1.35);

  const tyre = new THREE.CylinderGeometry(0.43, 0.43, 0.3, 18).rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.24, 0.24, 0.32, 6).rotateZ(Math.PI / 2);
  const wheels = [-1, 1].flatMap((side) =>
    [-1.5, 1.45].map((z) => {
      const wheel = add(tyre, rubber, side * 0.9, 0.43, z);
      wheel.add(new THREE.Mesh(hub, steel));
      return wheel;
    }),
  );

  // Light thrown on the road, plus the visible beams in the cold air.
  const lamp = new THREE.SpotLight("#ffedc0", 0, 95, 0.46, 0.65, 1.2);
  lamp.position.set(0, 1.5, -2.2);
  lamp.target.position.set(0, -0.6, -26);
  car.add(lamp, lamp.target);
  const beam = new THREE.MeshBasicMaterial({
    color: "#ffedc0",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexColors: true,
    fog: false,
  });
  const cone = new THREE.ConeGeometry(2.6, 17, 20, 1, true);
  cone.translate(0, -8.5, 0).rotateX(Math.PI / 2 + 0.03);
  const fade = new Float32Array(cone.attributes.position.count * 3);
  for (let i = 0; i < cone.attributes.position.count; i++) {
    fade.fill(cone.attributes.position.getZ(i) > -1 ? 1 : 0, i * 3, i * 3 + 3);
  }
  cone.setAttribute("color", new THREE.BufferAttribute(fade, 3));
  for (const side of [-1, 1]) {
    const mesh = new THREE.Mesh(cone, beam);
    mesh.position.set(side * 0.72, 0.98, -2.45);
    car.add(mesh);
  }

  return {
    car,
    roll(distance: number) {
      for (const wheel of wheels) wheel.rotation.x = -distance / 0.43;
    },
    lights(night: number, braking: number) {
      lamp.intensity = night * 300;
      beam.opacity = night * 0.24;
      headlight.emissiveIntensity = 0.4 + night * 5;
      tail.emissiveIntensity = 0.5 + night * 1.6 + braking * 4;
    },
  };
}
