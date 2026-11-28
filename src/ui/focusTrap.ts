const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Pure scroll order for Tab and Shift+Tab; -1 when there is nothing to focus. */
export function nextFocusIndex(count: number, current: number, shift: boolean): number {
  if (count <= 0) return -1;
  if (current < 0) return shift ? count - 1 : 0;
  return (current + (shift ? -1 : 1) + count) % count;
}

function visible(element: HTMLElement): boolean {
  return !element.hidden && element.getClientRects().length > 0;
}

/** Keeps Tab inside a modal panel instead of escaping to the browser chrome. */
export function trapFocus(container: HTMLElement): void {
  container.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;

    const items = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible);
    const current = document.activeElement instanceof HTMLElement
      ? items.indexOf(document.activeElement)
      : -1;
    const index = nextFocusIndex(items.length, current, event.shiftKey);
    if (index < 0) return;

    event.preventDefault();
    items[index]?.focus();
  });
}
