import { describe, expect, it } from 'vitest';
import { holdsPointerLock, reduceFocus, type FocusState } from '../src/input/focus';

const playing: FocusState = { mode: 'playing' };
const paused: FocusState = { mode: 'paused' };
const journal: FocusState = { mode: 'journal' };
const inspecting: FocusState = { mode: 'inspect' };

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

  it('opens inspection only from playing and closes it back to playing', () => {
    expect(reduceFocus(playing, 'inspect')).toEqual({ mode: 'inspect' });
    expect(reduceFocus(inspecting, 'closeInspect')).toEqual({ mode: 'playing' });
  });

  it('does not open or close inspection from the wrong mode', () => {
    expect(reduceFocus(paused, 'inspect')).toBe(paused);
    expect(reduceFocus(journal, 'inspect')).toBe(journal);
    expect(reduceFocus(playing, 'closeInspect')).toBe(playing);
  });

  it('keeps inspection modal against journal and resume', () => {
    expect(reduceFocus(inspecting, 'toggleJournal')).toBe(inspecting);
    expect(reduceFocus(inspecting, 'resume')).toBe(inspecting);
  });

  it('pauses out of inspection, because Esc always opens pause', () => {
    expect(reduceFocus(inspecting, 'pause')).toEqual({ mode: 'paused' });
  });

  it('ignores a lock loss during inspection; the mouse is already released', () => {
    expect(reduceFocus(inspecting, 'lockLost')).toBe(inspecting);
  });
});

describe('holdsPointerLock', () => {
  it('only lets the playing mode hold the pointer', () => {
    expect(holdsPointerLock('playing')).toBe(true);
    expect(holdsPointerLock('paused')).toBe(false);
    expect(holdsPointerLock('journal')).toBe(false);
    expect(holdsPointerLock('inspect')).toBe(false);
  });
});
