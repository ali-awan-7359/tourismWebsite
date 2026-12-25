import * as THREE from "three";

/** The sky's colours at this moment, shared with everything that fades into it. */
export const air = {
  top: { value: new THREE.Color() },
  horizon: { value: new THREE.Color() },
  sun: { value: new THREE.Color() },
  from: { value: new THREE.Vector3(0, 1, 0) },
  night: { value: 0 },
};

/** Colour of the open sky in a direction, without the sun's disc or the stars. */
export const skyColour = `
  uniform vec3 top, horizon, sun, from;
  uniform float night;
  vec3 skyColour(vec3 d) {
    vec3 c = mix(horizon, top, pow(smoothstep(0.0, 0.62, clamp(d.y, 0.0, 1.0)), 0.72));
    float s = max(dot(d, normalize(from)), 0.0);
    return c + sun * (pow(s, 90.0) * 0.35 + pow(s, 9.0) * 0.16) * mix(1.0, 0.55, night);
  }`;

const fog = THREE.ShaderChunk.fog_fragment.replace(
  "fogColor, fogFactor )",
  "linearToOutputTexel( vec4( skyColour( normalize( - vViewPosition ) * mat3( viewMatrix ) ), 1.0 ) ).rgb, fogFactor * FOG_SHARE )",
);

/**
 * Far land fades into the sky right behind it, not into one flat colour, which
 * would leave pale cut-outs wherever it stands above the horizon. `share` is how
 * much of the haze it takes, and `gone` where it has faded out altogether.
 */
export function fadeIntoSky(material: THREE.MeshStandardMaterial, share = 1, gone = 0) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${skyColour}`)
      .replace(
        "#include <fog_fragment>",
        fog.replace("FOG_SHARE", share.toFixed(2)) +
          (gone ? `\ngl_FragColor.a *= 1.0 - smoothstep( ${gone - 200}.0, ${gone}.0, vFogDepth );` : ""),
      );
  };
  material.customProgramCacheKey = () => `sky${share}-${gone}`;
}
