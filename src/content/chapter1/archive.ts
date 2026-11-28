/** Archive content for chapter 1. Rules and UI both read this; neither owns it. */

export interface ArchiveRecord {
  readonly id: string;
  readonly label: string;
  readonly timestamp: string;
  readonly frequency: string;
  readonly body: readonly string[];
}

/**
 * The recovered header is the matching key. It is displayed in the archive
 * panel, so the puzzle is fair even if the receiver transcript was missed.
 */
export const ARCHIVE_HEADER = {
  timestamp: '23:12',
  frequency: '44.700 MHz',
  phrase: 'Your telemetry stopped',
} as const;

export const ARCHIVE_RECORDS = [
  {
    id: 'log-09-098',
    label: 'LOG 09-098',
    timestamp: '22:58',
    frequency: '44.700 MHz',
    body: [
      '"Carrier test on the old band. All clear."',
      'Logged by: array control. Routing: station internal.',
    ],
  },
  {
    id: 'log-09-107',
    label: 'LOG 09-107',
    timestamp: '23:07',
    frequency: '41.200 MHz',
    body: [
      '"Ventilation check complete. No unusual draw on the ring."',
      'Logged by: M. Alder. Routing: station internal.',
    ],
  },
  {
    id: 'log-09-114',
    label: 'LOG 09-114',
    timestamp: '23:12',
    frequency: '44.700 MHz',
    body: [
      '"Station 09, this is the array. Your telemetry stopped at 23:12."',
      '"Confirm you are receiving. Reply on the old band."',
      'Routing header: field investigator. Addressee name withheld from this copy.',
    ],
  },
  {
    id: 'log-09-118',
    label: 'LOG 09-118',
    timestamp: '23:18',
    frequency: '44.700 MHz',
    body: [
      '"Repeat request sent on the old band. No acknowledgement."',
      'Logged by: array control. Routing: station internal.',
    ],
  },
  {
    id: 'log-09-121',
    label: 'LOG 09-121',
    timestamp: '23:40',
    frequency: '41.200 MHz',
    body: [
      '"Sign-in log cross-check. One arrival after the shutdown."',
      'Logged by: reception. Routing: station internal.',
    ],
  },
] as const satisfies readonly ArchiveRecord[];

export type ArchiveRecordSpec = (typeof ARCHIVE_RECORDS)[number];
export type ArchiveRecordId = ArchiveRecordSpec['id'];

/** Stable identity, never the rendered label or body text. */
export const ARCHIVE_TARGET_ID: ArchiveRecordId = 'log-09-114';

export function recordById(id: string): ArchiveRecordSpec | undefined {
  return ARCHIVE_RECORDS.find((record) => record.id === id);
}
