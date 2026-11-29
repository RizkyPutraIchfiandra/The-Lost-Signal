import {
  CARRIER,
  DIAL_MAX,
  DIAL_MIN,
  TOLERANCE,
  TUNING_HINTS,
  TUNING_OBJECTIVE,
  TUNING_TRANSMISSION,
  formatMhz,
  type TuningAttempt,
  type TuningPuzzle,
} from '../puzzles/tuning';
import { trapFocus } from './focusTrap';

/** Shares the puzzle panel slot with the fuse board; only one is open at a time. */
const PANEL_ID = 'ui-puzzle';

export interface TuningPanelOptions {
  readonly puzzle: TuningPuzzle;
  readonly onClose: () => void;
  /** Radio noise while the dial moves; the panel does not own an audio system. */
  readonly onNudge?: () => void;
  /** A failed lock should sound like noise, not silence. */
  readonly onMiss?: () => void;
}

export function hideTuningPanel(): void {
  document.getElementById(PANEL_ID)?.remove();
}

export function showTuningPanel(options: TuningPanelOptions): void {
  hideTuningPanel();
  const { puzzle, onClose, onNudge, onMiss } = options;

  const panel = document.createElement('section');
  panel.id = PANEL_ID;
  panel.className = 'panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Receiver tuning');

  const title = document.createElement('h1');
  title.className = 'panel__title';
  title.textContent = 'RECEIVER — FREQUENCY TUNING';

  const objective = document.createElement('p');
  objective.className = 'panel__line puzzle__clue';
  objective.textContent = TUNING_OBJECTIVE;

  const readout = document.createElement('p');
  readout.className = 'tune__readout';
  readout.setAttribute('aria-live', 'polite');

  const band = document.createElement('p');
  band.className = 'tune__band panel__line';
  // The carrier stays out of the panel; it is only in the in-world service note.
  band.textContent = `Band ${formatMhz(DIAL_MIN)} – ${formatMhz(DIAL_MAX)} · tolerance ±${TOLERANCE.toFixed(3)} MHz`;

  const dialRow = document.createElement('div');
  dialRow.className = 'tune__dial';

  const steps: readonly { readonly label: string; readonly step: number; readonly aria: string }[] = [
    { label: '−0.10', step: -0.1, aria: 'Lower the dial by 0.10 MHz' },
    { label: '−0.01', step: -0.01, aria: 'Lower the dial by 0.01 MHz' },
    { label: '+0.01', step: 0.01, aria: 'Raise the dial by 0.01 MHz' },
    { label: '+0.10', step: 0.1, aria: 'Raise the dial by 0.10 MHz' },
  ];

  for (const entry of steps) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'puzzle__switch';
    button.textContent = entry.label;
    button.setAttribute('aria-label', entry.aria);
    button.addEventListener('click', () => {
      puzzle.nudge(entry.step);
      onNudge?.();
      render();
    });
    dialRow.append(button);
  }

  const feedback = document.createElement('p');
  feedback.className = 'puzzle__feedback';
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');

  const hintLine = document.createElement('p');
  hintLine.className = 'tune__hint';
  hintLine.setAttribute('aria-live', 'polite');

  const transcript = document.createElement('div');
  transcript.className = 'tune__transcript';
  transcript.hidden = true;

  const actions = document.createElement('div');
  actions.className = 'puzzle__actions';

  const tune = document.createElement('button');
  tune.type = 'button';
  tune.className = 'panel__button';
  tune.textContent = 'LOCK RECEIVER';
  tune.addEventListener('click', () => {
    puzzle.tune();
    if (!puzzle.state().solved) onMiss?.();
    render();
    // The lock button disappears on success, so focus must not stay on it.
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

  actions.append(tune, hint, reset, leave);
  panel.append(title, objective, band, readout, dialRow, hintLine, feedback, transcript, actions);

  function attemptText(attempt: TuningAttempt): string {
    return attempt.locked
      ? `CARRIER LOCKED at ${formatMhz(attempt.dial)} — the array carrier is ${formatMhz(CARRIER)}.`
      : `NO CARRIER. The receiver hears only noise at ${formatMhz(attempt.dial)}.`;
  }

  function render(): void {
    const state = puzzle.state();
    const attempt = puzzle.lastAttempt();

    readout.textContent = `DIAL ${formatMhz(state.dial)}`;
    hintLine.textContent = state.hintLevel === 0 ? '' : TUNING_HINTS[state.hintLevel - 1] ?? '';
    hint.hidden = state.solved || state.hintLevel >= TUNING_HINTS.length;
    reset.hidden = state.solved;
    tune.hidden = state.solved;
    for (const button of dialRow.querySelectorAll('button')) {
      button.disabled = state.solved;
    }

    if (state.solved) {
      feedback.dataset.kind = 'success';
      feedback.textContent = attemptText({ locked: true, dial: state.dial });
      transcript.hidden = false;
      transcript.replaceChildren();
      for (const line of TUNING_TRANSMISSION) {
        const paragraph = document.createElement('p');
        paragraph.className = 'panel__line';
        paragraph.textContent = line;
        transcript.append(paragraph);
      }
    } else if (attempt === null) {
      feedback.dataset.kind = 'idle';
      feedback.textContent = 'Turn the dial, then lock the receiver.';
      transcript.hidden = true;
    } else {
      feedback.dataset.kind = 'failure';
      feedback.textContent = attemptText(attempt);
      transcript.hidden = true;
    }
  }

  render();
  trapFocus(panel);
  (document.getElementById('app') ?? document.body).append(panel);

  if (puzzle.state().solved) leave.focus();
  else tune.focus();
}
