/* Small tools every world uses. */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
const tell = (el, text, mood = '') => { el.textContent = text; el.dataset.mood = mood; };

/* The same name always gives the same random numbers, so each project keeps its own artwork. */
const rng = seed => {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
};

/* A canvas that fits its box and only draws while it's on screen.
   With reduced motion it draws one still frame, unless a game sets `live`. */
const stage = (cv, draw, still = 8) => {
  const c = cv.getContext('2d'), s = { w: 0, h: 0, live: false, now: still };
  let raf = 0, last = 0, seen = false;
  const tick = t => {
    raf = 0;
    if (!s.w) return;
    const dt = Math.min(.05, Math.max(0, t - last) / 1000);
    last = t;
    if (!calm || s.live) s.now += dt;
    draw(c, s.w, s.h, s.now, dt);
    if (seen && (!calm || s.live)) raf = requestAnimationFrame(tick);
  };
  s.redraw = () => { raf ||= requestAnimationFrame(tick); };
  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio || 1, 2);
    s.w = cv.clientWidth; s.h = cv.clientHeight;
    cv.width = s.w * d; cv.height = s.h * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    s.redraw();
  }).observe(cv);
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen) s.redraw(); }).observe(cv);
  return s;
};

/* Adds .in when something first scrolls into view. Nothing is hidden before that. */
const arrive = (els, fn) => { const io = new IntersectionObserver(list => list.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add('in'); fn?.(e.target); }), { rootMargin: '0px 0px -12% 0px' }); els.forEach(e => io.observe(e)); };

/* Pointer position inside an element, in its own pixels. */
const where = (e, el) => { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) * el.clientWidth / r.width, y: (e.clientY - r.top) * el.clientHeight / r.height }; };

/* Saved between visits when the browser allows it. */
const Store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };

/* Every sound is made on the spot. Silent until the visitor asks for it. */
const Sound = {
  on: false, bed: null, stopBed: null,
  toggle() {
    Sound.on = !Sound.on;
    if (Sound.on) { Sound.ac ||= new AudioContext(); Sound.ac.resume(); if (!Sound.out) { Sound.out = Sound.ac.createGain(); Sound.out.connect(Sound.ac.destination); } Sound.out.gain.value = .5; Sound.stopBed = Sound.bed?.(); }
    else { Sound.out.gain.value = 0; Sound.stopBed?.(); Sound.stopBed = null; }
    return Sound.on;
  },
  /* one note. o: type, v(olume), to (slide to), at (delay) */
  tone(f, len = .2, o = {}) {
    if (!Sound.on) return; const { ac, out } = Sound, t = ac.currentTime + (o.at || 0), osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v ?? .25, t + Math.min(.02, len / 4)); g.gain.exponentialRampToValueAtTime(.0008, t + len); osc.connect(g).connect(out); osc.start(t); osc.stop(t + len + .05);
  },
  /* filtered noise. With no length it runs until the returned function is called */
  hiss(len, o = {}) {
    if (!Sound.on) return () => {}; const { ac, out } = Sound, t = ac.currentTime + (o.at || 0);
    if (!Sound.noise) { const b = Sound.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = Sound.noise; src.loop = true; fl.type = o.type || 'bandpass'; fl.frequency.setValueAtTime(o.f || 900, t); fl.Q.value = o.q ?? .8;
    if (len) { if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + len); g.gain.setValueAtTime(o.v ?? .3, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); } else g.gain.value = o.v ?? .1;
    if (o.sway) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.sway; lg.gain.value = (o.v ?? .1) * .6; l.connect(lg).connect(g.gain); l.start(); }
    src.connect(fl).connect(g).connect(out); src.start(t); if (len) src.stop(t + len + .05); return () => { try { src.stop(); } catch { /* already stopped */ } };
  },
  good() { [523, 659, 784].forEach((f, i) => Sound.tone(f, .35, { at: i * .09, v: .16, type: 'triangle' })); },
  bad() { Sound.tone(150, .3, { to: 80, v: .25, type: 'triangle' }); }
};

/* Things to find in this world. items: [id, what you did, a nudge for people who haven't] */
const Quest = (world, title, items, prize) => {
  const key = `bagul.${world}`, got = new Set(Store.get(key, []).filter(k => items.some(i => i[0] === k)));
  const list = make('ol'), count = make('span'), news = make('p', { className: 'news' }), snd = make('button', { type: 'button', className: 'snd', textContent: 'Sound' }), wipe = make('button', { type: 'button', textContent: 'Start over' });
  const box = make('details', { className: 'quest' }, make('summary', {}, make('b', { textContent: title }), count), list, wipe);
  news.setAttribute('role', 'status'); snd.setAttribute('aria-pressed', 'false'); snd.addEventListener('click', () => snd.setAttribute('aria-pressed', Sound.toggle()));
  const show = () => { count.textContent = `${got.size} of ${items.length}`; list.replaceChildren(...items.map(([id, done, hint]) => make('li', { className: got.has(id) ? 'got' : '', textContent: got.has(id) ? done : hint }))); };
  wipe.addEventListener('click', () => { got.clear(); Store.set(key, []); show(); });
  document.body.append(make('div', { className: 'kitbar' }, news, box, snd)); show(); let timer;
  return { got, done(id) {
    if (got.has(id)) return; got.add(id); Store.set(key, [...got]); show(); const all = got.size === items.length;
    news.textContent = `${items.find(i => i[0] === id)[1]}. ${all ? prize : `${got.size} of ${items.length}`}`; news.classList.add('up'); clearTimeout(timer); timer = setTimeout(() => news.classList.remove('up'), all ? 9000 : 4200); Sound.good();
  } };
};

/* Dragging. down() may return false to let the page scroll instead. */
const drag = (el, { down, move, up }) => el.addEventListener('pointerdown', e => {
  if (e.button) return; let last = where(e, el), v = { x: 0, y: 0 }, t = e.timeStamp; const from = last; if (down?.(last, e) === false) return;
  el.setPointerCapture?.(e.pointerId);
  const go = q => { const p = where(q, el), dt = Math.max(1, q.timeStamp - t) / 1000; v = { x: mix(v.x, (p.x - last.x) / dt, .5), y: mix(v.y, (p.y - last.y) / dt, .5) }; move?.(p, { x: p.x - last.x, y: p.y - last.y }, q); last = p; t = q.timeStamp; };
  const end = q => { el.removeEventListener('pointermove', go); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); up?.(last, v, Math.hypot(last.x - from.x, last.y - from.y) < 6, q); };
  el.addEventListener('pointermove', go); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
});
/* Hands a written message to the visitor's own mail app. */
const post = (subject, body) => { location.href = `${$('.ways a[href^="mailto:"]').href}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; };
/* A shape on an SVG drawing that acts as a button. */
const press = (el, fn) => { el.addEventListener('click', fn); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } }); };
