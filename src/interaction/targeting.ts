/** Typed contract shared by content, rendering, UI and game rules. */
export interface Interactable {
  readonly id: string;
  readonly label: string;
  readonly details: readonly string[];
}

/** Nearest-first ray hits; `interactableId` is null for scenery. */
export interface RayPick {
  readonly interactableId: string | null;
  readonly distance: number;
}

export const INTERACT_RANGE = 2.2;

/**
 * Only the nearest hit counts. A wall between the camera and a clue blocks the
 * prompt, so the player is never invited to inspect something they cannot see.
 */
export function resolveTarget<T extends Interactable>(
  picks: readonly RayPick[],
  range: number,
  catalog: readonly T[],
): T | null {
  const nearest = picks[0];
  if (nearest === undefined) return null;
  if (nearest.interactableId === null) return null;
  if (nearest.distance > range) return null;
  return catalog.find((item) => item.id === nearest.interactableId) ?? null;
}

export function promptFor(target: Interactable | null, verb = 'Inspect'): string | null {
  return target === null ? null : `E — ${verb} ${target.label}`;
}
