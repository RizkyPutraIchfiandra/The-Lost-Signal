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
    uResolution: { value: new THREE.Vector2(1, 1) },
    uVignette: { value: 0.62 },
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
    uniform vec2 uResolution;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec2 centred = vUv - 0.5;
      vec3 colour = texture2D(tDiffuse, vUv).rgb;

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

      gl_FragColor = vec4(max(colour, 0.0), 1.0);
    }
  `,
};

export interface PostFx {
  render(): void;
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
    render(): void {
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
