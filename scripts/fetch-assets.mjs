// Downloads the CC0 models and PBR textures used by Chapter 1 from Poly Haven
// (https://polyhaven.com, CC0). Re-runnable: files already on disk are skipped.
// Usage: node scripts/fetch-assets.mjs
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

export const MODELS = [
  'metal_office_desk',
  'drawer_cabinet',
  'potted_plant_01',
  'korean_fire_extinguisher_01',
  'cardboard_box_01',
  'Television_01',
  'cassette_player',
  'portable_generator',
  'metal_tool_chest',
  'metal_toolbox',
  'power_box_01',
  'clipboard',
  'SchoolChair_01',
  'ArmChair_01',
  'Sofa_01',
  'desk_lamp_arm_01',
  'wall_clock',
  'vintage_radio_transceiver',
  'wooden_crate_01',
  'bench_vice_01',
  'utility_box_01',
  'industrial_storage_cart',
  'WetFloorSign_01',
  'worn_metal_rack',
  'security_camera_01',
  'CoffeeTable_01',
  'wooden_bookshelf_worn',
  'vintage_cabinet_01',
  'potted_plant_02',
  'hanging_picture_frame_01',
  'metal_stool_01',
  'tool_cart',
  'retro_multimeter',
  'SchoolDesk_01',
  'book_encyclopedia_set_01',
];

export const TEXTURES = [
  'old_linoleum_flooring_01',
  'concrete_floor_worn_001',
  'wood_table_worn',
  'blue_metal_plate',
  'wooden_panels',
  'rusty_metal_02',
];

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function download(url, path) {
  if (await exists(path)) return;
  await mkdir(dirname(path), { recursive: true });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  await writeFile(path, Buffer.from(await response.arrayBuffer()));
}

async function files(id) {
  const response = await fetch(`https://api.polyhaven.com/files/${id}`);
  if (!response.ok) throw new Error(`files ${id}: ${response.status}`);
  return response.json();
}

for (const id of MODELS) {
  const gltf = (await files(id)).gltf['1k'].gltf;
  const dir = join(root, 'models', id);
  await download(gltf.url, join(dir, `${id}.gltf`));
  for (const [rel, file] of Object.entries(gltf.include ?? {})) {
    await download(file.url, join(dir, rel));
  }
  console.log('model', id);
}

for (const id of TEXTURES) {
  const data = await files(id);
  const dir = join(root, 'textures', id);
  const pick = { Diffuse: 'diff', nor_gl: 'nor', Rough: 'rough' };
  for (const [key, name] of Object.entries(pick)) {
    const entry = data[key]?.['1k']?.jpg;
    if (entry === undefined) throw new Error(`${id} has no 1k ${key}`);
    await download(entry.url, join(dir, `${name}.jpg`));
  }
  console.log('texture', id);
}
