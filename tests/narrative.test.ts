import { describe, expect, it } from 'vitest';
import {
  AUDIO_LOGS,
  CHAPTER_OBJECTIVES,
  CHAPTER_REVEAL,
  INVESTIGATOR_CALLSIGN,
  OPENING_TRANSMISSION,
  audioLogById,
} from '../src/content/chapter1/narrative';
import { chapterReady, objectiveStatuses, type ChapterProgress } from '../src/narrative/objectives';

const complete: ChapterProgress = {
  power: true,
  receiver: true,
  archive: true,
  archiveLink: true,
};

describe('chapter 1 narrative content', () => {
  it('opens with a transcript that establishes the phrase and the callsign', () => {
    expect(OPENING_TRANSMISSION.transcript.length).toBeGreaterThan(0);
    expect(OPENING_TRANSMISSION.transcript.join(' ')).toContain('telemetry stopped at 23:12');
    expect(INVESTIGATOR_CALLSIGN.length).toBeGreaterThan(0);
  });

  it('gives every audio log a stable id, source and transcript', () => {
    const ids = AUDIO_LOGS.map((log) => log.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const log of AUDIO_LOGS) {
      expect(audioLogById(log.id)).toBe(log);
      expect(log.source.length).toBeGreaterThan(0);
      expect(log.timestamp.length).toBeGreaterThan(0);
      expect(log.transcript.length).toBeGreaterThan(0);
    }
    expect(audioLogById('audio-not-real')).toBeUndefined();
  });

  it('keeps the reveal consistent with the opening phrase and callsign', () => {
    const reveal = CHAPTER_REVEAL.transcript.join(' ');
    expect(reveal).toContain(INVESTIGATOR_CALLSIGN);
    expect(reveal).toContain('23:12');
    expect(CHAPTER_REVEAL.timestamp).toBe('23:12');
    expect(CHAPTER_REVEAL.frequency).toBe(OPENING_TRANSMISSION.frequency);
  });

  it('documents a foreshadowing source for every clue used by the reveal', () => {
    expect(CHAPTER_REVEAL.foreshadowedBy).toContain('opening-transmission');
    expect(CHAPTER_REVEAL.foreshadowedBy).toContain('audio-control-2316');
    expect(CHAPTER_REVEAL.foreshadowedBy).toContain('ev-archive-log');
    expect(new Set(CHAPTER_REVEAL.foreshadowedBy).size).toBe(
      CHAPTER_REVEAL.foreshadowedBy.length,
    );
  });
});

describe('chapter objectives', () => {
  it('reports every objective as open before any progress', () => {
    const statuses = objectiveStatuses({
      power: false,
      receiver: false,
      archive: false,
      archiveLink: false,
    });
    expect(statuses).toHaveLength(CHAPTER_OBJECTIVES.length);
    expect(statuses.every((objective) => !objective.done)).toBe(true);
  });

  it('requires every documented objective before the chapter can end', () => {
    expect(chapterReady({ ...complete, power: false })).toBe(false);
    expect(chapterReady({ ...complete, receiver: false })).toBe(false);
    expect(chapterReady({ ...complete, archive: false })).toBe(false);
    expect(chapterReady({ ...complete, archiveLink: false })).toBe(false);
    expect(chapterReady(complete)).toBe(true);
  });

  it('marks each objective complete from its own progress flag', () => {
    const statuses = objectiveStatuses({ ...complete, archive: false });
    expect(statuses.filter((objective) => objective.done).map((objective) => objective.id)).toEqual([
      'power',
      'receiver',
      'archive-link',
    ]);
  });
});
