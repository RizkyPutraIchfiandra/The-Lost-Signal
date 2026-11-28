export type WebGLSupport = 'webgl2' | 'unsupported';

/**
 * three.js r163+ requires WebGL2, so this is the only capability we gate on.
 * The factory is injectable to keep the check testable without a browser.
 */
export function detectWebGL2(createContext: () => unknown = probeContext): WebGLSupport {
  try {
    const context = createContext();
    return context === null || context === undefined ? 'unsupported' : 'webgl2';
  } catch {
    return 'unsupported';
  }
}

function probeContext(): WebGL2RenderingContext | null {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2');
  // Release the probe context immediately; browsers limit live contexts.
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return context;
}
