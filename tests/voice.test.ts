import { afterEach, describe, expect, it, vi } from 'vitest';
import { audioFiles, createVoice } from '../src/audio/voice';
import { CHAPTER_REVEAL, AUDIO_LOGS, OPENING_TRANSMISSION } from '../src/content/chapter1/narrative';

class FakeAudio {
  static instances: FakeAudio[] = [];
  static rejectPlay = false;
  volume = 1;
  paused = false;
  private readonly listeners = new Map<string, () => void>();

  constructor(readonly src: string) {
    FakeAudio.instances.push(this);
  }

  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, listener);
  }

  play(): Promise<void> {
    if (FakeAudio.rejectPlay) {
      FakeAudio.rejectPlay = false;
      return Promise.reject(new Error('blocked'));
    }
    return Promise.resolve();
  }

  pause(): void {
    this.paused = true;
  }

  end(): void {
    this.listeners.get('ended')?.();
  }

  fail(): void {
    this.listeners.get('error')?.();
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  FakeAudio.instances = [];
  FakeAudio.rejectPlay = false;
});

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

  it('follows the deployed base path', () => {
    expect(audioFiles('audio/x', 2, '/station/')).toEqual([
      '/station/audio/x-1.mp3',
      '/station/audio/x-2.mp3',
    ]);
    expect(audioFiles('audio/x', 1, '/station')).toEqual(['/station/audio/x-1.mp3']);
  });

  it('gives every playable transcript an audio base', () => {
    expect(OPENING_TRANSMISSION.audioBase.length).toBeGreaterThan(0);
    expect(audioFiles(OPENING_TRANSMISSION.audioBase, OPENING_TRANSMISSION.transcript.length)).toHaveLength(
      OPENING_TRANSMISSION.transcript.length,
    );
    for (const log of AUDIO_LOGS) {
      expect(log.audioBase.length).toBeGreaterThan(0);
      expect(audioFiles(log.audioBase, log.transcript.length)).toHaveLength(
        log.transcript.length,
      );
    }
    expect(CHAPTER_REVEAL.audioBase.length).toBeGreaterThan(0);
  });
});

describe('voice queue', () => {
  it('reports the active line and clears it when the log finishes', () => {
    vi.stubGlobal('Audio', FakeAudio);
    const seen: (number | null)[] = [];
    const voice = createVoice();

    voice.play('audio/x', 3, (index) => seen.push(index));
    expect(FakeAudio.instances.map((audio) => audio.src)).toEqual(['/audio/x-1.mp3']);

    FakeAudio.instances[0]?.end();
    expect(FakeAudio.instances.map((audio) => audio.src)).toEqual([
      '/audio/x-1.mp3',
      '/audio/x-2.mp3',
    ]);

    FakeAudio.instances[1]?.end();
    FakeAudio.instances[2]?.end();

    expect(seen).toEqual([0, 1, 2, null]);
    voice.dispose();
  });

  it('skips a file that fails and stops cleanly', () => {
    vi.stubGlobal('Audio', FakeAudio);
    const seen: (number | null)[] = [];
    const voice = createVoice();

    voice.play('audio/x', 2, (index) => seen.push(index));
    FakeAudio.instances[0]?.fail();
    expect(FakeAudio.instances).toHaveLength(2);

    voice.stop();
    expect(seen).toEqual([0, 1, null]);
    expect(FakeAudio.instances[1]?.paused).toBe(true);
  });

  it('advances once when a file errors and its play() rejects', async () => {
    FakeAudio.rejectPlay = true;
    vi.stubGlobal('Audio', FakeAudio);
    const seen: (number | null)[] = [];
    const voice = createVoice();

    voice.play('audio/x', 2, (index) => seen.push(index));
    FakeAudio.instances[0]?.fail();
    await Promise.resolve();
    await Promise.resolve();

    expect(FakeAudio.instances).toHaveLength(2);
    expect(seen).toEqual([0, 1]);

    FakeAudio.instances[1]?.end();
    expect(seen).toEqual([0, 1, null]);
    voice.dispose();
  });
});
