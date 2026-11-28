import * as THREE from 'three';

/**
 * Procedural floor surface: panel seams and faint wear. Generated in code so
 * the pack ships no image assets and the floor can follow the palette.
 * Returns null outside a browser (unit tests create the world without canvas).
 */
export function createFloorTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context === null) return null;

  context.fillStyle = '#151b22';
  context.fillRect(0, 0, size, size);

  // Cast floor panels: two seams per tile, repeated across the room.
  context.strokeStyle = 'rgba(126, 156, 176, 0.14)';
  context.lineWidth = 2;
  for (const at of [0, size / 2]) {
    context.beginPath();
    context.moveTo(at + 1, 0);
    context.lineTo(at + 1, size);
    context.moveTo(0, at + 1);
    context.lineTo(size, at + 1);
    context.stroke();
  }

  // Sparse speckle so large planes do not read as flat colour.
  for (let index = 0; index < 900; index += 1) {
    const alpha = 0.015 + Math.random() * 0.03;
    context.fillStyle = `rgba(190, 214, 228, ${alpha.toFixed(3)})`;
    const x = Math.random() * size;
    const y = Math.random() * size;
    context.fillRect(x, y, 1.5, 1.5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 11);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
