/* The getaway: a top-down stealth level. The rules are kept apart from the drawing,
   so the level can be simulated and proven beatable without a browser. */
'use strict';
const Getaway = {
  T: 40,
  MAP: [
    '########################',
    '#S....#.......#.......1#',
    '#.....#..oo...#..p.....#',
    '#..o.....oo......oo....#',
    '#.....#.......#..oo..p.#',
    '###.###.......##.###.###',
    '#......................#',
    '#..oo...p..oo....oo....#',
    '#......................#',
    '###.####.###.####.###.##',
    '#.....#........#.......#',
    '#.2.o....o..o....oo..3.#',
    '#.....#........#......E#',
    '########################'
  ],
  ROUTES: [
    { path: [[22, 6], [22, 8], [1, 8], [1, 6]], speed: 64 },
    { path: [[1, 8], [1, 6], [22, 6], [22, 8]], speed: 64 },
    { path: [[8, 1], [12, 1], [12, 4], [8, 4]], speed: 54 },
    { path: [[14, 10], [14, 12], [7, 12], [7, 10]], speed: 54 }
  ],
  CAMERAS: [{ at: [15, 1], mid: .72, arc: .75, rate: .8 }, { at: [16, 10], mid: .5, arc: .62, rate: .95 }],
  PAGES: ['Proof', 'Impact', 'Fix'],
  tile(x, y) { return this.MAP[Math.floor(y / this.T)]?.[Math.floor(x / this.T)] ?? '#'; },
  solid(x, y) { return '#op'.includes(this.tile(x, y)); },
  find(ch) { const y = this.MAP.findIndex(r => r.includes(ch)); return this.mid(this.MAP[y].indexOf(ch), y); },
  mid(cx, cy) { return { x: (cx + .5) * this.T, y: (cy + .5) * this.T }; },
  create() {
    const s = this.find('S');
    return {
      t: 0, p: { ...s, face: 0, walk: 0 }, start: s, exit: this.find('E'), heat: 0, caught: 0, hold: 0, done: false, event: '',
      pages: this.PAGES.map((name, i) => ({ name, got: false, ...this.find(String(i + 1)) })),
      guards: this.ROUTES.map(r => {
        const path = r.path.map(([x, y]) => this.mid(x, y)), a = path[0], b = path[1];
        return { ...a, path, next: 1, speed: r.speed, dir: Math.atan2(b.y - a.y, b.x - a.x), range: 205, fov: .95, walk: 0, sees: false };
      }),
      cams: this.CAMERAS.map(c => ({ ...this.mid(...c.at), ...c, dir: c.mid, range: 250, fov: .62, sees: false }))
    };
  },
  /* How far a ray travels before it meets something solid. */
  ray(x, y, a, max) {
    const dx = Math.cos(a), dy = Math.sin(a);
    for (let d = 0; d < max; d += 5) if (this.solid(x + dx * d, y + dy * d)) return d;
    return max;
  },
  spots(eye, p) {
    const dx = p.x - eye.x, dy = p.y - eye.y, d = Math.hypot(dx, dy);
    if (d > eye.range) return false;
    const a = Math.atan2(dy, dx), off = Math.atan2(Math.sin(a - eye.dir), Math.cos(a - eye.dir));
    return Math.abs(off) < eye.fov / 2 && this.ray(eye.x, eye.y, a, d) >= d - 5;
  },
  step(s, dx, dy, dt) {
    s.event = '';
    if (s.done) return;
    s.t += dt;
    if (s.hold > 0) {
      s.hold -= dt;
      if (s.hold <= 0) { Object.assign(s.p, s.start); s.heat = 0; }
      return;
    }
    const len = Math.hypot(dx, dy);
    if (len > .05) {
      const v = 122 * Math.min(1, len) * dt, ux = dx / len * v, uy = dy / len * v, r = 12;
      const free = (x, y) => ![[-r, -r], [r, -r], [-r, r], [r, r]].some(([a, b]) => this.solid(x + a, y + b));
      if (free(s.p.x + ux, s.p.y)) s.p.x += ux;
      if (free(s.p.x, s.p.y + uy)) s.p.y += uy;
      s.p.face = Math.atan2(dy, dx);
      s.p.walk += v;
    }
    s.guards.forEach(g => {
      const to = g.path[g.next], gx = to.x - g.x, gy = to.y - g.y, d = Math.hypot(gx, gy), want = Math.atan2(gy, gx);
      if (d < 1.5) { g.next = (g.next + 1) % g.path.length; return; }
      const off = Math.atan2(Math.sin(want - g.dir), Math.cos(want - g.dir));
      if (Math.abs(off) > .04) { g.dir += Math.sign(off) * Math.min(Math.abs(off), 2.6 * dt); if (Math.abs(off) > .3) return; }
      const v = Math.min(d, g.speed * dt);
      g.x += gx / d * v;
      g.y += gy / d * v;
      g.walk += v;
    });
    s.cams.forEach(c => { c.dir = c.mid + Math.sin(s.t * c.rate) * c.arc; });
    let seen = false;
    [...s.guards, ...s.cams].forEach(e => { e.sees = this.spots(e, s.p); seen ||= e.sees; });
    const bump = s.guards.some(g => Math.hypot(g.x - s.p.x, g.y - s.p.y) < 24);
    s.heat = bump ? 1 : Math.max(0, s.heat + (seen ? dt / .55 : -dt / 1.1));
    if (s.heat >= 1) { s.caught++; s.hold = .9; s.event = 'caught'; return; }
    s.pages.forEach(g => { if (!g.got && Math.hypot(g.x - s.p.x, g.y - s.p.y) < 26) { g.got = true; s.event = 'page'; } });
    if (s.pages.every(g => g.got) && Math.hypot(s.exit.x - s.p.x, s.exit.y - s.p.y) < 26) { s.done = true; s.event = 'out'; }
  }
};

