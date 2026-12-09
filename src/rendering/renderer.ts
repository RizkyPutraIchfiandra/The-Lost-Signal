import * as THREE from 'three';

export interface RendererOptions {
  maxPixelRatio?: number;
}

/**
 * Single renderer for the whole game. Tone mapping is set here so materials
 * never need to compensate for it individually.
 */
export function createRenderer(options: RendererOptions = {}): THREE.WebGLRenderer {
  // The composer renders into its own target, so canvas MSAA was pure cost.
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, options.maxPixelRatio ?? 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Post-processing renders several passes per frame; boot resets the counters
  // once per frame so the debug overlay shows the whole frame, not the last pass.
  renderer.info.autoReset = false;
  return renderer;
}
