import { trapFocus } from './focusTrap';

const PANEL_ID = 'ui-panel';
const ACTIVE_LINE_CLASS = 'panel__line--active';

export interface PanelAction {
  readonly label: string;
  readonly onSelect: () => void;
}

export interface PanelOptions {
  readonly title: string;
  readonly body?: readonly string[];
  readonly hint?: string;
  readonly actions?: readonly PanelAction[];
}

export interface PanelHandle {
  readonly element: HTMLElement;
  /** Body lines in render order, so a transcript can follow the voice. */
  readonly lines: readonly HTMLElement[];
  setActiveLine(index: number | null): void;
}

export function showPanel(options: PanelOptions): PanelHandle {
  hidePanel();

  const panel = document.createElement('section');
  panel.id = PANEL_ID;
  panel.className = 'panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', options.title);

  const title = document.createElement('h1');
  title.className = 'panel__title';
  title.textContent = options.title;
  panel.append(title);

  const lines: HTMLElement[] = [];
  for (const text of options.body ?? []) {
    const line = document.createElement('p');
    line.className = 'panel__line';
    line.textContent = text;
    panel.append(line);
    lines.push(line);
  }

  if (options.hint !== undefined) {
    const hint = document.createElement('p');
    hint.className = 'panel__hint';
    hint.textContent = options.hint;
    panel.append(hint);
  }

  const actions = options.actions ?? [];
  for (const action of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'panel__button';
    button.textContent = action.label;
    button.addEventListener('click', action.onSelect);
    panel.append(button);
  }

  function setActiveLine(index: number | null): void {
    for (const line of lines) line.classList.remove(ACTIVE_LINE_CLASS);
    const line = index === null ? undefined : lines[index];
    line?.classList.add(ACTIVE_LINE_CLASS);
  }

  trapFocus(panel);
  (document.getElementById('app') ?? document.body).append(panel);
  panel.querySelector('button')?.focus();

  return { element: panel, lines, setActiveLine };
}

export function hidePanel(): void {
  document.getElementById(PANEL_ID)?.remove();
}
