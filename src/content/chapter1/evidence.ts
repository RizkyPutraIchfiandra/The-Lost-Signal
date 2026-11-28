import { ARCHIVE_TARGET_ID, recordById } from './archive';
import { TUNING_TRANSMISSION } from '../../puzzles/tuning';

/**
 * Evidence content for chapter 1. Records are collected from readable objects
 * and puzzle completions; the journal and board only read this catalog.
 */
export interface EvidenceSpec {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly source: string;
  readonly chapter: number;
  readonly relatedClueIds: readonly string[];
  readonly transcript?: readonly string[];
}

export const EVIDENCE = [
  {
    id: 'ev-signin-sheet',
    title: 'Sign-in sheet',
    description:
      'The last line is dated 14 March. The name is smudged, but the arrival time is legible: 23:40, forty minutes after the final transmission.',
    source: 'Reception — sign-in sheet',
    chapter: 1,
    relatedClueIds: ['ev-closure-notice', 'ev-archive-log'],
  },
  {
    id: 'ev-closure-notice',
    title: 'Closure notice',
    description:
      'Station 09 is scheduled for decommissioning, and all transmissions are to cease at 23:00. The date has been overwritten twice.',
    source: 'Reception — closure notice',
    chapter: 1,
    relatedClueIds: ['ev-signin-sheet', 'ev-archive-log'],
  },
  {
    id: 'ev-maintenance-note',
    title: 'Maintenance note',
    description:
      'A warning not to answer the array if it returns, with a pencilled service line recording the 44.700 MHz carrier and ±0.050 drift tolerance.',
    source: 'Control room — maintenance note',
    chapter: 1,
    relatedClueIds: ['ev-receiver-transcript', 'ev-signin-sheet'],
  },
  {
    id: 'ev-receiver-transcript',
    title: 'Recovered transmission',
    description:
      'The receiver locked onto 44.700 MHz and recovered the array transmission. The recording is timestamped 23:12.',
    source: 'Control room — receiver console',
    chapter: 1,
    relatedClueIds: ['ev-maintenance-note', 'ev-archive-log'],
    transcript: TUNING_TRANSMISSION,
  },
  {
    id: 'ev-archive-log',
    title: 'Archive log 09-114',
    description:
      'The archive record for 23:12 on 44.700 MHz matches the recovered header. Its routing header names a field investigator.',
    source: 'Control room — archive terminal',
    chapter: 1,
    relatedClueIds: ['ev-receiver-transcript', 'ev-closure-notice', 'ev-signin-sheet'],
    transcript: recordById(ARCHIVE_TARGET_ID)?.body ?? [],
  },
] as const satisfies readonly EvidenceSpec[];

export type EvidenceEntry = (typeof EVIDENCE)[number];
export type EvidenceId = EvidenceEntry['id'];

export function evidenceById(id: string): EvidenceEntry | undefined {
  return EVIDENCE.find((entry) => entry.id === id);
}

export interface ConnectionSpec {
  readonly id: string;
  readonly clues: readonly [string, string];
  readonly flag: string;
  readonly title: string;
  readonly inference: string;
}

/** Correct pairings and the explicit inference each one unlocks. */
export const CONNECTIONS = [
  {
    id: 'link-array-archive',
    clues: ['ev-receiver-transcript', 'ev-archive-log'],
    flag: 'inference.transmission-archived',
    title: 'The array reply was archived',
    inference:
      'The recovered 23:12 transmission and LOG 09-114 share the same time, band and telemetry line. The array reply was recorded, not lost.',
  },
  {
    id: 'link-shutdown-contradiction',
    clues: ['ev-closure-notice', 'ev-archive-log'],
    flag: 'inference.post-shutdown-traffic',
    title: 'Traffic after the shutdown',
    inference:
      'The closure notice says transmissions ceased at 23:00, yet the archive holds a 23:12 transmission on 44.700 MHz. One of the two records is false.',
  },
  {
    id: 'link-late-arrival',
    clues: ['ev-signin-sheet', 'ev-archive-log'],
    flag: 'inference.late-arrival',
    title: 'An arrival after the reply',
    inference:
      'The sign-in sheet records an arrival at 23:40, twenty-eight minutes after the archived array transmission. Someone entered the station after it answered.',
  },
  {
    id: 'link-carrier-note',
    clues: ['ev-maintenance-note', 'ev-receiver-transcript'],
    flag: 'inference.carrier-confirmed',
    title: 'The note knew the carrier',
    inference:
      'The pencilled 44.700 MHz carrier in the maintenance note matches the frequency the receiver locked onto. Whoever wrote the warning knew the array was still transmitting.',
  },
] as const satisfies readonly ConnectionSpec[];

export type ConnectionEntry = (typeof CONNECTIONS)[number];
export type ConnectionId = ConnectionEntry['id'];
export type StoryFlagId = ConnectionEntry['flag'];

/** Order-insensitive lookup; the board may pin the pair in either order. */
export function connectionFor(a: string, b: string): ConnectionEntry | undefined {
  return CONNECTIONS.find(
    (connection) =>
      (connection.clues[0] === a && connection.clues[1] === b) ||
      (connection.clues[0] === b && connection.clues[1] === a),
  );
}

export function isEvidenceId(id: string): id is EvidenceId {
  return evidenceById(id) !== undefined;
}

export function connectionById(id: string): ConnectionEntry | undefined {
  return CONNECTIONS.find((connection) => connection.id === id);
}

export function isConnectionId(id: string): id is ConnectionId {
  return connectionById(id) !== undefined;
}
