import type { ObjectiveStatus } from '../narrative/objectives';
import type { ZoneId } from '../content/chapter1/rooms';

export interface Hud {
  /** Rewrites only when the text actually changes, to keep the DOM quiet. */
  sync(objectives: readonly ObjectiveStatus[], zone: ZoneId): void;
  /** The HUD only belongs to the playing state, never over a menu. */
  setVisible(visible: boolean): void;
  /** Short evidence or power notification in the corner. */
  toast(text: string): void;
  dispose(): void;
}

const ZONE_LABELS: Record<ZoneId, string> = {
  reception: 'RECEPTION',
  corridor: 'MAINTENANCE CORRIDOR',
  control: 'CONTROL ROOM',
  archive: 'SIGNAL ARCHIVE',
  equipment: 'EQUIPMENT BAY',
};

export function zoneLabel(zone: ZoneId): string {
  return ZONE_LABELS[zone];
}

export function createHud(parent: HTMLElement): Hud {
  const root = document.createElement('div');
  root.id = 'hud';
  root.className = 'hud';

  const zone = document.createElement('p');
  zone.className = 'hud__zone';

  const objectives = document.createElement('ul');
  objectives.className = 'hud__objectives';
  objectives.setAttribute('aria-label', 'Chapter objectives');

  const toast = document.createElement('p');
  toast.className = 'hud__toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');

  root.append(zone, objectives, toast);
  parent.append(root);

  let lastKey = '';
  let lastZone: ZoneId | null = null;
  let timer = 0;
  let visible: boolean | null = null;

  return {
    sync(next, nextZone): void {
      if (nextZone !== lastZone) {
        lastZone = nextZone;
        zone.textContent = ZONE_LABELS[nextZone];
      }
      const key = next.map((item) => `${item.id}:${item.done ? 1 : 0}`).join('|');
      if (key === lastKey) return;
      lastKey = key;
      objectives.replaceChildren(
        ...next.map((item) => {
          const line = document.createElement('li');
          line.className = item.done ? 'hud__objective hud__objective--done' : 'hud__objective';
          line.textContent = item.label;
          return line;
        }),
      );
    },

    setVisible(next: boolean): void {
      if (next === visible) return;
      visible = next;
      root.classList.toggle('hud--visible', next);
    },

    toast(text): void {
      toast.textContent = text;
      toast.classList.add('hud__toast--visible');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        toast.classList.remove('hud__toast--visible');
      }, 3600);
    },

    dispose(): void {
      window.clearTimeout(timer);
      root.remove();
    },
  };
}
