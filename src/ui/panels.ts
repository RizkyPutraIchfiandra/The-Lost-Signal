const PANEL_ID = 'ui-panel';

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

export function isPanelOpen(): boolean {
  return document.getElementById(PANEL_ID) !== null;
}

export function showPanel(options: PanelOptions): void {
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

  for (const text of options.body ?? []) {
    const line = document.createElement('p');
    line.className = 'panel__line';
    line.textContent = text;
    panel.append(line);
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

  (document.getElementById('app') ?? document.body).append(panel);
  panel.querySelector('button')?.focus();
}

export function hidePanel(): void {
  document.getElementById(PANEL_ID)?.remove();
}
