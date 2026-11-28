/**
 * Chapter 1 narrative content. Presentation reads this; no text is owned by a
 * panel, interactable or renderer.
 */

export const INVESTIGATOR_CALLSIGN = 'WREN' as const;

export interface TransmissionSpec {
  readonly label: string;
  readonly source: string;
  readonly timestamp: string;
  readonly frequency: string;
  /** One recorded line per file, same naming rule as the audio logs. */
  readonly audioBase: string;
  readonly transcript: readonly string[];
}

/** Heard before the player enters. It repeats the phrase the station will use. */
export const OPENING_TRANSMISSION = {
  label: 'INCOMING TRANSMISSION',
  source: 'Field receiver — unattended',
  timestamp: 'now',
  frequency: '44.700 MHz',
  audioBase: 'audio/opening-2312',
  transcript: [
    '"Field investigator. Your telemetry stopped at 23:12."',
    '"Confirm you are receiving. Reply on the old band."',
  ],
} as const satisfies TransmissionSpec;

export interface AudioLogSpec {
  readonly id: string;
  readonly title: string;
  readonly source: string;
  readonly timestamp: string;
  /** One recorded line per file: `${audioBase}-1.mp3`, `${audioBase}-2.mp3`, … */
  readonly audioBase: string;
  readonly transcript: readonly string[];
}

export const AUDIO_LOGS = [
  {
    id: 'audio-reception-2341',
    title: 'Reception recorder',
    source: 'Reception desk — M. Alder',
    timestamp: '14 March · 23:41',
    audioBase: 'audio/log-reception-2341',
    transcript: [
      '"Alder, reception. The board is still live after the shutdown order."',
      '"I logged an arrival at 23:40. I did not see anyone come through the door."',
      '"If you are hearing this, do not answer the array."',
    ],
  },
  {
    id: 'audio-control-2316',
    title: 'Array control recorder',
    source: 'Control room — M. Alder',
    timestamp: '14 March · 23:16',
    audioBase: 'audio/log-control-2316',
    transcript: [
      '"The array is repeating a header we have not sent."',
      '"I have cut the input cable. It can receive, but it cannot answer."',
      '"If it asks for a reply, do not give it one."',
    ],
  },
] as const satisfies readonly AudioLogSpec[];

export type AudioLogEntry = (typeof AUDIO_LOGS)[number];
export type AudioLogId = AudioLogEntry['id'];

export function audioLogById(id: string): AudioLogEntry | undefined {
  return AUDIO_LOGS.find((log) => log.id === id);
}

export interface ChapterObjectiveSpec {
  readonly id: string;
  readonly label: string;
}

/** The chapter ends only when every objective is done. */
export const CHAPTER_OBJECTIVES = [
  { id: 'power', label: 'Restore power to the corridor' },
  { id: 'receiver', label: 'Tune the receiver to the array carrier' },
  { id: 'archive', label: 'Match the recovered header to the archive record' },
  { id: 'archive-link', label: 'Connect the recovered transmission to the archive log' },
] as const satisfies readonly ChapterObjectiveSpec[];

export type ObjectiveId = (typeof CHAPTER_OBJECTIVES)[number]['id'];

export interface ChapterRevealSpec {
  readonly title: string;
  readonly label: string;
  readonly timestamp: string;
  readonly frequency: string;
  /** One recorded line per file, same naming rule as the audio logs. */
  readonly audioBase: string;
  readonly transcript: readonly string[];
  readonly closing: string;
  /** Sources that set up this reveal; each one is available before it fires. */
  readonly foreshadowedBy: readonly string[];
}

export const CHAPTER_REVEAL = {
  title: 'END OF CHAPTER 1 — THE ARRIVAL',
  label: 'FINAL TRANSMISSION',
  timestamp: '23:12',
  frequency: '44.700 MHz',
  audioBase: 'audio/reveal-2312',
  transcript: [
    `"Field investigator ${INVESTIGATOR_CALLSIGN}. Your telemetry stopped at 23:12."`,
    '"You are still receiving."',
  ],
  closing:
    'LOG 09-114 listed no addressee. The final copy does. The archive was waiting for a name.',
  foreshadowedBy: [
    'opening-transmission',
    'audio-reception-2341',
    'audio-control-2316',
    'ev-signin-sheet',
    'ev-archive-log',
    'ev-maintenance-note',
  ],
} as const satisfies ChapterRevealSpec;

export interface ChapterCreditsSpec {
  readonly title: string;
  readonly lines: readonly string[];
  readonly closing: string;
}

/** Shown once the reveal is closed. No new plot information belongs here. */
export const CHAPTER_CREDITS = {
  title: 'CHAPTER 1 COMPLETE',
  lines: [
    'THE LOST SIGNAL',
    'Chapter 1 — The Arrival',
    '',
    'A browser mystery built with OpenCode.',
    'Three.js · TypeScript · Vite',
  ],
  closing:
    'The station holds its breath. Chapter 2 is not part of this build; the signal ends here.',
} as const satisfies ChapterCreditsSpec;
