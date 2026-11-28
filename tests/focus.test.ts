import { describe, expect, it } from 'vitest';
import { holdsPointerLock, reduceFocus, type FocusState } from '../src/input/focus';

const playing: FocusState = { mode: 'playing' };
const paused: FocusState = { mode: 'paused' };
const journal: FocusState = { mode: 'journal' };
const inspecting: FocusState = { mode: 'inspect' };
const puzzle: FocusState = { mode: 'puzzle' };
const reveal: FocusState = { mode: 'reveal' };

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

  it('opens a puzzle only from playing and returns there when closed', () => {
    expect(reduceFocus(playing, 'openPuzzle')).toEqual({ mode: 'puzzle' });
    expect(reduceFocus(puzzle, 'closePuzzle')).toEqual({ mode: 'playing' });
    expect(reduceFocus(inspecting, 'openPuzzle')).toBe(inspecting);
    expect(reduceFocus(playing, 'closePuzzle')).toBe(playing);
  });

  it('keeps a puzzle modal and lets Esc pause out of it', () => {
    expect(reduceFocus(puzzle, 'toggleJournal')).toBe(puzzle);
    expect(reduceFocus(puzzle, 'resume')).toBe(puzzle);
    expect(reduceFocus(puzzle, 'lockLost')).toBe(puzzle);
    expect(reduceFocus(puzzle, 'pause')).toEqual({ mode: 'paused' });
  });

  it('pauses out of inspection, because Esc always opens pause', () => {
    expect(reduceFocus(inspecting, 'pause')).toEqual({ mode: 'paused' });
  });

  it('ignores a lock loss during inspection; the mouse is already released', () => {
    expect(reduceFocus(inspecting, 'lockLost')).toBe(inspecting);
  });

  it('opens the chapter reveal only from playing and closes back to playing', () => {
    expect(reduceFocus(playing, 'openReveal')).toEqual({ mode: 'reveal' });
    expect(reduceFocus(reveal, 'closeReveal')).toEqual({ mode: 'playing' });
    expect(reduceFocus(journal, 'openReveal')).toBe(journal);
    expect(reduceFocus(playing, 'closeReveal')).toBe(playing);
  });

  it('lets Esc pause out of the reveal but keeps it modal to journal and resume', () => {
    expect(reduceFocus(reveal, 'pause')).toEqual({ mode: 'paused' });
    expect(reduceFocus(reveal, 'toggleJournal')).toBe(reveal);
    expect(reduceFocus(reveal, 'resume')).toBe(reveal);
  });
});

describe('holdsPointerLock', () => {
  it('only lets the playing mode hold the pointer', () => {
    expect(holdsPointerLock('playing')).toBe(true);
    expect(holdsPointerLock('paused')).toBe(false);
    expect(holdsPointerLock('journal')).toBe(false);
    expect(holdsPointerLock('inspect')).toBe(false);
    expect(holdsPointerLock('puzzle')).toBe(false);
    expect(holdsPointerLock('reveal')).toBe(false);
  });
});
