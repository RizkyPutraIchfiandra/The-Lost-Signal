import { aabbFromCenter, type Aabb } from '../../core/geometry';

/**
 * Real-world props: CC0 photoscanned models from Poly Haven, stored under
 * `public/models/<id>/<id>.gltf` by `scripts/fetch-assets.mjs`.
 *
 * Placement rule, so nothing floats or sinks:
 * - `x`, `z` are the centre of the prop's footprint after rotation;
 * - `y` is where the prop's lowest point rests (floor 0, a desk top, a wall
 *   hook height). The loader measures the model and offsets it to match.
 */
export type ModelId =
  | 'metal_office_desk'
  | 'drawer_cabinet'
  | 'potted_plant_01'
  | 'korean_fire_extinguisher_01'
  | 'cardboard_box_01'
  | 'Television_01'
  | 'cassette_player'
  | 'portable_generator'
  | 'metal_tool_chest'
  | 'metal_toolbox'
  | 'power_box_01'
  | 'clipboard'
  | 'SchoolChair_01'
  | 'ArmChair_01'
  | 'Sofa_01'
  | 'desk_lamp_arm_01'
  | 'wall_clock'
  | 'vintage_radio_transceiver'
  | 'wooden_crate_01'
  | 'bench_vice_01'
  | 'utility_box_01'
  | 'industrial_storage_cart'
  | 'WetFloorSign_01'
  | 'worn_metal_rack'
  | 'security_camera_01'
  | 'CoffeeTable_01'
  | 'wooden_bookshelf_worn'
  | 'vintage_cabinet_01'
  | 'potted_plant_02'
  | 'hanging_picture_frame_01'
  | 'metal_stool_01'
  | 'tool_cart'
  | 'retro_multimeter'
  | 'SchoolDesk_01'
  | 'book_encyclopedia_set_01';

/** Measured with `node scripts/model-sizes.mjs` (metres, unrotated W x H x D). */
export const MODEL_SIZES: Readonly<Record<ModelId, readonly [number, number, number]>> = {
  metal_office_desk: [2.0, 0.79, 0.95],
  drawer_cabinet: [1.14, 1.88, 0.49],
  potted_plant_01: [0.59, 1.35, 0.63],
  korean_fire_extinguisher_01: [0.28, 0.66, 0.37],
  cardboard_box_01: [0.39, 0.34, 0.52],
  Television_01: [0.6, 0.46, 0.47],
  cassette_player: [0.13, 0.24, 0.05],
  portable_generator: [0.82, 0.58, 0.56],
  metal_tool_chest: [0.69, 0.65, 0.41],
  metal_toolbox: [0.4, 0.35, 0.29],
  power_box_01: [0.46, 0.5, 0.4],
  clipboard: [0.23, 0.04, 0.34],
  SchoolChair_01: [0.57, 1.01, 0.68],
  ArmChair_01: [0.85, 1.07, 0.77],
  Sofa_01: [1.57, 0.8, 0.66],
  desk_lamp_arm_01: [0.2, 0.89, 0.61],
  wall_clock: [0.32, 0.32, 0.05],
  vintage_radio_transceiver: [0.62, 0.43, 0.42],
  wooden_crate_01: [0.83, 0.35, 0.41],
  bench_vice_01: [0.2, 0.29, 0.4],
  utility_box_01: [0.52, 1.12, 0.43],
  industrial_storage_cart: [1.6, 1.38, 1.1],
  WetFloorSign_01: [0.3, 0.63, 0.36],
  worn_metal_rack: [0.92, 1.9, 0.6],
  security_camera_01: [0.17, 0.29, 0.55],
  CoffeeTable_01: [1.54, 0.52, 0.97],
  wooden_bookshelf_worn: [1.37, 2.06, 0.58],
  vintage_cabinet_01: [2.02, 2.24, 0.67],
  potted_plant_02: [0.7, 0.84, 0.66],
  hanging_picture_frame_01: [0.59, 0.84, 0.02],
  metal_stool_01: [0.35, 0.88, 0.35],
  tool_cart: [1.27, 0.96, 0.75],
  retro_multimeter: [0.22, 0.28, 0.2],
  SchoolDesk_01: [0.71, 0.88, 0.55],
  book_encyclopedia_set_01: [0.55, 0.24, 0.16],
};

export interface PropPlacement {
  readonly model: ModelId;
  readonly x: number;
  readonly z: number;
  /** Height of the surface the prop rests on. */
  readonly y?: number;
  /** Yaw in radians. Models face +Z (south) at 0. */
  readonly rotY?: number;
  /** Floor furniture blocks the player; small or raised props do not. */
  readonly solid?: boolean;
}

const N = Math.PI; // faces north (-Z)
const E = Math.PI / 2; // faces east (+X)
const W = -Math.PI / 2; // faces west (-X)

/** Counter top in reception, desk tops elsewhere. */
const COUNTER_TOP = 1.09;
const DESK_TOP = 0.79;
const BENCH_TOP = 0.945;
const CHART_TOP = 0.905;

