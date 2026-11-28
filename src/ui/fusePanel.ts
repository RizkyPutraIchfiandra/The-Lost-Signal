import {
  FUSE_CIRCUITS,
  FUSE_CLUE,
  type CircuitId,
  type CircuitSpec,
  type FuseAttempt,
  type FuseCheck,
  type FusePuzzle,
} from '../puzzles/fuse';
import { trapFocus } from './focusTrap';

const PANEL_ID = 'ui-puzzle';

export interface FusePanelOptions {
  readonly puzzle: FusePuzzle;
  readonly onClose: () => void;
}

export function hideFusePanel(): void {
  document.getElementById(PANEL_ID)?.remove();
}

function checkText(check: FuseCheck): string {
  switch (check.verdict) {
    case 'ok':
      return `${check.circuit.label}: ${check.fuse} A — stable.`;
    case 'blown':
      return `${check.circuit.label}: ${check.fuse} A — fuse blown, the circuit draws ${check.circuit.draw} A.`;
    case 'unprotected':
      return `${check.circuit.label}: ${check.fuse} A — oversized; use the smallest fuse that covers ${check.circuit.draw} A.`;
  }
}

/**
 * Puzzle presentation only. Every rule lives in `puzzles/fuse.ts`; this module
 * reads state, calls actions and renders the result.
 */
export function showFusePanel(options: FusePanelOptions): void {
  hideFusePanel();
  const { puzzle, onClose } = options;

  const panel = document.createElement('section');
  panel.id = PANEL_ID;
  panel.className = 'panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Fuse panel');

  const title = document.createElement('h1');
  title.className = 'panel__title';
  title.textContent = 'FUSE PANEL';

  const clue = document.createElement('p');
  clue.className = 'panel__line puzzle__clue';
  clue.textContent = FUSE_CLUE;

  const board = document.createElement('div');
  board.className = 'puzzle__board';

  const switches = new Map<CircuitId, HTMLButtonElement>();
  const rowState = new Map<CircuitId, HTMLParagraphElement>();

  for (const circuit of FUSE_CIRCUITS) {
    const row = document.createElement('div');
    row.className = 'puzzle__row';

    const label = document.createElement('span');
    label.className = 'puzzle__circuit';
    label.textContent = `${circuit.label} · ${circuit.draw} A`;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'puzzle__switch';
    toggle.addEventListener('click', () => {
      puzzle.cycle(circuit.id);
      render();
    });

    const status = document.createElement('p');
    status.className = 'puzzle__row-status';

    row.append(label, toggle, status);
    board.append(row);
    switches.set(circuit.id, toggle);
    rowState.set(circuit.id, status);
  }

  const feedback = document.createElement('p');
  feedback.className = 'puzzle__feedback';
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');

  const actions = document.createElement('div');
  actions.className = 'puzzle__actions';

  const energize = document.createElement('button');
  energize.type = 'button';
  energize.className = 'panel__button';
  energize.textContent = 'ENERGIZE';
  energize.addEventListener('click', () => {
    puzzle.energize();
    render();
    // The energize button is now hidden, so focus must not stay on it.
    if (puzzle.state().solved) leave.focus();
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
  leave.addEventListener('click', onClose);

  actions.append(energize, reset, leave);
  panel.append(title, clue, board, feedback, actions);

  function verdictFor(attempt: FuseAttempt | null, circuit: CircuitSpec): string {
    if (attempt === null) return '';
    const check = attempt.checks.find((entry) => entry.circuit.id === circuit.id);
    return check === undefined ? '' : checkText(check);
  }

  function render(): void {
    const state = puzzle.state();
    const attempt = puzzle.attempt();

    for (const circuit of FUSE_CIRCUITS) {
      const toggle = switches.get(circuit.id);
      const status = rowState.get(circuit.id);
      if (toggle === undefined || status === undefined) continue;

      toggle.textContent = `${state.wiring[circuit.id]} A`;
      toggle.setAttribute(
        'aria-label',
        `Fuse for ${circuit.label}, currently ${state.wiring[circuit.id]} A`,
      );
      toggle.disabled = state.solved;
      status.textContent = verdictFor(attempt, circuit);
    }

    energize.hidden = state.solved;
    reset.hidden = state.solved;

    if (state.solved) {
      feedback.dataset.kind = 'success';
      feedback.textContent = 'POWER RESTORED. Corridor lighting is live.';
    } else if (attempt === null) {
      feedback.dataset.kind = 'idle';
      feedback.textContent = 'Set the fuses, then energize the board.';
    } else {
      feedback.dataset.kind = 'failure';
      feedback.textContent = 'POWER REFUSED. The board trips before the corridor comes up.';
    }
  }

  render();
  trapFocus(panel);
  (document.getElementById('app') ?? document.body).append(panel);

  if (puzzle.state().solved) leave.focus();
  else switches.get('lights')?.focus();
}
