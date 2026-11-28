import { describe, expect, it } from 'vitest';
import { holdsPointerLock, reduceFocus, type FocusState } from '../src/input/focus';

const playing: FocusState = { mode: 'playing' };
const paused: FocusState = { mode: 'paused' };
const journal: FocusState = { mode: 'journal' };

describe('reduceFocus', () => {
  it('pauses from playing', () => {
    expect(reduceFocus(playing, 'pause')).toEqual({ mode: 'paused' });
  });

  it('pauses from the journal, because Esc always opens pause', () => {
    expect(reduceFocus(journal, 'pause')).toEqual({ mode: 'paused' });
  });

  it('ignores pause while already paused', () => {
    expect(reduceFocus(paused, 'pause')).toBe(paused);
  });

  it('treats an unexpected pointer-lock loss as a pause', () => {
    expect(reduceFocus(playing, 'lockLost')).toEqual({ mode: 'paused' });
  });

  it('does not let a lock loss disturb other modes', () => {
    expect(reduceFocus(paused, 'lockLost')).toBe(paused);
    expect(reduceFocus(journal, 'lockLost')).toBe(journal);
  });

  it('resumes only from paused', () => {
    expect(reduceFocus(paused, 'resume')).toEqual({ mode: 'playing' });
    expect(reduceFocus(journal, 'resume')).toBe(journal);
  });

  it('toggles the journal from playing and back', () => {
    const opened = reduceFocus(playing, 'toggleJournal');
    expect(opened).toEqual({ mode: 'journal' });
    expect(reduceFocus(opened, 'toggleJournal')).toEqual({ mode: 'playing' });
  });

  it('ignores the journal toggle while paused', () => {
    expect(reduceFocus(paused, 'toggleJournal')).toBe(paused);
  });
});

describe('holdsPointerLock', () => {
  it('only lets the playing mode hold the pointer', () => {
    expect(holdsPointerLock('playing')).toBe(true);
    expect(holdsPointerLock('paused')).toBe(false);
    expect(holdsPointerLock('journal')).toBe(false);
  });
});
