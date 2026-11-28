import { CHAPTER_OBJECTIVES, type ObjectiveId } from '../content/chapter1/narrative';

export interface ChapterProgress {
  readonly power: boolean;
  readonly receiver: boolean;
  readonly archive: boolean;
  readonly archiveLink: boolean;
}

export interface ObjectiveStatus {
  readonly id: ObjectiveId;
  readonly label: string;
  readonly done: boolean;
}

const PROGRESS_KEY: Record<ObjectiveId, keyof ChapterProgress> = {
  power: 'power',
  receiver: 'receiver',
  archive: 'archive',
  'archive-link': 'archiveLink',
};

export function objectiveStatuses(progress: ChapterProgress): readonly ObjectiveStatus[] {
  return CHAPTER_OBJECTIVES.map((objective) => ({
    ...objective,
    done: progress[PROGRESS_KEY[objective.id]],
  }));
}

/** All documented objectives are required; there is no optional branch. */
export function chapterReady(progress: ChapterProgress): boolean {
  return objectiveStatuses(progress).every((objective) => objective.done);
}