if (typeof document !== 'undefined') {
  const box = $('#getaway'), cv = $('#yard'), g = cv.getContext('2d'), btn = $('#run'), list = $$('#pages li');
  const T = Getaway.T, W = 24 * T, H = 14 * T, keys = new Set();
  const KEYS = { ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd', ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' };
  let s = Getaway.create(), playing = false, aim = null, shake = 0, view = { x: 0, y: 0, w: W, h: H, k: 1 };

  const fit = () => {
    const small = cv.clientWidth < 620, dpr = Math.min(2, devicePixelRatio || 1);
    view.w = small ? 12 * T : W;
    view.h = small ? 12 * T : H;
    cv.width = Math.round(cv.clientWidth * dpr);
    cv.height = Math.round(cv.width * view.h / view.w);
    view.k = cv.width / view.w;
    draw();
  };
  const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  const cone = (e, colour) => {
    const pts = [[e.x, e.y]], n = 34;
    for (let i = 0; i <= n; i++) { const a = e.dir - e.fov / 2 + e.fov * i / n, d = Getaway.ray(e.x, e.y, a, e.range); pts.push([e.x + Math.cos(a) * d, e.y + Math.sin(a) * d]); }
    g.globalAlpha = .86;
    poly(colour, pts);
    g.globalAlpha = 1;
  };
  const person = (o, dir, body, hat, r) => {
    const sway = Math.sin(o.walk / 9) * 5;
    g.save();
    g.translate(o.x + 4, o.y + 5);
    g.rotate(dir);
    g.fillStyle = NIGHT;
    g.beginPath(); g.ellipse(0, 0, r * .75, r * 1.2, 0, 0, TAU); g.fill();
    g.restore();
    g.save();
    g.translate(o.x, o.y);
    g.rotate(dir);
    g.fillStyle = INK;
    g.beginPath(); g.ellipse(sway, -r * .55, r * .5, r * .3, 0, 0, TAU); g.ellipse(-sway, r * .55, r * .5, r * .3, 0, 0, TAU); g.fill();
    g.fillStyle = body;
    g.beginPath(); g.ellipse(0, 0, r * .72, r * 1.15, 0, 0, TAU); g.fill();
    g.fillStyle = hat;
    g.beginPath(); g.arc(0, 0, r * .62, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(r * .42, 0, r * .42, r * .6, 0, 0, TAU); g.fill();
    g.restore();
  };
  function draw() {
    const cx = Math.max(0, Math.min(W - view.w, s.p.x - view.w / 2)), cy = Math.max(0, Math.min(H - view.h, s.p.y - view.h / 2));
    const jx = shake ? (Math.random() - .5) * shake * 16 : 0, jy = shake ? (Math.random() - .5) * shake * 16 : 0;
    g.setTransform(view.k, 0, 0, view.k, (-cx + jx) * view.k, (-cy + jy) * view.k);
    view.x = cx;
    view.y = cy;
    g.fillStyle = '#14505a';
    g.fillRect(-20, -20, W + 40, H + 40);
    g.fillStyle = '#195e67';
    for (let y = 0; y < 14; y++) for (let x = y % 2; x < 24; x += 2) g.fillRect(x * T, y * T, T, T);
    const ex = s.exit, ready = s.pages.every(p => p.got);
    g.fillStyle = ready ? SUN : '#3f9486';
    g.fillRect(ex.x - 18, ex.y - 18, 36, 36);
    g.fillStyle = INK;
    g.font = '12px "Dela Gothic One",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('OUT', ex.x, ex.y + 1);
    s.cams.forEach(c => cone(c, c.sees ? RED : SUN));
    s.guards.forEach(o => cone(o, o.sees ? RED : SUN));
    s.pages.forEach((p, i) => {
      if (p.got) return;
      g.save();
      g.translate(p.x, p.y + Math.sin(s.t * 3 + i) * 3);
      g.rotate(Math.sin(s.t * 2 + i) * .16 - .1);
      g.fillStyle = NIGHT; g.fillRect(-9, -11, 25, 31);
      g.fillStyle = PINK; g.fillRect(-13, -16, 25, 31);
      g.fillStyle = RED; g.fillRect(-9, -11, 17, 4);
      g.fillStyle = INK; g.fillRect(-9, -4, 17, 2.5); g.fillRect(-9, 1, 13, 2.5); g.fillRect(-9, 6, 15, 2.5);
      g.restore();
    });
    // walls cast one flat shadow, down and to the right
    Getaway.MAP.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') poly('#0d3843', [[x * T + T, y * T], [x * T + T + 10, y * T + 12], [x * T + T + 10, y * T + T + 12], [x * T + 10, y * T + T + 12], [x * T, y * T + T], [x * T + T, y * T + T]]); }));
    Getaway.MAP.forEach((row, y) => [...row].forEach((c, x) => {
      const X = x * T, Y = y * T;
      if (c === '#') {
        g.fillStyle = '#071c26';
        g.fillRect(X, Y, T + .5, T + .5);
        if (Getaway.MAP[y + 1] && Getaway.MAP[y + 1][x] !== '#') { g.fillStyle = EMBER; g.fillRect(X, Y + T - 8, T + .5, 8); }
      } else if (c === 'o') {
        g.fillStyle = '#0d3843'; g.fillRect(X + 6, Y + 8, T, T);
        g.fillStyle = RED; g.fillRect(X + 1, Y + 1, T - 2, T - 2);
        g.fillStyle = REDD; g.fillRect(X + 1, Y + T - 11, T - 2, 10);
        g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(X + 8, Y + 8); g.lineTo(X + T - 8, Y + T - 16); g.moveTo(X + T - 8, Y + 8); g.lineTo(X + 8, Y + T - 16); g.stroke();
      } else if (c === 'p') {
        for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.fillStyle = k % 2 ? PETROL : '#7fc4ad'; g.beginPath(); g.ellipse(X + 20 + Math.cos(a) * 10, Y + 20 + Math.sin(a) * 10, 12, 5.5, a, 0, TAU); g.fill(); }
        g.fillStyle = RED; g.beginPath(); g.arc(X + 20, Y + 20, 5, 0, TAU); g.fill();
      }
    }));
    s.cams.forEach(c => { g.save(); g.translate(c.x, c.y); g.rotate(c.dir); g.fillStyle = INK; g.fillRect(-13, -8, 24, 16); g.fillStyle = c.sees ? RED : PINK; g.fillRect(9, -5, 7, 10); g.restore(); });
    s.guards.forEach(o => person(o, o.dir, RED, INK, 16));
    person(s.p, s.p.face, PINK, INK, 14);
    if (s.heat > .02) {
      g.lineWidth = 5;
      g.strokeStyle = RED;
      g.beginPath(); g.arc(s.p.x, s.p.y, 23, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s.heat)); g.stroke();
    }
    if (s.hold > 0) {
      g.setTransform(view.k, 0, 0, view.k, 0, 0);
      g.save();
      g.translate(view.w / 2, view.h / 2);
      g.rotate(-.06);
      g.fillStyle = RED; g.fillRect(-view.w, -56, view.w * 2, 112);
      g.fillStyle = INK; g.font = '58px "Dela Gothic One",sans-serif'; g.fillText('Spotted', 0, 4);
      g.restore();
    }
  }
  const pages = () => list.forEach((li, i) => li.classList.toggle('got', s.pages[i].got));
  const finish = () => {
    stop();
    Job.s.out = Job.s.out < 0 ? s.caught : Math.min(Job.s.out, s.caught);
    Job.save();
    Job.draw();
    if (Job.s.open) Job.report();
    say(box, s.caught ? `You're out, after being spotted ${s.caught === 1 ? 'once' : s.caught + ' times'}. Proof, impact, fix: that's a whole report.` : "You're out, and nobody saw a thing. Proof, impact, fix: that's a whole report.", 'good');
    beep('win');
    burst(cv);
    btn.textContent = 'Run it again';
  };
  const tick = dt => {
    const r = cv.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) { stop(); say(box, 'Paused. Press the button to carry on.'); btn.textContent = 'Carry on'; return; }
    let dx = keys.has('r') - keys.has('l'), dy = keys.has('d') - keys.has('u');
    if (aim) {
      const k = view.w / r.width;
      dx = (aim.x - r.left) * k + view.x - s.p.x;
      dy = (aim.y - r.top) * k + view.y - s.p.y;
      if (Math.hypot(dx, dy) < 8) dx = dy = 0;
    }
    Getaway.step(s, dx, dy, dt);
    shake = Math.max(0, shake - dt * 2);
    if (s.event === 'caught') { shake = calm ? 0 : 1; beep('no'); say(box, "Spotted. Back to the start, but you keep the pages you've found.", 'bad'); }
    if (s.event === 'page') { beep('set'); pages(); const left = s.pages.filter(p => !p.got).length; say(box, left ? `Page found. ${left} to go.` : 'All three. Now get to the way out, bottom right.', 'good'); }
    if (s.event === 'out') finish();
    draw();
  };
  function start() {
    if (s.done) { s = Getaway.create(); pages(); }
    Job.begin();
    playing = true;
    cv.classList.add('on');
    cv.focus({ preventScroll: true });
    const frame = $('.play', box), r = frame.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight) frame.scrollIntoView({ block: 'start', behavior: 'instant' });
    Music.tense(true);
    say(box, 'Stay out of the light.');
    btn.textContent = 'Pause';
    Ticker.add(tick);
  }
  function stop() {
    playing = false;
    aim = null;
    keys.clear();
    cv.classList.remove('on');
    Music.tense(false);
    Ticker.remove(tick);
    btn.textContent = 'Carry on';
  }
  btn.addEventListener('click', () => { if (playing) { stop(); say(box, 'Paused.'); } else start(); });
  cv.addEventListener('keydown', e => {
    if (!playing) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } return; }
    if (e.key === 'Escape') { stop(); say(box, 'Paused.'); btn.focus(); return; }
    const k = KEYS[e.key];
    if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    keys.add(k);
  });
  addEventListener('keyup', e => { if (KEYS[e.key]) keys.delete(KEYS[e.key]); });
  cv.addEventListener('blur', () => keys.clear());
  // A click starts it, not a touch, so swiping past the yard still scrolls the page.
  cv.addEventListener('click', () => { if (!playing && !s.done) start(); });
  cv.addEventListener('pointerdown', e => { if (!playing) return; cv.setPointerCapture(e.pointerId); aim = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointermove', e => { if (aim) aim = { x: e.clientX, y: e.clientY }; });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { aim = null; }));
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
  fit();
}
if (typeof module !== 'undefined') module.exports = Getaway;
