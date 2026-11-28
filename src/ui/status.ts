const OVERLAY_ID = 'status-overlay';

export type StatusKind = 'loading' | 'error';

export interface LiveRegion {
  role: 'status' | 'alert';
  live: 'polite' | 'assertive';
}

/** Errors must interrupt assistive tech; progress must not. */
export function liveRegion(kind: StatusKind): LiveRegion {
  return kind === 'error'
    ? { role: 'alert', live: 'assertive' }
    : { role: 'status', live: 'polite' };
}

function ensureOverlay(kind: StatusKind): HTMLElement {
  const existing = document.getElementById(OVERLAY_ID);
  const overlay = existing ?? document.createElement('div');

  if (existing === null) {
    overlay.id = OVERLAY_ID;
    overlay.className = 'status';
    // Fall back to body so a message is never appended to nothing.
    (document.getElementById('app') ?? document.body).append(overlay);
  }

  const { role, live } = liveRegion(kind);
  overlay.setAttribute('role', role);
  overlay.setAttribute('aria-live', live);
  return overlay;
}

function line(className: string, text: string): HTMLParagraphElement {
  const element = document.createElement('p');
  element.className = className;
  element.textContent = text;
  return element;
}

export function showOverlay(
  title: string,
  text: string,
  detail?: string,
  kind: StatusKind = 'loading',
): void {
  const overlay = ensureOverlay(kind);
  const statusText = line('status__text', text);
  statusText.dataset.kind = kind;

  overlay.replaceChildren(line('status__label', title), statusText);
  if (detail !== undefined) overlay.append(line('status__detail', detail));
}

export function hideOverlay(): void {
  document.getElementById(OVERLAY_ID)?.remove();
}
