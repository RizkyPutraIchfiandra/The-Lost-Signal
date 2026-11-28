import {
  CONNECTIONS,
  connectionFor,
  evidenceById,
  isEvidenceId,
  type ConnectionEntry,
  type ConnectionId,
  type EvidenceId,
  type StoryFlagId,
} from '../content/chapter1/evidence';

/** Raw form shared with persistence; IDs are validated on restore. */
export interface EvidenceSeed {
  readonly evidence: readonly string[];
  readonly connections: readonly string[];
}

export interface EvidenceState {
  readonly evidence: readonly EvidenceId[];
  readonly connections: readonly ConnectionId[];
  readonly flags: readonly StoryFlagId[];
}

export type ConnectOutcome = 'connected' | 'already' | 'invalid' | 'incomplete';

export interface ConnectResult {
  readonly outcome: ConnectOutcome;
  readonly connection: ConnectionEntry | null;
}

export interface EvidenceStore {
  state(): EvidenceState;
  collect(id: string): boolean;
  has(id: string): boolean;
  connect(a: string, b: string): ConnectResult;
  subscribe(listener: (state: EvidenceState) => void): () => void;
}

function deriveFlags(connections: readonly ConnectionId[]): readonly StoryFlagId[] {
  return CONNECTIONS.filter((connection) => connections.includes(connection.id)).map(
    (connection) => connection.flag,
  );
}

/** Unknown or duplicated IDs are dropped, so a stale save cannot add content. */
function restore(seed: EvidenceSeed | undefined): EvidenceState {
  const evidence: EvidenceId[] = [];
  for (const id of seed?.evidence ?? []) {
    if (isEvidenceId(id) && !evidence.includes(id)) evidence.push(id);
  }

  const connections: ConnectionId[] = [];
  for (const id of seed?.connections ?? []) {
    const connection = CONNECTIONS.find((entry) => entry.id === id);
    if (connection === undefined || connections.includes(connection.id)) continue;
    const complete = connection.clues.every((clue) =>
      evidence.some((collected) => collected === clue),
    );
    if (complete) connections.push(connection.id);
  }

  return { evidence, connections, flags: deriveFlags(connections) };
}

export function createEvidenceStore(seed?: EvidenceSeed): EvidenceStore {
  let state = restore(seed);
  const listeners = new Set<(state: EvidenceState) => void>();

  function publish(): void {
    for (const listener of [...listeners]) listener(state);
  }

  return {
    state(): EvidenceState {
      return state;
    },

    collect(id: string): boolean {
      const entry = evidenceById(id);
      if (entry === undefined || state.evidence.includes(entry.id)) return false;
      state = { ...state, evidence: [...state.evidence, entry.id] };
      publish();
      return true;
    },

    has(id: string): boolean {
      return state.evidence.some((collected) => collected === id);
    },

    connect(a: string, b: string): ConnectResult {
      if (a === b || !state.evidence.some((id) => id === a) || !state.evidence.some((id) => id === b)) {
        return { outcome: 'incomplete', connection: null };
      }

      const connection = connectionFor(a, b);
      if (connection === undefined) return { outcome: 'invalid', connection: null };
      if (state.connections.includes(connection.id)) {
        return { outcome: 'already', connection };
      }

      state = {
        ...state,
        connections: [...state.connections, connection.id],
        flags: deriveFlags([...state.connections, connection.id]),
      };
      publish();
      return { outcome: 'connected', connection };
    },

    subscribe(listener: (state: EvidenceState) => void): () => void {
      listeners.add(listener);
      return (): void => {
        listeners.delete(listener);
      };
    },
  };
}
