// Prints each downloaded model's bounding box in metres (width x height x depth)
// so prop placements in content/chapter1/props.ts can be planned without guessing.
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models');

function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let r = 0; r < 4; r += 1)
    for (let c = 0; c < 4; c += 1)
      for (let k = 0; k < 4; k += 1) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

function trs(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

for (const id of (await readdir(root)).sort()) {
  const gltf = JSON.parse(await readFile(join(root, id, `${id}.gltf`), 'utf8'));
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const visit = (index, parent) => {
    const node = gltf.nodes[index];
    const m = mul(parent, trs(node));
    if (node.mesh !== undefined) {
      for (const prim of gltf.meshes[node.mesh].primitives) {
        const acc = gltf.accessors[prim.attributes.POSITION];
        for (const cx of [acc.min[0], acc.max[0]])
          for (const cy of [acc.min[1], acc.max[1]])
            for (const cz of [acc.min[2], acc.max[2]]) {
              const p = [0, 1, 2].map((i) => m[i] * cx + m[4 + i] * cy + m[8 + i] * cz + m[12 + i]);
              for (let i = 0; i < 3; i += 1) {
                min[i] = Math.min(min[i], p[i]);
                max[i] = Math.max(max[i], p[i]);
              }
            }
      }
    }
    for (const child of node.children ?? []) visit(child, m);
  };
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const n of gltf.scenes[gltf.scene ?? 0].nodes) visit(n, identity);
  const f = (v) => v.toFixed(2);
  console.log(
    `${id.padEnd(30)} size ${f(max[0] - min[0])} x ${f(max[1] - min[1])} x ${f(max[2] - min[2])}` +
      `  min(${min.map(f).join(',')})`,
  );
}
