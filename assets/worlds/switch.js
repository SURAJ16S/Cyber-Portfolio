/* Changing worlds keeps your place: every page uses the same section names. */
'use strict';
{
  const PARTS = ['work', 'tools', 'records', 'stack', 'desk'];
  document.querySelectorAll('.worlds a').forEach(a => a.addEventListener('click', () => { a.hash = PARTS.filter(id => document.getElementById(id)?.getBoundingClientRect().top < innerHeight / 2).pop() || ''; }));
  /* Late fonts move the page, so settle on the section again once everything is in. */
  const id = location.hash.slice(1); let moved = false;
  if (PARTS.includes(id)) {
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(type, () => { moved = true; }, { once: true, passive: true });
    const settle = () => { if (!moved) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' }); };
    settle(); addEventListener('load', () => { settle(); document.fonts?.ready.then(settle); });
  }
}
