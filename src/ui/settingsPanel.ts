import type { Settings } from '../settings/settings';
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

export function showSettingsPanel(options: SettingsPanelOptions): void {
  hideSettingsPanel();
  const { settings, onChange, onClose } = options;

  const panel = document.createElement('section');
  panel.id = PANEL_ID;
  panel.className = 'panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Settings');

  const title = document.createElement('h1');
  title.className = 'panel__title';
  title.textContent = 'SETTINGS';

  const row = document.createElement('div');
  row.className = 'settings__row';

  const label = document.createElement('label');
  label.className = 'settings__label';
  label.htmlFor = 'settings-volume';
  label.textContent = 'MASTER VOLUME';

  const volume = document.createElement('input');
  volume.id = 'settings-volume';
  volume.className = 'settings__range';
  volume.type = 'range';
  volume.min = '0';
  volume.max = '100';
  volume.step = '5';
  volume.value = String(Math.round(settings.volume * 100));

  const readout = document.createElement('output');
  readout.className = 'settings__value';
  readout.htmlFor = 'settings-volume';
  readout.textContent = `${volume.value}%`;

  volume.addEventListener('input', () => {
    readout.textContent = `${volume.value}%`;
    onChange({ volume: Number(volume.value) / 100 });
  });

  row.append(label, volume, readout);

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'panel__button';
  back.textContent = 'BACK';
  back.addEventListener('click', onClose);

  panel.append(title, row, back);
  trapFocus(panel);
  (document.getElementById('app') ?? document.body).append(panel);
  volume.focus();
}
