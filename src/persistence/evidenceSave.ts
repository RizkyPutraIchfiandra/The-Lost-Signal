import { isConnectionId, isEvidenceId } from '../content/chapter1/evidence';
import type { EvidenceSeed } from '../evidence/store';

export const EVIDENCE_SAVE_KEY = 'the-lost-signal:chapter1-evidence';
export const EVIDENCE_SAVE_VERSION = 1;

/** The small part of Storage we need, so tests do not require a browser. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

/** A wrong version starts a fresh chapter instead of guessing at old fields. */
export function parseEvidenceSave(raw: string | null): EvidenceSeed | null {
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || parsed.version !== EVIDENCE_SAVE_VERSION) return null;

  return {
    evidence: unique(stringArray(parsed.evidence).filter(isEvidenceId)),
    connections: unique(stringArray(parsed.connections).filter(isConnectionId)),
  };
}

export function serializeEvidenceSave(seed: EvidenceSeed): string {
  return JSON.stringify({
    version: EVIDENCE_SAVE_VERSION,
    evidence: seed.evidence,
    connections: seed.connections,
  });
}

/** Blocked or unavailable storage must not break play. */
export function browserStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadEvidenceSave(storage: StorageLike | null): EvidenceSeed | null {
  if (storage === null) return null;
  try {
    return parseEvidenceSave(storage.getItem(EVIDENCE_SAVE_KEY));
  } catch {
    return null;
  }
}

export function saveEvidenceSave(storage: StorageLike | null, seed: EvidenceSeed): void {
  if (storage === null) return;
  try {
    storage.setItem(EVIDENCE_SAVE_KEY, serializeEvidenceSave(seed));
  } catch {
    // A full or blocked quota only costs the save, never the session.
  }
}
