export type FocusMode = 'playing' | 'paused' | 'journal' | 'inspect' | 'puzzle' | 'reveal';

export type FocusEvent =
  | 'pause'
  | 'resume'
  | 'toggleJournal'
  | 'lockLost'
  | 'inspect'
  | 'closeInspect'
  | 'openPuzzle'
  | 'closePuzzle'
  | 'openReveal'
  | 'closeReveal';

export interface FocusState {
  readonly mode: FocusMode;
}

/**
 * Single owner of what the player can do. Only `playing` may hold pointer lock,
 * so every panel and every unexpected unlock funnels through here.
 */
export function reduceFocus(state: FocusState, event: FocusEvent): FocusState {
  switch (event) {
    case 'pause':
      // Esc always opens pause, from play or from the journal.
      return state.mode === 'paused' ? state : { mode: 'paused' };
    case 'lockLost':
      return state.mode === 'playing' ? { mode: 'paused' } : state;
    case 'resume':
      return state.mode === 'paused' ? { mode: 'playing' } : state;
    case 'toggleJournal':
      if (state.mode === 'playing') return { mode: 'journal' };
      if (state.mode === 'journal') return { mode: 'playing' };
      return state;
    case 'inspect':
      return state.mode === 'playing' ? { mode: 'inspect' } : state;
    case 'closeInspect':
      return state.mode === 'inspect' ? { mode: 'playing' } : state;
    case 'openPuzzle':
      return state.mode === 'playing' ? { mode: 'puzzle' } : state;
    case 'closePuzzle':
      return state.mode === 'puzzle' ? { mode: 'playing' } : state;
    case 'openReveal':
      return state.mode === 'playing' ? { mode: 'reveal' } : state;
    case 'closeReveal':
      return state.mode === 'reveal' ? { mode: 'playing' } : state;
  }
}

export function holdsPointerLock(mode: FocusMode): boolean {
  return mode === 'playing';
}
