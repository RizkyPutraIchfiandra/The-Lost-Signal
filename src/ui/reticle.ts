const RETICLE_ID = 'reticle';

/**
 * Centre reticle. It only marks the aim point; the prompt still carries the
 * verb and the object name, so the reticle is decorative for assistive tech.
 */
export function ensureReticle(parent: HTMLElement): void {
  if (document.getElementById(RETICLE_ID) !== null) return;
  const reticle = document.createElement('div');
  reticle.id = RETICLE_ID;
  reticle.className = 'reticle';
  reticle.setAttribute('aria-hidden', 'true');
  parent.append(reticle);
}

export function setReticleTargeting(targeting: boolean): void {
  document.getElementById(RETICLE_ID)?.toggleAttribute('data-targeting', targeting);
}
