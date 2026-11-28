const PROMPT_ID = 'interact-prompt';

/** Text prompt for the current target. It never carries the only clue data. */
export function showPrompt(text: string): void {
  const existing = document.getElementById(PROMPT_ID);
  const prompt = existing ?? document.createElement('p');

  if (existing === null) {
    prompt.id = PROMPT_ID;
    prompt.className = 'prompt';
    (document.getElementById('app') ?? document.body).append(prompt);
  }

  prompt.textContent = text;
}

export function hidePrompt(): void {
  document.getElementById(PROMPT_ID)?.remove();
}
