import {
  EVIDENCE,
  connectionById,
  evidenceById,
  type ConnectionEntry,
  type EvidenceEntry,
  type EvidenceId,
} from '../content/chapter1/evidence';
import type { EvidenceStore } from '../evidence/store';
import type { ObjectiveStatus } from '../narrative/objectives';
import { trapFocus } from './focusTrap';

const PANEL_ID = 'ui-journal';

export interface JournalPanelOptions {
  readonly store: EvidenceStore;
  readonly objectives: () => readonly ObjectiveStatus[];
  readonly onClose: () => void;
}

export function hideJournalPanel(): void {
  document.getElementById(PANEL_ID)?.remove();
}

function asEntry(id: EvidenceId): EvidenceEntry | null {
  return evidenceById(id) ?? null;
}

export function showJournalPanel(options: JournalPanelOptions): void {
  hideJournalPanel();
  const { store, objectives, onClose } = options;

  const panel = document.createElement('section');
  panel.id = PANEL_ID;
  panel.className = 'panel journal';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Evidence journal');

  const title = document.createElement('h1');
  title.className = 'panel__title';
  title.textContent = 'JOURNAL';

  const count = document.createElement('p');
  count.className = 'journal__count';

  const body = document.createElement('div');
  body.className = 'journal__body';

  const list = document.createElement('div');
  list.className = 'journal__list';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Collected evidence');

  const detail = document.createElement('div');
  detail.className = 'journal__detail';

  const board = document.createElement('div');
  board.className = 'journal__board';

  const boardLabel = document.createElement('p');
  boardLabel.className = 'journal__label';
  boardLabel.textContent = 'EVIDENCE BOARD';

  const slots = document.createElement('div');
  slots.className = 'journal__slots';

  const slotA = document.createElement('button');
  slotA.type = 'button';
  slotA.className = 'panel__button journal__slot';

  const slotArrow = document.createElement('span');
  slotArrow.className = 'journal__arrow';
  slotArrow.textContent = '↔';
  slotArrow.setAttribute('aria-hidden', 'true');

  const slotB = document.createElement('button');
  slotB.type = 'button';
  slotB.className = 'panel__button journal__slot';

  slots.append(slotA, slotArrow, slotB);

  const boardActions = document.createElement('div');
  boardActions.className = 'puzzle__actions';

  const connect = document.createElement('button');
  connect.type = 'button';
  connect.className = 'panel__button';
  connect.textContent = 'CONNECT';

  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'panel__button';
  clear.textContent = 'CLEAR';

  boardActions.append(connect, clear);

  const feedback = document.createElement('p');
  feedback.className = 'puzzle__feedback';
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');

  const inferences = document.createElement('div');
  inferences.className = 'journal__inferences';
  inferences.setAttribute('aria-live', 'polite');

  const objectiveList = document.createElement('div');
  objectiveList.className = 'journal__objectives';

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'panel__button';
  close.textContent = 'CLOSE';

  board.append(boardLabel, slots, boardActions);
  body.append(list, detail);
  panel.append(title, count, body, board, feedback, inferences, objectiveList, close);
  trapFocus(panel);
  (document.getElementById('app') ?? document.body).append(panel);

  let pinnedA: EvidenceId | null = null;
  let pinnedB: EvidenceId | null = null;
  let inspected: EvidenceId | null = null;

  const buttons = new Map<EvidenceId, HTMLButtonElement>();

  function paintSlots(): void {
    const a = pinnedA === null ? null : asEntry(pinnedA);
    const b = pinnedB === null ? null : asEntry(pinnedB);
    slotA.textContent = a === null ? '— EMPTY —' : a.title;
    slotB.textContent = b === null ? '— EMPTY —' : b.title;
    slotA.setAttribute('aria-label', a === null ? 'Slot A, empty' : `Slot A, ${a.title}. Click to clear.`);
    slotB.setAttribute('aria-label', b === null ? 'Slot B, empty' : `Slot B, ${b.title}. Click to clear.`);
    slotA.dataset.filled = a === null ? 'false' : 'true';
    slotB.dataset.filled = b === null ? 'false' : 'true';
  }

  function paintDetail(): void {
    detail.replaceChildren();
    const entry = inspected === null ? null : asEntry(inspected);
    if (entry === null) {
      const empty = document.createElement('p');
      empty.className = 'panel__hint';
      empty.textContent = 'Select a record to read it.';
      detail.append(empty);
      return;
    }

    const heading = document.createElement('p');
    heading.className = 'archive__meta';
    heading.textContent = `${entry.title} · ${entry.source}`;

    const description = document.createElement('p');
    description.className = 'panel__line';
    description.textContent = entry.description;

    detail.append(heading, description);

    const transcript = 'transcript' in entry ? entry.transcript : [];
    for (const line of transcript) {
      const paragraph = document.createElement('p');
      paragraph.className = 'panel__line';
      paragraph.textContent = line;
      detail.append(paragraph);
    }
  }

  function paintInferences(): void {
    const state = store.state();
    inferences.replaceChildren();
    const entries = state.connections
      .map((id) => connectionById(id))
      .filter((entry): entry is ConnectionEntry => entry !== undefined);

    if (entries.length === 0) {
      inferences.hidden = true;
      return;
    }

    inferences.hidden = false;
    const heading = document.createElement('p');
    heading.className = 'journal__label';
    heading.textContent = 'UNLOCKED INFERENCES';
    inferences.append(heading);

    for (const entry of entries) {
      const item = document.createElement('p');
      item.className = 'journal__inference';
      item.textContent = `${entry.title} — ${entry.inference}`;
      inferences.append(item);
    }
  }

  function paintCount(): void {
    count.textContent = `EVIDENCE ${store.state().evidence.length} / ${EVIDENCE.length}`;
  }

  function paintObjectives(): void {
    objectiveList.replaceChildren();
    const heading = document.createElement('p');
    heading.className = 'journal__label';
    heading.textContent = 'CHAPTER OBJECTIVES';
    objectiveList.append(heading);

    for (const objective of objectives()) {
      const item = document.createElement('p');
      item.className = 'journal__objective';
      item.dataset.done = objective.done ? 'true' : 'false';
      item.textContent = `${objective.done ? 'DONE' : 'OPEN'} — ${objective.label}`;
      objectiveList.append(item);
    }
  }

  function paint(): void {
    for (const [id, button] of buttons) {
      button.setAttribute('aria-pressed', id === pinnedA || id === pinnedB ? 'true' : 'false');
    }
    paintSlots();
    paintDetail();
    paintInferences();
    paintObjectives();
    paintCount();
  }

  function assign(id: EvidenceId): void {
    inspected = id;
    if (pinnedA !== id && pinnedB !== id) {
      if (pinnedA === null) pinnedA = id;
      else if (pinnedB === null) pinnedB = id;
      else pinnedA = id;
    }
    paint();
  }

  const collected = store.state().evidence.map((id) => asEntry(id)).filter((entry): entry is EvidenceEntry => entry !== null);

  if (collected.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'panel__hint';
    empty.textContent = 'No evidence recorded yet. Inspect objects in the station to collect it.';
    list.append(empty);
  }

  for (const entry of collected) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'panel__button journal__entry';
    button.textContent = entry.title;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      assign(entry.id);
    });
    buttons.set(entry.id, button);
    list.append(button);
  }

  slotA.addEventListener('click', () => {
    if (pinnedA === null) return;
    if (inspected === pinnedA) inspected = null;
    pinnedA = null;
    paint();
  });

  slotB.addEventListener('click', () => {
    if (pinnedB === null) return;
    if (inspected === pinnedB) inspected = null;
    pinnedB = null;
    paint();
  });

  clear.addEventListener('click', () => {
    pinnedA = null;
    pinnedB = null;
    feedback.dataset.kind = 'idle';
    feedback.textContent = 'Board cleared.';
    paint();
  });

  connect.addEventListener('click', () => {
    if (pinnedA === null || pinnedB === null) {
      feedback.dataset.kind = 'idle';
      feedback.textContent = 'Pin two records to the board before connecting.';
      return;
    }

    const result = store.connect(pinnedA, pinnedB);
    switch (result.outcome) {
      case 'connected':
        feedback.dataset.kind = 'success';
        feedback.textContent = `LINK ESTABLISHED — ${result.connection?.title ?? ''}. ${result.connection?.inference ?? ''}`;
        pinnedA = null;
        pinnedB = null;
        break;
      case 'already':
        feedback.dataset.kind = 'idle';
        feedback.textContent = 'These records are already linked.';
        break;
      case 'invalid':
        feedback.dataset.kind = 'failure';
        feedback.textContent = 'NO LINK. Nothing in these records supports a shared conclusion.';
        break;
      case 'incomplete':
        feedback.dataset.kind = 'idle';
        feedback.textContent = 'Both records must be in the journal before they can be linked.';
        break;
    }
    paint();
  });

  close.addEventListener('click', onClose);

  feedback.dataset.kind = 'idle';
  feedback.textContent = 'Pin two records to the board, then connect them.';
  paint();

  const first = collected[0] === undefined ? null : buttons.get(collected[0].id);
  (first ?? close).focus();
}
