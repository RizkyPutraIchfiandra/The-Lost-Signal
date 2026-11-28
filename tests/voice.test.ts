import { describe, expect, it } from 'vitest';
import { audioFiles } from '../src/audio/voice';
import { CHAPTER_REVEAL, AUDIO_LOGS } from '../src/content/chapter1/narrative';

describe('recorded voice lines', () => {
  it('builds one file per transcript line', () => {
    expect(audioFiles('audio/log-reception-2341', 3)).toEqual([
      '/audio/log-reception-2341-1.mp3',
      '/audio/log-reception-2341-2.mp3',
      '/audio/log-reception-2341-3.mp3',
    ]);
    expect(audioFiles('audio/x', 0)).toEqual([]);
    expect(audioFiles('audio/x', -2)).toEqual([]);
  });

  it('gives every playable transcript an audio base', () => {
    for (const log of AUDIO_LOGS) {
      expect(log.audioBase.length).toBeGreaterThan(0);
      expect(audioFiles(log.audioBase, log.transcript.length)).toHaveLength(
        log.transcript.length,
      );
    }
    expect(CHAPTER_REVEAL.audioBase.length).toBeGreaterThan(0);
  });
});
