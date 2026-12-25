/* The next job. A torch, a lock, and no answers. */
'use strict';
{
  const art = document.querySelector('#nextArt'), dot = document.querySelector('#torchDot'), heap = art.querySelector('.heap'), lock = document.querySelector('#nextTry'), say = document.querySelector('#nextSay');
  const LINES = ['It\'s locked. Obviously.', 'Something inside moved to the other side.', 'The lock is warm now. That can\'t be good.', 'The lookout says to come back in early 2027.', 'You heard your own name. Probably the wind.'];
  let n = 0, x = 616, y = 400, tx = x, ty = y, raf = 0; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = () => { raf = 0; x += (tx - x) * (still ? 1 : .16); y += (ty - y) * (still ? 1 : .16); dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1)); if (Math.abs(tx - x) + Math.abs(ty - y) > .5) raf = requestAnimationFrame(draw); };
  const aim = e => { const r = art.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 1240; ty = (e.clientY - r.top) / r.height * 640; raf ||= requestAnimationFrame(draw); };
  const shake = () => { say.textContent = LINES[n++ % LINES.length]; heap.classList.remove('jolt', 'breath'); void heap.getBoundingClientRect(); heap.classList.add('jolt'); };
  heap.addEventListener('animationend', () => { heap.classList.remove('jolt'); heap.classList.add('breath'); });
  art.addEventListener('pointermove', aim); art.addEventListener('click', e => { aim(e); shake(); }); lock.hidden = false; lock.addEventListener('click', shake); heap.classList.add('breath'); draw();
}
