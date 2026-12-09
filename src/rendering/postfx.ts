import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/**
 * Cinematic finish: bloom on emissive fixtures, then a display-space grade
 * (teal shadows / warm highlights), vignette, slight lens fringe and animated
 * film grain. Everything runs in three full-screen passes plus half-res bloom.
 */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uVignette: { value: 0.62 },
    uGrain: { value: 0.045 },
    uFringe: { value: 0.0006 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uFringe;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(443.897, 441.423));
      p += dot(p, p.yx + 19.19);
      return fract((p.x + p.y) * p.x);
    }

    void main() {
      vec2 centred = vUv - 0.5;
      float dist = length(centred);

      // Lens fringe grows toward the edges only, so the reticle stays sharp.
      vec2 offset = centred * uFringe * dist * 4.0;
      vec3 colour;
      colour.r = texture2D(tDiffuse, vUv + offset).r;
      colour.g = texture2D(tDiffuse, vUv).g;
      colour.b = texture2D(tDiffuse, vUv - offset).b;

      // Split tone: cool shadows, warm highlights, gentle S-curve.
      float luma = dot(colour, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.86, 0.98, 1.08);
      vec3 highlightTint = vec3(1.06, 1.0, 0.9);
      colour *= mix(shadowTint, highlightTint, smoothstep(0.08, 0.6, luma));
      colour = mix(colour, colour * colour * (3.0 - 2.0 * colour), 0.35);
      colour = mix(vec3(luma), colour, 0.9);

      // Soft oval vignette.
      vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
      float vig = smoothstep(0.95, 0.25, length(centred * aspect * 0.85));
      colour *= mix(1.0 - uVignette, 1.0, vig);

      // Grain is strongest in mid-tones, like film, and changes every frame.
      float noise = hash(vUv * uResolution + fract(uTime * 13.7) * 100.0) - 0.5;
      colour += noise * uGrain * (1.0 - abs(luma - 0.4) * 1.4);

      gl_FragColor = vec4(max(colour, 0.0), 1.0);
    }
  `,
};

export interface PostFx {
  render(scene: THREE.Scene, camera: THREE.Camera, elapsed: number): void;
  setSize(width: number, height: number, pixelRatio: number): void;
  dispose(): void;
}

export function createPostFx(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
): PostFx {
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  // Bloom was removed: its mip chain cost more than the whole scene on
  // integrated GPUs, and it blew out lamp-lit paper into white glare.
  const output = new OutputPass();
  const grade = new ShaderPass(GradeShader);

  composer.addPass(renderPass);
  composer.addPass(output);
  composer.addPass(grade);

  const gradeUniforms = grade.uniforms as typeof GradeShader.uniforms;

  return {
    render(_scene, _camera, elapsed): void {
      gradeUniforms.uTime.value = elapsed;
      composer.render();
    },
    setSize(width, height, pixelRatio): void {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
      gradeUniforms.uResolution.value.set(width * pixelRatio, height * pixelRatio);
    },
    dispose(): void {
      output.dispose();
      grade.dispose();
      composer.dispose();
    },
  };
}
