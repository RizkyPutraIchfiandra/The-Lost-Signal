const OVERLAY_ID = 'status-overlay';

function ensureOverlay(): HTMLElement {
  const existing = document.getElementById(OVERLAY_ID);
  if (existing !== null) return existing;

  const overlay = document.createElement('div');
  overlay.id = OVERLAY_ID;
  overlay.className = 'status';
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');
  document.getElementById('app')?.append(overlay);
  return overlay;
}

function line(className: string, text: string): HTMLParagraphElement {
  const element = document.createElement('p');
  element.className = className;
  element.textContent = text;
  return element;
}

export function showOverlay(title: string, text: string, detail?: string, kind: 'loading' | 'error' = 'loading'): void {
  const overlay = ensureOverlay();
  overlay.replaceChildren(line('status__label', title), line('status__text', text));
  overlay.dataset.kind = kind;
  overlay.querySelector('.status__text')?.setAttribute('data-kind', kind);
  if (detail !== undefined) overlay.append(line('status__detail', detail));
}

export function hideOverlay(): void {
  document.getElementById(OVERLAY_ID)?.remove();
}
