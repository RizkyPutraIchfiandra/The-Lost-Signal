import {
  ARCHIVE_HEADER,
  ARCHIVE_RECORDS,
  recordById,
  type ArchiveRecord,
} from '../content/chapter1/archive';
import {
  ARCHIVE_HINTS,
  ARCHIVE_OBJECTIVE,
  type ArchiveAttempt,
  type ArchivePuzzle,
} from '../puzzles/archive';
import { trapFocus } from './focusTrap';

/** Shares the puzzle panel slot with the other puzzles; only one is open. */
const PANEL_ID = 'ui-puzzle';

export interface ArchivePanelOptions {
  readonly puzzle: ArchivePuzzle;
  readonly onClose: () => void;
}

export function hideArchivePanel(): void {
  document.getElementById(PANEL_ID)?.remove();
}

export function showArchivePanel(options: ArchivePanelOptions): void {
  hideArchivePanel();
  const { puzzle, onClose } = options;

  const panel = document.createElement('section');
  panel.id = PANEL_ID;
  panel.className = 'panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Transmission archive');

  const title = document.createElement('h1');
  title.className = 'panel__title';
  title.textContent = 'TRANSMISSION ARCHIVE';

  const objective = document.createElement('p');
  objective.className = 'panel__line puzzle__clue';
  objective.textContent = ARCHIVE_OBJECTIVE;

  const header = document.createElement('p');
  header.className = 'archive__header panel__line';
  header.textContent = `Recovered header · ${ARCHIVE_HEADER.timestamp} · ${ARCHIVE_HEADER.frequency} · "${ARCHIVE_HEADER.phrase}"`;

  const records = document.createElement('div');
  records.className = 'archive__records';
  records.setAttribute('role', 'group');
  records.setAttribute('aria-label', 'Archive records');

  const recordButtons = new Map<string, HTMLButtonElement>();
  for (const record of ARCHIVE_RECORDS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'puzzle__switch archive__record';
    button.textContent = `${record.label} · ${record.timestamp} · ${record.frequency}`;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      puzzle.select(record.id);
      render();
    });
    recordButtons.set(record.id, button);
    records.append(button);
  }

  const detail = document.createElement('div');
  detail.className = 'archive__detail';
  detail.setAttribute('aria-live', 'polite');

  const hintLine = document.createElement('p');
  hintLine.className = 'tune__hint';
  hintLine.setAttribute('aria-live', 'polite');

  const feedback = document.createElement('p');
  feedback.className = 'puzzle__feedback';
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');

  const actions = document.createElement('div');
  actions.className = 'puzzle__actions';

  const match = document.createElement('button');
  match.type = 'button';
  match.className = 'panel__button';
  match.textContent = 'MATCH RECORD';
  match.addEventListener('click', () => {
    puzzle.verify();
    render();
    if (puzzle.state().solved) leave.focus();
  });

  const hint = document.createElement('button');
  hint.type = 'button';
  hint.className = 'panel__button';
  hint.textContent = 'HINT';
  hint.addEventListener('click', () => {
    puzzle.hint();
    render();
  });

  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'panel__button';
  reset.textContent = 'RESET';
  reset.addEventListener('click', () => {
    puzzle.reset();
    render();
  });

  const leave = document.createElement('button');
  leave.type = 'button';
  leave.className = 'panel__button';
  leave.textContent = 'LEAVE';
  leave.addEventListener('click', () => onClose());

  actions.append(match, hint, reset, leave);
  panel.append(title, objective, header, records, detail, hintLine, feedback, actions);

  function selectedRecord(): ArchiveRecord | null {
    const id = puzzle.state().selectedId;
    return id === null ? null : recordById(id) ?? null;
  }

  function attemptText(attempt: ArchiveAttempt, record: ArchiveRecord | null): string {
    const label = record?.label ?? attempt.recordId;
    return attempt.correct
      ? `ARCHIVE MATCH CONFIRMED — ${label}. The header and the logged broadcast agree.`
      : `NO MATCH. ${label} does not carry the recovered header.`;
  }

  function renderDetail(): void {
    const record = selectedRecord();
    detail.replaceChildren();
    if (record === null) {
      const empty = document.createElement('p');
      empty.className = 'panel__line';
      empty.textContent = 'Select a record to read its entry.';
      detail.append(empty);
      return;
    }

    const meta = document.createElement('p');
    meta.className = 'archive__meta';
    meta.textContent = `${record.label} · ${record.timestamp} · ${record.frequency}`;
    detail.append(meta);

    for (const line of record.body) {
      const paragraph = document.createElement('p');
      paragraph.className = 'panel__line';
      paragraph.textContent = line;
      detail.append(paragraph);
    }
  }

  function render(): void {
    const state = puzzle.state();

    for (const [id, button] of recordButtons) {
      button.setAttribute('aria-pressed', id === state.selectedId ? 'true' : 'false');
      button.disabled = state.solved;
    }

    match.disabled = state.selectedId === null || state.solved;
    match.hidden = state.solved;
    hint.hidden = state.solved || state.hintLevel >= ARCHIVE_HINTS.length;
    reset.hidden = state.solved;
    hintLine.textContent = state.hintLevel === 0 ? '' : ARCHIVE_HINTS[state.hintLevel - 1] ?? '';

    renderDetail();

    const attempt = puzzle.lastAttempt();
    if (state.solved) {
      feedback.dataset.kind = 'success';
      feedback.textContent = attempt === null
        ? 'ARCHIVE MATCH CONFIRMED.'
        : attemptText(attempt, selectedRecord());
    } else if (attempt === null) {
      feedback.dataset.kind = 'idle';
      feedback.textContent = 'Select a record, then match it to the header.';
    } else {
      feedback.dataset.kind = 'failure';
      feedback.textContent = attemptText(attempt, selectedRecord());
    }
  }

  render();
  trapFocus(panel);
  (document.getElementById('app') ?? document.body).append(panel);

  if (puzzle.state().solved) leave.focus();
  else recordButtons.values().next().value?.focus();
}
