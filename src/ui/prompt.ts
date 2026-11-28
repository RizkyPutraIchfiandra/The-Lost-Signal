const PROMPT_ID = 'interact-prompt';

/** Splits `E — Use Fuse panel` into the key and the readable action. */
export function promptParts(text: string): { key: string; label: string } | null {
  const at = text.indexOf(' — ');
  if (at <= 0) return null;
  const label = text.slice(at + ' — '.length);
  if (label.length === 0) return null;
  return { key: text.slice(0, at), label };
}

/** Text prompt for the current target. It never carries the only clue data. */
export function showPrompt(text: string): void {
  const existing = document.getElementById(PROMPT_ID);
  const prompt = existing ?? document.createElement('p');

  if (existing === null) {
    prompt.id = PROMPT_ID;
    prompt.className = 'prompt';
    (document.getElementById('app') ?? document.body).append(prompt);
  }

  const parts = promptParts(text);
  if (parts === null) {
    prompt.textContent = text;
    return;
  }

  const key = document.createElement('kbd');
  key.className = 'prompt__key';
  key.textContent = parts.key;

  const label = document.createElement('span');
  label.className = 'prompt__label';
  label.textContent = parts.label;

  prompt.replaceChildren(key, label);
}

export function hidePrompt(): void {
  document.getElementById(PROMPT_ID)?.remove();
}