export const PROPS: readonly PropPlacement[] = [
  // --- Reception: interior x -5.8..6.0, z 2.2..12.0 ---
  // Counter: monitor and desk lamp for the receptionist, recorder by the sheet.
  // The receptionist sits on the north side; visitors stand on the south.
  { model: 'Television_01', x: 2.0, z: 6.36, y: COUNTER_TOP, rotY: N },
  { model: 'desk_lamp_arm_01', x: -0.05, z: 6.0, y: COUNTER_TOP, rotY: N + 0.4 },
  { model: 'cassette_player', x: 1.5, z: 6.4, y: COUNTER_TOP, rotY: 1.57 },
  { model: 'clipboard', x: 0.9, z: 6.1, y: COUNTER_TOP, rotY: 1.45 },
  { model: 'SchoolChair_01', x: 1.6, z: 5.2 },
  // Waiting corner along the south wall: sofa, armchair, coffee table, art.
  { model: 'Sofa_01', x: -4.0, z: 11.6, rotY: N, solid: true },
  { model: 'ArmChair_01', x: -5.3, z: 10.1, rotY: E + 0.25, solid: true },
  { model: 'CoffeeTable_01', x: -3.9, z: 10.35, solid: true },
  { model: 'potted_plant_01', x: -5.35, z: 11.55, solid: true },
  { model: 'potted_plant_01', x: 5.6, z: 11.5, solid: true },
  // West wall: a row of visitor chairs, a plant and a bookcase.
  { model: 'SchoolChair_01', x: -5.4, z: 7.6, rotY: E, solid: true },
  { model: 'SchoolChair_01', x: -5.4, z: 8.3, rotY: E, solid: true },
  { model: 'potted_plant_02', x: -5.38, z: 9.15, solid: true },
  { model: 'wooden_bookshelf_worn', x: -5.47, z: 6.3, rotY: E, solid: true },
  // North wall, west of the corridor door: an old display cabinet.
  { model: 'vintage_cabinet_01', x: -4.05, z: 2.58, solid: true },
  { model: 'potted_plant_01', x: -5.45, z: 2.62, solid: true },
  // Filing along the east wall, beside the closure notice.
  { model: 'drawer_cabinet', x: 5.7, z: 3.4, rotY: W, solid: true },
  { model: 'drawer_cabinet', x: 5.7, z: 4.6, rotY: W, solid: true },
  { model: 'cardboard_box_01', x: 5.65, z: 10.4, rotY: 0.2, solid: true },
  { model: 'cardboard_box_01', x: 5.62, z: 10.38, y: 0.34, rotY: -0.3 },
  { model: 'cardboard_box_01', x: 4.9, z: 11.55, rotY: 1.4, solid: true },
  { model: 'wooden_crate_01', x: 4.2, z: 11.75, solid: true },
  // Safety kit at the corridor mouth.
  { model: 'korean_fire_extinguisher_01', x: 0.4, z: 2.45, solid: true },
  { model: 'WetFloorSign_01', x: -0.55, z: 3.5, rotY: 0.6 },
  { model: 'wall_clock', x: 1.6, z: 2.225, y: 2.45 },
  { model: 'security_camera_01', x: 5.7, z: 2.55, y: 3.2, rotY: -2.3 },

  // --- Corridor: interior x -2.8..-1.2, z -5.8..1.8 ---
  // Stands on the floor against the wall (it floated on a missing hook).
  { model: 'korean_fire_extinguisher_01', x: -1.42, z: -5.45, rotY: W },
  { model: 'security_camera_01', x: -1.45, z: -5.45, y: 3.2, rotY: 2.6 },

  // --- Equipment room: interior x -8.2..-3.2, z -5.6..1.4 ---
  { model: 'portable_generator', x: -7.4, z: 0.6, rotY: E, solid: true },
  { model: 'bench_vice_01', x: -5.35, z: -0.55, y: BENCH_TOP, rotY: E },
  { model: 'metal_toolbox', x: -4.35, z: -0.62, y: BENCH_TOP, rotY: 0.15 },
  { model: 'metal_tool_chest', x: -7.95, z: -2.75, rotY: E, solid: true },
  { model: 'industrial_storage_cart', x: -5.0, z: -3.65, solid: true },
  { model: 'wooden_crate_01', x: -3.75, z: -5.3, rotY: 0, solid: true },
  { model: 'wooden_crate_01', x: -3.78, z: -5.28, y: 0.35, rotY: 0.12 },
  { model: 'power_box_01', x: -8.0, z: -1.95, y: 1.2, rotY: E },
  { model: 'utility_box_01', x: -6.3, z: 1.15, rotY: N, solid: true },
  { model: 'retro_multimeter', x: -4.85, z: -0.5, y: BENCH_TOP, rotY: 0.3 },
  { model: 'metal_stool_01', x: -4.9, z: 0.15, solid: true },
  { model: 'tool_cart', x: -7.6, z: -4.4, rotY: E, solid: true },

  // --- Control room: interior x -6.8..4.4, z -15.0..-6.2 ---
  // Receiver console monitors (the tuning marker sits between them).
  { model: 'Television_01', x: -6.2, z: -8.42, y: 1.15 },
  { model: 'Television_01', x: -4.6, z: -8.42, y: 1.15, rotY: -0.08 },
  // Archive terminal screen faces the room; operator chair in front.
  { model: 'Television_01', x: 0.6, z: -10.82, y: 1.25 },
  { model: 'SchoolChair_01', x: 0.65, z: -9.55, rotY: N - 0.15 },
  // Recorder desk against the south wall.
  { model: 'metal_office_desk', x: 1.45, z: -6.75, rotY: N, solid: true },
  { model: 'cassette_player', x: 1.0, z: -7.0, y: DESK_TOP, rotY: 1.77 },
  { model: 'clipboard', x: 1.7, z: -6.85, y: DESK_TOP, rotY: 0.3 },
  { model: 'desk_lamp_arm_01', x: 2.25, z: -6.55, y: DESK_TOP, rotY: 2.6 },
  // Operations desk in the middle of the room.
  { model: 'metal_office_desk', x: -3.6, z: -11.1, solid: true },
  { model: 'Television_01', x: -3.9, z: -11.3, y: DESK_TOP, rotY: 0.1 },
  { model: 'clipboard', x: -2.9, z: -11.0, y: DESK_TOP, rotY: -0.4 },
  { model: 'SchoolChair_01', x: -3.8, z: -10.18, rotY: N + 0.3 },
  // Chart table: radio set and two chairs (the lamp blocked the monitors).
  { model: 'vintage_radio_transceiver', x: -3.2, z: -13.75, y: CHART_TOP, rotY: 0.1 },
  { model: 'SchoolChair_01', x: -2.0, z: -12.55, rotY: N - 0.1 },
  { model: 'SchoolChair_01', x: -3.3, z: -12.55, rotY: N + 0.2 },
  // Storage along the west wall.
  { model: 'worn_metal_rack', x: -6.48, z: -11.4, rotY: E, solid: true },
  { model: 'drawer_cabinet', x: -6.53, z: -12.8, rotY: E, solid: true },
  { model: 'utility_box_01', x: -6.5, z: -6.5, rotY: N, solid: true },
  // Spare boxes by the archive doorway.
  { model: 'cardboard_box_01', x: 4.0, z: -8.4, rotY: 0.3, solid: true },
  { model: 'cardboard_box_01', x: 4.02, z: -8.38, y: 0.34, rotY: -0.2 },
  { model: 'wooden_crate_01', x: 3.9, z: -7.4, rotY: W, solid: true },
  { model: 'wall_clock', x: 3.2, z: -6.225, y: 2.4, rotY: N },
  { model: 'security_camera_01', x: 4.1, z: -14.7, y: 3.2, rotY: -0.7 },
  // South wall, west of the corridor door: reference books.
  { model: 'wooden_bookshelf_worn', x: -4.6, z: -6.53, rotY: N, solid: true },

  // --- Archive: interior x 5.0..9.6, z -14.6..-8.2 ---
  { model: 'worn_metal_rack', x: 5.65, z: -14.28, solid: true },
  { model: 'worn_metal_rack', x: 6.6, z: -14.28, solid: true },
  { model: 'worn_metal_rack', x: 7.55, z: -14.28, solid: true },
  { model: 'worn_metal_rack', x: 8.5, z: -14.28, solid: true },
  { model: 'worn_metal_rack', x: 9.28, z: -12.4, rotY: W, solid: true },
  { model: 'worn_metal_rack', x: 9.28, z: -11.45, rotY: W, solid: true },
  { model: 'worn_metal_rack', x: 9.28, z: -10.5, rotY: W, solid: true },
  { model: 'metal_office_desk', x: 7.4, z: -12.85, solid: true },
  { model: 'Television_01', x: 7.2, z: -13.05, y: DESK_TOP },
  { model: 'clipboard', x: 8.1, z: -12.75, y: DESK_TOP, rotY: 0.5 },
  { model: 'SchoolChair_01', x: 7.25, z: -11.95, rotY: N },
  { model: 'industrial_storage_cart', x: 5.75, z: -12.75, rotY: E, solid: true },
  { model: 'cardboard_box_01', x: 6.0, z: -9.9, rotY: 0.4, solid: true },
  { model: 'cardboard_box_01', x: 8.6, z: -8.55, rotY: -0.2, solid: true },
  { model: 'cardboard_box_01', x: 5.98, z: -9.88, y: 0.34, rotY: 1.2 },
];

/** Footprint of a prop after its yaw, as the axis-aligned box that contains it. */
export function propFootprint(prop: PropPlacement): { width: number; depth: number } {
  const [w, , d] = MODEL_SIZES[prop.model];
  const angle = prop.rotY ?? 0;
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  return { width: w * c + d * s, depth: w * s + d * c };
}

/** Solid floor props become flat colliders, slightly inset so edges feel fair. */
export function propColliders(props: readonly PropPlacement[] = PROPS): Aabb[] {
  return props
    .filter((prop) => prop.solid === true && (prop.y ?? 0) <= 0.001)
    .map((prop) => {
      const { width, depth } = propFootprint(prop);
      return aabbFromCenter(prop.x, prop.z, width * 0.92, depth * 0.92);
    });
}
