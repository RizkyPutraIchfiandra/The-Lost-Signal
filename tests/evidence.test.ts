import { describe, expect, it, vi } from 'vitest';
import {
  CONNECTIONS,
  EVIDENCE,
  connectionById,
  connectionFor,
  evidenceById,
  isConnectionId,
  isEvidenceId,
} from '../src/content/chapter1/evidence';
import { createEvidenceStore } from '../src/evidence/store';
import {
  EVIDENCE_SAVE_KEY,
  EVIDENCE_SAVE_VERSION,
  browserStorage,
  loadEvidenceSave,
  parseEvidenceSave,
  saveEvidenceSave,
  serializeEvidenceSave,
  type StorageLike,
} from '../src/persistence/evidenceSave';

describe('evidence content', () => {
  it('uses unique stable ids for every record', () => {
    const ids = EVIDENCE.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('resolves every related clue id and keeps chapter 1 only', () => {
    for (const entry of EVIDENCE) {
      expect(entry.chapter).toBe(1);
      expect(evidenceById(entry.id)).toBe(entry);
      for (const clue of entry.relatedClueIds) {
        expect(isEvidenceId(clue), `${entry.id} -> ${clue}`).toBe(true);
      }
    }
  });

  it('defines connections over collected evidence with unique flags', () => {
    const flags = CONNECTIONS.map((connection) => connection.flag);
    expect(new Set(flags).size).toBe(flags.length);
    expect(new Set(CONNECTIONS.map((connection) => connection.id)).size).toBe(CONNECTIONS.length);

    for (const connection of CONNECTIONS) {
      for (const clue of connection.clues) {
        expect(isEvidenceId(clue), `${connection.id} -> ${clue}`).toBe(true);
      }
      expect(connectionById(connection.id)).toBe(connection);
      expect(isConnectionId(connection.id)).toBe(true);
    }
  });

  it('lists both sides of every connection in related clues', () => {
    for (const connection of CONNECTIONS) {
      const [a, b] = connection.clues;
      expect(evidenceById(a)?.relatedClueIds, `${a} -> ${b}`).toContain(b);
      expect(evidenceById(b)?.relatedClueIds, `${b} -> ${a}`).toContain(a);
    }
  });

  it('looks up a pairing in either order', () => {
    const connection = CONNECTIONS[0];
    if (connection === undefined) throw new Error('no connections');
    const [a, b] = connection.clues;
    expect(connectionFor(a, b)).toBe(connection);
    expect(connectionFor(b, a)).toBe(connection);
    expect(connectionFor(a, a)).toBeUndefined();
  });
});

describe('evidence store', () => {
  it('starts empty and ignores duplicates and unknown ids', () => {
    const store = createEvidenceStore();
    expect(store.state().evidence).toEqual([]);

    expect(store.collect('ev-signin-sheet')).toBe(true);
    expect(store.collect('ev-signin-sheet')).toBe(false);
    expect(store.collect('ev-not-real')).toBe(false);

    expect(store.state().evidence).toEqual(['ev-signin-sheet']);
    expect(store.has('ev-signin-sheet')).toBe(true);
    expect(store.has('ev-not-real')).toBe(false);
  });

  it('notifies only when something actually changes', () => {
    const store = createEvidenceStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.collect('ev-closure-notice');
    store.collect('ev-closure-notice');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.collect('ev-signin-sheet');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('rejects an invalid pairing without unlocking a flag', () => {
    const store = createEvidenceStore();
    store.collect('ev-signin-sheet');
    store.collect('ev-closure-notice');

    const result = store.connect('ev-signin-sheet', 'ev-closure-notice');
    expect(result.outcome).toBe('invalid');
    expect(result.connection).toBeNull();
    expect(store.state().connections).toEqual([]);
    expect(store.state().flags).toEqual([]);
  });

  it('requires both records before comparing them', () => {
    const store = createEvidenceStore();
    store.collect('ev-closure-notice');

    expect(store.connect('ev-closure-notice', 'ev-archive-log').outcome).toBe('incomplete');
    expect(store.connect('ev-closure-notice', 'ev-closure-notice').outcome).toBe('incomplete');
    expect(store.connect('ev-closure-notice', 'ev-not-real').outcome).toBe('incomplete');
  });

  it('unlocks the explicit inference and flag for a valid pair in either order', () => {
    const store = createEvidenceStore();
    store.collect('ev-closure-notice');
    store.collect('ev-archive-log');

    const result = store.connect('ev-archive-log', 'ev-closure-notice');
    expect(result.outcome).toBe('connected');
    expect(result.connection?.flag).toBe('inference.post-shutdown-traffic');
    expect(store.state().connections).toEqual(['link-shutdown-contradiction']);
    expect(store.state().flags).toEqual(['inference.post-shutdown-traffic']);
  });

  it('reports an existing link instead of duplicating it', () => {
    const store = createEvidenceStore();
    store.collect('ev-maintenance-note');
    store.collect('ev-receiver-transcript');

    expect(store.connect('ev-maintenance-note', 'ev-receiver-transcript').outcome).toBe('connected');
    expect(store.connect('ev-maintenance-note', 'ev-receiver-transcript').outcome).toBe('already');
    expect(store.state().connections).toEqual(['link-carrier-note']);
    expect(store.state().flags).toEqual(['inference.carrier-confirmed']);
  });

  it('restores only connections whose evidence is present', () => {
    const store = createEvidenceStore({
      evidence: ['ev-archive-log'],
      connections: ['link-array-archive', 'link-shutdown-contradiction'],
    });

    expect(store.state().evidence).toEqual(['ev-archive-log']);
    expect(store.state().connections).toEqual([]);
    expect(store.state().flags).toEqual([]);
  });

  it('restores a complete save and keeps duplicate collection idempotent', () => {
    const first = createEvidenceStore();
    first.collect('ev-receiver-transcript');
    first.collect('ev-receiver-transcript');
    first.collect('ev-archive-log');
    first.connect('ev-receiver-transcript', 'ev-archive-log');

    const second = createEvidenceStore({
      evidence: first.state().evidence,
      connections: first.state().connections,
    });

    expect(second.state().evidence).toEqual(['ev-receiver-transcript', 'ev-archive-log']);
    expect(second.state().connections).toEqual(['link-array-archive']);
    expect(second.state().flags).toEqual(['inference.transmission-archived']);
    expect(second.collect('ev-archive-log')).toBe(false);
    expect(second.state().evidence).toHaveLength(2);
  });
});

describe('evidence persistence', () => {
  it('round-trips a snapshot', () => {
    const raw = serializeEvidenceSave({
      evidence: ['ev-signin-sheet', 'ev-archive-log'],
      connections: ['link-late-arrival'],
    });
    expect(parseEvidenceSave(raw)).toEqual({
      evidence: ['ev-signin-sheet', 'ev-archive-log'],
      connections: ['link-late-arrival'],
    });
  });

  it('rejects missing, corrupt and outdated saves', () => {
    expect(parseEvidenceSave(null)).toBeNull();
    expect(parseEvidenceSave('not json')).toBeNull();
    expect(parseEvidenceSave('[]')).toBeNull();
    expect(parseEvidenceSave(JSON.stringify({ version: EVIDENCE_SAVE_VERSION, evidence: 'x' }))).toEqual({
      evidence: [],
      connections: [],
    });
    expect(parseEvidenceSave(JSON.stringify({ version: 99, evidence: [], connections: [] }))).toBeNull();
  });

  it('drops unknown ids and duplicate entries', () => {
    const raw = JSON.stringify({
      version: EVIDENCE_SAVE_VERSION,
      evidence: ['ev-signin-sheet', 'ev-signin-sheet', 'ev-not-real', 42],
      connections: ['link-late-arrival', 'link-late-arrival', 'link-not-real'],
    });
    expect(parseEvidenceSave(raw)).toEqual({
      evidence: ['ev-signin-sheet'],
      connections: ['link-late-arrival'],
    });
  });

  it('saves and loads through storage without exposing the version', () => {
    const memory = new Map<string, string>();
    const storage: StorageLike = {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => {
        memory.set(key, value);
      },
    };

    saveEvidenceSave(storage, { evidence: ['ev-signin-sheet'], connections: [] });
    expect(memory.get(EVIDENCE_SAVE_KEY)).toContain(`"version":${EVIDENCE_SAVE_VERSION}`);
    expect(loadEvidenceSave(storage)).toEqual({ evidence: ['ev-signin-sheet'], connections: [] });
  });

  it('survives missing or throwing storage', () => {
    expect(browserStorage()).toBeNull();
    expect(loadEvidenceSave(null)).toBeNull();
    expect(() => saveEvidenceSave(null, { evidence: [], connections: [] })).not.toThrow();

    const broken: StorageLike = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadEvidenceSave(broken)).toBeNull();
    expect(() => saveEvidenceSave(broken, { evidence: [], connections: [] })).not.toThrow();
  });
});
