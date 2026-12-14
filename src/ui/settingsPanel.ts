import {
  MAX_SENSITIVITY,
  MIN_SENSITIVITY,
  type Settings,
} from '../settings/settings';
import { trapFocus } from './focusTrap';

const PANEL_ID = 'ui-settings';

export interface SettingsPanelOptions {
  readonly settings: Settings;
  readonly onChange: (settings: Settings) => void;
  readonly onClose: () => void;
}

export function hideSettingsPanel(): void {
  document.getElementById(PANEL_ID)?.remove();
}

interface RangeRowOptions {
  readonly id: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: number;
  readonly format: (value: number) => string;
  readonly onInput: (value: number) => void;
}

function rangeRow(options: RangeRowOptions): HTMLElement {
  const row = document.createElement('div');
  row.className = 'settings__row';

  const label = document.createElement('label');
  label.className = 'settings__label';
  label.htmlFor = options.id;
  label.textContent = options.label;

  const range = document.createElement('input');
  range.id = options.id;
  range.className = 'settings__range';
  range.type = 'range';
  range.min = String(options.min);
  range.max = String(options.max);
  range.step = String(options.step);
  range.value = String(options.value);

  const readout = document.createElement('output');
  readout.className = 'settings__value';
  readout.htmlFor = options.id;
  readout.textContent = options.format(options.value);

  range.addEventListener('input', () => {
    const value = Number(range.value);
    readout.textContent = options.format(value);
    options.onInput(value);
  });

  row.append(label, range, readout);
  return row;
}

export function showSettingsPanel(options: SettingsPanelOptions): void {
  hideSettingsPanel();
  const { onClose } = options;
  // Local copy: moving one slider must not send the other one back to the
  // value the panel opened with.
  let current = options.settings;

  const panel = document.createElement('section');
  panel.id = PANEL_ID;
  panel.className = 'panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Settings');

  const title = document.createElement('h1');
  title.className = 'panel__title';
  title.textContent = 'SETTINGS';

  const volume = rangeRow({
    id: 'settings-volume',
    label: 'MASTER VOLUME',
    min: 0,
    max: 100,
    step: 5,
    value: Math.round(current.volume * 100),
    format: (value) => `${value}%`,
    onInput: (value) => {
      current = { ...current, volume: value / 100 };
      options.onChange(current);
    },
  });

  const ambience = rangeRow({
    id: 'settings-ambience',
    label: 'MUSIC & ROOM TONE',
    min: 0,
    max: 100,
    step: 5,
    value: Math.round(current.ambience * 100),
    format: (value) => `${value}%`,
    onInput: (value) => {
      current = { ...current, ambience: value / 100 };
      options.onChange(current);
    },
  });

  const effects = rangeRow({
    id: 'settings-effects',
    label: 'EFFECTS',
    min: 0,
    max: 100,
    step: 5,
    value: Math.round(current.effects * 100),
    format: (value) => `${value}%`,
    onInput: (value) => {
      current = { ...current, effects: value / 100 };
      options.onChange(current);
    },
  });

  const mute = document.createElement('button');
  mute.type = 'button';
  mute.className = 'panel__button settings__mute';
  mute.setAttribute('aria-pressed', String(current.muted));
  mute.textContent = current.muted ? 'SOUND — OFF' : 'SOUND — ON';
  mute.addEventListener('click', () => {
    current = { ...current, muted: !current.muted };
    mute.setAttribute('aria-pressed', String(current.muted));
    mute.textContent = current.muted ? 'SOUND — OFF' : 'SOUND — ON';
    options.onChange(current);
  });

  const sensitivity = rangeRow({
    id: 'settings-sensitivity',
    label: 'MOUSE SENSITIVITY',
    min: Math.round(MIN_SENSITIVITY * 100),
    max: Math.round(MAX_SENSITIVITY * 100),
    step: 10,
    value: Math.round(current.sensitivity * 100),
    format: (value) => `${value}%`,
    onInput: (value) => {
      current = { ...current, sensitivity: value / 100 };
      options.onChange(current);
    },
  });

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'panel__button';
  back.textContent = 'BACK';
  back.addEventListener('click', onClose);
  panel.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onClose();
  });

  panel.append(title, volume, ambience, effects, mute, sensitivity, back);
  trapFocus(panel);
  (document.getElementById('app') ?? document.body).append(panel);
  panel.querySelector<HTMLInputElement>('input')?.focus();
}
