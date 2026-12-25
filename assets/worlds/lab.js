/* The weapons laboratory: things to turn, launch, defuse, shoot at and press. */
'use strict';
document.documentElement.classList.add('live'); $$('.js').forEach(e => { e.hidden = false; });
const Clear = Quest('lab', 'Clearance', [
  ['strip', 'You stripped the weapon', 'Look at all seven parts of the captured weapon'],
  ['door', 'You opened the bunker', 'Turn the wheel on the bunker door'],
  ['red', 'You pressed it', 'Press the button you were told not to press'],
  ['belt', 'You tried every gadget', 'Use all six gadgets on the belt'],
  ['hex', 'You broke the hex lock', 'Break all three layers of a hex lock'],
  ['sim', 'Your network held', 'Find one defence plan that holds against all three weapons'],
  ['bomb', 'You defused the bomb', 'Clear four modules before the clock runs out'],
  ['dome', 'You defended the server', 'Hold off three waves'],
  ['core', 'Your program won the core war', 'Beat the bomber or the scanner in a best of 100'],
  ['bombe', 'You broke the Enigma', 'Find where the words sit, then run the bombe'],
  ['worm', 'You contained the worm', 'Shut the worm in'],
  ['sign', 'You wrote a clean signature', 'Write a signature that catches a whole family'],
  ['react', 'You found five pairings', 'Find five tools that work together'],
  ['mix', 'You pressed a whole web app', 'Four parts make a web app, front to back']
], 'Full clearance. You may keep the goggles');
Sound.bed = () => { const a = Sound.hiss(0, { f: 95, type: 'lowpass', v: .3 }), id = setInterval(() => { if (Math.random() < .35) { const f = 700 + Math.random() * 900; Sound.tone(f, .5, { v: .03 }); Sound.tone(f * 1.51, .35, { v: .02 }); } }, 1500); return () => { a(); clearInterval(id); }; };
const blip = (f = 420) => Sound.tone(f, .07, { type: 'square', v: .06 }), clank = (v = .5) => { Sound.hiss(.09, { f: 2400, q: 3, v }); for (const f of [310, 523, 871]) Sound.tone(f, .4, { v: v * .14 }); }, boom = (v = 1) => { Sound.hiss(1.3, { f: 700, to: 50, type: 'lowpass', v }); Sound.tone(70, .8, { to: 28, v: v * .8 }); };
const pickOf = a => a[Math.random() * a.length | 0], mixUp = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const C = { ink: '#0d0f1c', red: '#ff5a1f', bone: '#eef2fb', steel: '#cfd7ea', olive: '#1b2156', yellow: '#7dffd0', green: '#35d6a0', blue: '#2b3dff' };
const STENCIL = '"Big Shoulders Stencil","Arial Narrow",sans-serif', TEXT = 'B612,"Segoe UI",sans-serif', MONO = '"B612 Mono",Consolas,monospace';

/* a model you can spin by hand. frame() says where it stands; swap() takes it to pieces and builds the next one */
const Model = (cv, parts, { frame, base, yaw = -.6, pitch = .42, turn = 0, over, tap, hot, pop } = {}) => {
  const m = { parts, apart: 0, want: 0, yaw, pitch, next: null, list: [] }; let vy = 0, vp = 0, held = false, rest = 9;
  const s = m.stage = stage(cv, (c, w, h, t, dt) => {
    if (!held) { m.yaw += vy * dt; m.pitch += vp * dt; const k = Math.exp(-dt * 2); vy *= k; vp *= k; rest += dt; if (!calm && rest > 2.5) { m.yaw += turn * dt; m.pitch = mix(m.pitch, pitch, dt * .8); } } m.pitch = clamp(m.pitch, -1.3, 1.3);
    if (m.next) { m.apart += dt * 6; if (m.apart > 1.5 || calm) { m.parts = m.next; m.next = null; m.apart = calm ? 0 : 1.5; m.want = 0; } } else m.apart = calm ? m.want : mix(m.apart, m.want, 1 - Math.exp(-dt * 6));
    c.clearRect(0, 0, w, h); m.list = Solid.faces(m.parts, { base, yaw: m.yaw, pitch: m.pitch, t: calm ? .4 : t, hot, apart: pop ? i => m.apart + pop(i) : m.apart, ...frame(w, h, m.apart, t) }); Solid.draw(c, m.list, w < 420 ? 1.3 : 1.9); over?.(c, w, h, m, t);
  });
  m.swap = next => { m.next = next; s.redraw(); }; m.set = v => { m.want = v; s.redraw(); };
  drag(cv, { down: () => { held = true; vy = vp = 0; }, move: (p, d) => { m.yaw += d.x * .008; m.pitch += d.y * .008; rest = 0; s.redraw(); }, up: (p, v, tapped) => { held = false; if (tapped) tap?.(Solid.pick(m.list, p.x, p.y), m); else { vy = clamp(v.x * .008, -9, 9); vp = clamp(v.y * .006, -5, 5); } s.redraw(); } });
  return m;
};

/* The captured weapon. */
{
  const PART = {
    Delivery: ['How it arrives. A phishing email, a poisoned update, a USB stick in the car park.', 'Filter mail, check that updates are signed, and block unknown devices.'],
    Targeting: ['Checks where it has landed. On the wrong machine it plays dead, so nobody studies it.', 'Set out decoy machines. It shows itself on those.'],
    Exploit: ['The flaw it uses to run. Usually an old one, with a patch already waiting.', 'Patch quickly. It is dull, and it works.'],
    Payload: ['What it came to do: lock your files, copy them, or break something for good.', 'Offline backups, and accounts that can only reach what they need.'],
    Persistence: ['How it survives a restart. A new service, a scheduled task, an account nobody remembers making.', 'Keep a list of what starts with each machine, and question every change.'],
    'Command and control': ['How it takes orders, usually dressed up as ordinary web traffic.', 'Limit what may talk to the outside, and look for things that call home on schedule.'],
    Cover: ['Packed code and stolen certificates, so everything about it looks normal.', 'Judge what it does, not how it looks.']
  };
  const names = Object.keys(PART), seen = new Set(), box = $('#names'), say = $('#partSay'), slide = $('#apart'), parts = Armoury.weapon; let on = '', kick = 0;
  const m = Model($('#weapon'), parts, {
    base: [0, 0, -Math.PI / 2], yaw: -.38, pitch: .3, hot: p => p.name === on, pop: i => parts[i].name === on ? .16 : 0,
    frame: (w, h, a, t) => ({ x: w / 2 - 4, y: h * .53 + (calm ? 0 : Math.sin(t * 1.1) * 5), zoom: Math.min(w * .88 / (450 + 410 * a), h / 178) }),
    tap: i => { if (i >= 0) choose(m.parts[i].name); },
    over: (c, w, h, q) => {
      const a = clamp((q.apart - .2) * 4); if (!a) return; c.globalAlpha = a; c.textAlign = 'center'; const small = w < 760;
      names.forEach((n, i) => { const pts = q.list.filter(f => q.parts[f.i].name === n).flatMap(f => f.p); if (!pts.length) return; const x = (Math.min(...pts.map(p => p[0])) + Math.max(...pts.map(p => p[0]))) / 2, top = Math.min(...pts.map(p => p[1])), y = Math.max(small ? 22 : 30, top - (small ? 20 : i % 2 ? 26 : 58)); c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x, top - 4); c.lineTo(x, y + 5); c.stroke(); c.font = `900 ${small ? 20 : 25}px ${STENCIL}`; const label = small ? String(i + 1) : n, half = c.measureText(label).width / 2 + 8; c.fillStyle = n === on ? C.ink : C.bone; c.fillRect(clamp(x, half, w - half) - half, y - (small ? 18 : 23), half * 2, small ? 24 : 30); c.fillStyle = n === on ? C.yellow : C.ink; c.fillText(label, clamp(x, half, w - half), y); }); c.globalAlpha = 1;
    }
  });
  const choose = n => { on = n; $('.ribbon').hidden = true; seen.add(n); clank(.3); if (m.want < .2) { slide.value = 55; m.set(.55); } for (const b of box.children) { b.setAttribute('aria-pressed', b.dataset.n === n); if (seen.has(b.dataset.n)) b.classList.add('done'); } say.replaceChildren(make('b', { textContent: `${n}. ` }), PART[n][0], make('br'), make('b', { textContent: 'To stop it: ' }), PART[n][1]); m.stage.redraw(); if (seen.size === 7) Clear.done('strip'); };
  names.forEach((n, i) => { const b = make('button', { type: 'button', textContent: `${i + 1} ${n}` }); b.dataset.n = n; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => choose(n)); box.append(b); });
  slide.addEventListener('input', () => { const v = slide.value / 100; $('.ribbon').hidden = true; if (Math.abs(v - kick) > .06) { kick = v; blip(200 + v * 500); } m.set(v); }); globalThis.Weapon = { m, names, choose };
}
/* The rack: one machine falls apart and its pieces become the next. */
{
  const rack = $('.rack'), view = $('#viewer'), notes = $$('.notes article'), id = a => a.id.slice(5), wide = matchMedia('(min-width:900px)'); rack.classList.add('on');
  const cv = make('canvas'), size = (w, h, a) => ({ x: w / 2, y: h / 2, zoom: Math.min(w, h) / (270 + 190 * a) }), flip = (i, m) => { m.set(m.want ? 0 : .95); clank(.4); }; view.append(cv);
  const big = Model(cv, Armoury[id(notes[0])], { frame: size, turn: .35, tap: flip }); let now;
  const show = a => { if (a === now) return; now?.classList.remove('now'); if (now) big.swap(Armoury[id(a)]); now = a; a.classList.add('now'); };
  const io = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) show(e.target); }), { rootMargin: '-50% 0px -50% 0px' }); notes.forEach(a => io.observe(a)); show(notes[0]);
  /* on a small screen every machine stands beside its own text */
  const near = new IntersectionObserver(list => list.forEach(e => { if (!e.isIntersecting || wide.matches) return; const still = $('.still', e.target); if (!still) return; const own = make('canvas'); own.setAttribute('aria-hidden', 'true'); still.replaceWith(own); Model(own, Armoury[id(e.target)], { frame: size, turn: .5, tap: flip }); }), { rootMargin: '200px' }); notes.forEach(a => near.observe(a)); globalThis.Rack = { big, get now() { return now; } };
}
/* The bunker door opens as the wheel turns. */
{
  const wheel = $('#wheel'), svg = wheel.ownerSVGElement, L = $('#doorL'), R = $('#doorR'), btn = $('#spin'); let turn = 0, shown = 0, raf = 0, last = null, clicks = 0;
  const draw = () => { raf = 0; shown = calm ? turn : mix(shown, turn, .14); const open = clamp((shown - 1) / 1.6); wheel.setAttribute('transform', `translate(0 ${open * 470}) rotate(${shown * 200} 300 220)`); L.setAttribute('transform', `translate(${-open * 262} 0)`); R.setAttribute('transform', `translate(${open * 262} 0)`); if (Math.abs(turn - shown) > .003) raf = requestAnimationFrame(draw); };
  const add = v => { turn = clamp(turn + v, 0, 2.6); if ((clicks += Math.abs(v)) > .16) { clicks = 0; Sound.hiss(.05, { f: 1500, q: 4, v: .4 }); } if (turn >= 2.4) { turn = 2.6; if (!Clear.got.has('door')) Clear.done('door'); btn.textContent = 'Close it again'; } else if (turn < .1) btn.textContent = 'Turn the wheel'; raf ||= requestAnimationFrame(draw); };
  const angle = e => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  wheel.addEventListener('pointerdown', e => { last = angle(e); wheel.setPointerCapture(e.pointerId); }); wheel.addEventListener('pointermove', e => { if (last === null) return; const a = angle(e), d = Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a; add(Math.abs(d) * .55); }); for (const k of ['pointerup', 'pointercancel']) wheel.addEventListener(k, () => { last = null; });
  btn.addEventListener('click', () => { if (turn >= 2.5) { turn = 0; clank(); add(0); } else { add(.9); clank(.6); } });
}
/* The silo. Its doors never open more than a crack. */
{
  const { ring, slab, tube, box, ball, part } = Solid, H = Math.PI / 2, half = s => { const p = [[0, -112 * s]]; for (let i = 0; i <= 12; i++) { const a = -H + i / 12 * Math.PI; p.push([Math.cos(a) * 112 * s, Math.sin(a) * 112]); } return slab(s > 0 ? p.slice(1) : p.slice(1).reverse(), 16); };
  const parts = [part('', tube(110, 8, 26), C.yellow, [0, -40, 0]), part('', ring(158, 114, 46, 28), '#4a5379', [0, -8, 0]), part('', half(1), C.steel, [0, 14, 0], [70, 0, 0], [-H, 0, 0]), part('', half(-1), C.steel, [0, 14, 0], [-70, 0, 0], [-H, 0, 0]), part('', box(18, 10, 150), C.red, [60, 26, 0], [70, 0, 0]), part('', box(18, 10, 150), C.red, [-60, 26, 0], [-70, 0, 0]), ...[0, 1, 2, 3].flatMap(i => { const a = i * H + .78, x = Math.cos(a) * 176, z = Math.sin(a) * 176; return [part('', box(24, 34, 24), '#262c4f', [x, -12, z]), part('', ball(9, 9, 6), C.red, [x, 14, z])]; })];
  const cv = $('#silo'), red = $('#red'), say = $('#redSay'); let open = 0, want = 0, shake = 0, armed = false, n = 0, busy = false, puffs = Array.from({ length: 46 }, (_, i) => ({ a: i * 2.4, l: i / 46 }));
  const s = stage(cv, (c, w, h, t, dt) => {
    const small = w < 900, x = w * (small ? .5 : .72), y = small ? w * .56 : h * .6, z = small ? w / 430 : Math.min(h / 560, w / 1100); open = calm ? want : mix(open, want, 1 - Math.exp(-dt * 3)); shake = Math.max(0, shake - dt * .5);
    c.fillStyle = '#070813'; c.fillRect(0, 0, w, h); c.fillStyle = '#0d0f1c'; c.beginPath(); c.ellipse(x, y + 40 * z, 420 * z, 170 * z, 0, 0, TAU); c.fill(); const jx = calm ? 0 : Math.sin(t * 71) * shake * 9, jy = calm ? 0 : Math.cos(t * 83) * shake * 6;
    const list = Solid.faces(parts, { x: x + jx, y: y + jy, zoom: z, yaw: .45 + (calm ? 0 : Math.sin(t * .2) * .12), pitch: .62, apart: open, t }); Solid.draw(c, list, 2.2);
    /* light through the gap, and the shape that keeps getting in its way */
    if (open > .02) { const k = clamp(open * 3); c.save(); c.globalAlpha = k * .8; const g = c.createLinearGradient(0, y, 0, y - 460 * z); g.addColorStop(0, '#b5ffe4'); g.addColorStop(1, '#b5ffe400'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 30 * z, y); c.lineTo(x - 190 * z, y - 480 * z); c.lineTo(x + 190 * z, y - 480 * z); c.lineTo(x + 30 * z, y); c.fill(); c.globalAlpha = k * .92; c.fillStyle = '#070813'; const rise = y - (190 + Math.sin(t * .9) * 14) * z * k; c.beginPath(); c.moveTo(x - 62 * z, y - 14 * z); c.bezierCurveTo(x - 84 * z, rise + 60 * z, x - 50 * z, rise, x + Math.sin(t) * 8, rise); c.bezierCurveTo(x + 54 * z, rise, x + 88 * z, rise + 64 * z, x + 62 * z, y - 14 * z); c.fill(); c.restore(); }
    const lift = 1 + shake * 3; for (const p of puffs) { if (!calm) p.l += dt * (.09 + shake * .25); if (p.l > 1) p.l -= 1; const r = (150 + p.l * 60) * z, px = x + Math.cos(p.a) * r + Math.sin(t * .5 + p.a) * 14, py = y + Math.sin(p.a) * r * .5 - p.l * 170 * z * lift; c.globalAlpha = (1 - p.l) * .11 * Math.min(1, p.l * 6); c.fillStyle = C.bone; c.beginPath(); c.arc(px, py, (14 + p.l * 46) * z, 0, TAU); c.fill(); } c.globalAlpha = 1;
    /* a warning light sweeps the yard */
    if (!calm) { const a = t * 2.2, bx = Math.cos(a), k = .5 + .5 * Math.sin(a); c.globalAlpha = .1 + shake * .16; c.fillStyle = C.red; c.beginPath(); c.moveTo(x, y - 6 * z); c.lineTo(x + bx * 900 * z - 160 * k * z, y + Math.sin(a) * 420 * z); c.lineTo(x + bx * 900 * z + 160 * k * z, y + Math.sin(a) * 420 * z + 150 * z); c.fill(); c.globalAlpha = 1; }
  });
  const END = ['Hold. The launch window hasn\'t opened. Early 2027, it says here.', 'Hold. It moved. We all saw it move.', 'Hold. Somebody has written "not yet" on the inside of the door.', 'Hold. You are very persistent. So is it.'], pause = ms => new Promise(r => setTimeout(r, ms));
  red.addEventListener('click', async () => {
    if (busy) return; if (!armed) { armed = true; red.classList.add('open'); clank(.4); tell(say, 'The cover is up. You could still walk away.'); return; }
    busy = true; clank(.8); for (const k of ['Three.', 'Two.', 'One.']) { tell(say, k); Sound.tone(440, .16, { type: 'square', v: .12 }); shake = Math.min(1, shake + .35); s.redraw(); await pause(720); }
    want = .3; shake = 1.4; boom(.9); tell(say, 'The doors are opening.'); s.redraw(); await pause(2100); want = 0; clank(1); tell(say, END[n++ % END.length]); Clear.done('red'); s.redraw(); await pause(500); red.classList.remove('open'); armed = busy = false;
  });
}

/* Blast simulator. Each tick, every infected machine tries its neighbours. */
const Blast = {
  ZONES: [['Office', 14, .24, .3], ['Servers', 8, .73, .27], ['Factory', 8, .74, .76], ['Remote staff', 6, .25, .8]], TICKS: 26, CREDITS: 5,
  ARMS: { worm: ['Worm', 'Spreads on its own, through a flaw with a patch waiting', 'Office', 1, .3], ransom: ['Ransomware', 'Arrives by email, then uses stolen passwords', 'Office', 4, .27], wiper: ['Poisoned update', 'Signed, trusted, and starts on the servers', 'Servers', 4, .23] },
  SHIELDS: { patch: ['Patch everything', 2, 'Closes known flaws'], split: ['Split the network', 2, 'Zones can barely talk'], watch: ['Watch every machine', 2, 'Finds and cleans infections'], mfa: ['Second login step', 1, 'A stolen password is not enough'], backup: ['Offline backups', 1, 'Brings most machines back'], filter: ['Mail filter', 1, 'Fewer ways in by email'] },
  build(rand) {
    const nodes = [], links = []; Blast.ZONES.forEach(([, n], z) => { const from = nodes.length; for (let i = 0; i < n; i++) nodes.push({ z, i, n }); for (let i = 0; i < n; i++) { links.push([from + i, from + (i + 1) % n]); if (i % 2) links.push([from + i, from + (i + 2 + (rand() * (n - 4) | 0)) % n]); } });
    const at = z => { const k = nodes.findIndex(q => q.z === z); return k + (rand() * nodes[k].n | 0); }; for (const [a, b, n] of [[0, 1, 3], [1, 2, 3], [0, 3, 2], [3, 1, 2]]) for (let i = 0; i < n; i++) links.push([at(a), at(b)]); return { nodes, links };
  },
  start(arm, set, net, rand) { const [, , zone, n] = Blast.ARMS[arm], z = Blast.ZONES.findIndex(q => q[0] === zone), g = { arm, set, net, tick: 0, state: net.nodes.map(() => 0), hits: [] }, pool = net.nodes.map((q, i) => q.z === z ? i : -1).filter(i => i >= 0); let k = arm === 'ransom' && set.has('filter') ? 1 : n; while (k--) g.state[pool.splice(rand() * pool.length | 0, 1)[0]] = 1; g.hits.push(Blast.down(g)); return g; },
  down: g => g.state.filter(s => s === 1).length,
  odds(g, a, b) { const base = Blast.ARMS[g.arm][4], has = k => g.set.has(k); return base * (has('patch') ? { worm: .1, ransom: .7, wiper: .85 }[g.arm] : 1) * (has('mfa') ? { worm: 1, ransom: .28, wiper: .8 }[g.arm] : 1) * (has('split') && g.net.nodes[a].z !== g.net.nodes[b].z ? .05 : 1); },
  /* 0 working, 1 infected, 2 cleaned and safe, 3 restored */
  step(g, rand) { const tries = [], was = [...g.state]; for (const [p, q] of g.net.links) for (const [a, b] of [[p, q], [q, p]]) if (was[a] === 1 && was[b] === 0 && g.state[b] === 0) { const ok = rand() < Blast.odds(g, a, b); if (ok) g.state[b] = 1; if (ok || rand() < .12) tries.push([a, b, ok]); } if (g.set.has('watch')) was.forEach((s, i) => { if (s === 1 && rand() < .05) g.state[i] = 2; }); g.tick++; g.hits.push(Blast.down(g)); return tries; },
  restore(g, rand) { if (!g.set.has('backup')) return; g.state.forEach((s, i) => { if (s === 1 && rand() < .4) g.state[i] = 3; }); g.hits.push(Blast.down(g)); },
  run(arm, set, rand = Math.random) { const g = Blast.start(arm, set, Blast.build(rand), rand); while (g.tick < Blast.TICKS) Blast.step(g, rand); Blast.restore(g, rand); return g; }
};
{
  const LIMIT = 9, cv = $('#net'), say = $('#simSay'), go = $('#launch'), set = new Set(), held = new Set(); let arm = 'worm', net = Blast.build(rng('office map')), g = null, plain = null, wait = 0, shots = [], rings = [], over = true, slow = 0;
  net.nodes.forEach(q => Object.assign(q, { dx: 0, dy: 0, vx: 0, vy: 0, hit: 0 })); let grab = null;
  const home = (q, w, h) => { const [, n, zx, zy] = Blast.ZONES[q.z], small = w < 620, a = q.i / n * TAU + .3, inner = n > 8 && q.i % 3 === 0; return { x: w * zx + Math.cos(a) * Math.min(w * .19, 190) * (inner ? .42 : 1), y: h * (zy + .035) + Math.sin(a) * h * (small ? .13 : .145) * (inner ? .35 : 1) }; };
  const s = stage(cv, (c, w, h, t, dt) => {
    c.fillStyle = C.bone; c.fillRect(0, 0, w, h); const small = w < 620, r = small ? 9 : 13; Blast.ZONES.forEach(([name, , zx, zy], i) => { const hw = Math.min(w * .235, 245), hh = h * .215; c.fillStyle = ['#dde4f4', '#d0d9ee', '#dde4f4', '#d0d9ee'][i]; c.fillRect(w * zx - hw, h * zy - hh, hw * 2, hh * 2); if (set.has('split')) { c.strokeStyle = C.ink; c.lineWidth = 6; c.setLineDash([18, 8]); c.strokeRect(w * zx - hw, h * zy - hh, hw * 2, hh * 2); c.setLineDash([]); } c.fillStyle = C.ink; c.font = `900 ${small ? 20 : 28}px ${STENCIL}`; c.textAlign = 'left'; c.fillText(name, w * zx - hw + 10, h * zy - hh + (small ? 20 : 28)); });
    const at = net.nodes.map(q => { const p = home(q, w, h); if (q === grab?.q) { q.dx = grab.x - p.x; q.dy = grab.y - p.y; } else if (!calm) { q.vx += (-q.dx * 60 - q.vx * 5) * dt; q.vy += (-q.dy * 60 - q.vy * 5) * dt; q.dx += q.vx * dt; q.dy += q.vy * dt; } else q.dx = q.dy = 0; return { x: p.x + q.dx, y: p.y + q.dy }; });
    if (grab && !calm) for (const [a, b] of net.links) for (const [p, q] of [[a, b], [b, a]]) if (net.nodes[p] === grab.q) { net.nodes[q].vx += (net.nodes[p].dx - net.nodes[q].dx) * dt * 28; net.nodes[q].vy += (net.nodes[p].dy - net.nodes[q].dy) * dt * 28; }
    c.lineWidth = 2; for (const [a, b] of net.links) { const far = net.nodes[a].z !== net.nodes[b].z; c.strokeStyle = far ? '#0d0f1c99' : '#0d0f1c40'; c.beginPath(); c.moveTo(at[a].x, at[a].y); c.lineTo(at[b].x, at[b].y); c.stroke(); }
    shots = shots.filter(q => (q.t += calm ? 1 : dt * 3) < 1); for (const q of shots) { const a = at[q.a], b = at[q.b], k = q.ok ? q.t : q.t < .6 ? q.t : 1.2 - q.t; c.fillStyle = q.ok ? C.red : C.ink; c.beginPath(); c.arc(mix(a.x, b.x, k), mix(a.y, b.y, k) - Math.sin(k * Math.PI) * 22, small ? 4 : 5.5, 0, TAU); c.fill(); }
    net.nodes.forEach((q, i) => { const p = at[i], st = g ? g.state[i] : 0; q.hit = Math.max(0, q.hit - dt * 2); const z = r * (1 + q.hit * .7); c.fillStyle = [C.bone, C.red, C.green, C.blue][st]; c.strokeStyle = C.ink; c.lineWidth = 2.5; c.beginPath(); c.rect(p.x - z * 1.15, p.y - z * .9, z * 2.3, z * 1.6); c.fill(); c.stroke(); c.fillStyle = C.ink; c.fillRect(p.x - z * .7, p.y + z * .95, z * 1.4, 3.5); c.strokeStyle = st === 1 || st === 3 ? '#fff' : C.ink; c.lineWidth = 2.6; c.beginPath(); if (st === 1) { c.moveTo(p.x - z * .4, p.y - z * .5); c.lineTo(p.x + z * .4, p.y + z * .3); c.moveTo(p.x + z * .4, p.y - z * .5); c.lineTo(p.x - z * .4, p.y + z * .3); } else if (st) { c.moveTo(p.x - z * .5, p.y - z * .1); c.lineTo(p.x - z * .1, p.y + z * .3); c.lineTo(p.x + z * .55, p.y - z * .5); } c.stroke(); });
    rings = rings.filter(q => (q.t += dt * 1.6) < 1); for (const q of rings) { c.strokeStyle = C.red; c.globalAlpha = 1 - q.t; c.lineWidth = 7 * (1 - q.t); c.beginPath(); c.arc(at[q.i].x, at[q.i].y, r + q.t * 60, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    if (g && !over) { wait -= dt; slow += dt; if (wait <= 0) { wait = .3; if (g.tick < Blast.TICKS && !(Blast.down(g) === 0 && g.tick > 2)) { for (const [a, b, ok] of Blast.step(g, Math.random)) { shots.push({ a, b, ok, t: 0 }); if (ok) { net.nodes[b].hit = 1; rings.push({ i: b, t: 0 }); if (Sound.on) Sound.hiss(.12, { f: 500 + Math.random() * 500, v: .3 }); } } } else finish(); graph.redraw(); } }
  });
  const graph = stage($('#curve'), (c, w, h) => {
    c.fillStyle = C.bone; c.fillRect(0, 0, w, h); const L = 14, R = w - 150, T = 32, B = h - 14, X = i => mix(L, R, i / (Blast.TICKS + 1)), Y = v => mix(B, T, v / 36); c.fillStyle = C.ink; c.font = `700 14px ${TEXT}`; c.textAlign = 'left'; c.fillText('Machines lost', L, 19); c.strokeStyle = '#0d0f1c38'; c.lineWidth = 1; for (const v of [0, 18, 36]) { c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(R, Y(v)); c.stroke(); }
    const line = (d, col, n) => { c.strokeStyle = col; c.lineWidth = 3.5; c.lineJoin = 'round'; c.beginPath(); d.slice(0, n).forEach((v, i) => c.lineTo(X(i), Y(v))); c.stroke(); return Y(d[Math.min(n, d.length) - 1]); };
    if (!g || !plain) { c.fillText('Launch something to draw this.', L, h / 2 + 12); return; } let y0 = line(plain, '#7a84a3', g.hits.length), y1 = line(g.hits, C.red, 99); const last = plain[Math.min(g.hits.length, plain.length) - 1]; if (Math.abs(y0 - y1) < 20) { const m = clamp((y0 + y1) / 2, T + 10, B - 10); y0 = m - 10; y1 = m + 10; } const x = X(g.hits.length - 1) + 9; c.fillStyle = C.ink; c.fillText(`No defences: ${Math.round(last)}`, x, y0 + 5); c.fillText(`Your plan: ${g.hits.at(-1)}`, x, y1 + 5);
  });
  const finish = () => {
    Blast.restore(g, Math.random); over = true; s.live = false; go.disabled = false; go.textContent = 'Launch again'; const n = Blast.down(g), name = Blast.ARMS[g.arm][0], ok = n <= LIMIT, un = Math.round(plain.at(-1)); marks(ok);
    if (held.size === 3) { Clear.done('sim'); Sound.good(); tell(say, `It holds against all three. You lost ${n} of 36 to the last one. No single defence did that. The layers did.`, 'good'); } else if (ok) tell(say, `Held. ${name} took ${n} of 36. With no defences it takes about ${un}. Keep the plan and try the next weapon.`, 'good'); else { Sound.bad(); tell(say, `${name} took ${n} of 36.${set.size ? ` With no defences it takes about ${un}. You need to keep it to ${LIMIT}.` : ' That is an undefended network. Now spend your five credits.'}`, 'bad'); }
  };
  const marks = ok => { if (ok) held.add(arm); else if (ok === false) held.delete(arm); $('#held').replaceChildren(...Object.entries(Blast.ARMS).map(([k, [name]]) => make('li', { className: held.has(k) ? 'yes' : k === arm && ok === false ? 'no' : '', textContent: `${name}: ${held.has(k) ? 'held' : k === arm && ok === false ? 'got through' : 'not tried'}` }))); };
  const spent = () => [...set].reduce((n, k) => n + Blast.SHIELDS[k][1], 0), choice = (box, k, label, note, fn) => { const b = make('button', { type: 'button', className: 'pick0' }, label, make('small', { textContent: note })); b.dataset.k = k; b.addEventListener('click', () => fn(k)); box.append(b); return b; };
  const armB = Object.entries(Blast.ARMS).map(([k, [n, note]]) => choice($('#arms'), k, n, note, q => { if (!over) return; arm = q; blip(260); paint(); })), shieldB = Object.entries(Blast.SHIELDS).map(([k, [n, cost, note]]) => choice($('#shields'), k, `${n}, ${cost}`, note, q => { if (!over) return; if (set.has(q)) set.delete(q); else if (spent() + cost <= Blast.CREDITS) set.add(q); else { tell(say, `That costs ${cost}, and you have ${Blast.CREDITS - spent()} left. Take something off first.`, 'bad'); return; } held.clear(); marks(); clank(.25); paint(); }));
  const paint = () => { armB.forEach(b => b.setAttribute('aria-pressed', b.dataset.k === arm)); shieldB.forEach(b => b.setAttribute('aria-pressed', set.has(b.dataset.k))); $('#credits').textContent = `${Blast.CREDITS - spent()} of ${Blast.CREDITS} credits left`; if (over) { g = null; graph.redraw(); } s.redraw(); };
  const launch = () => { if (!over) return; plain = Array(Blast.TICKS + 1).fill(0); for (let i = 0; i < 40; i++) Blast.run(arm, new Set()).hits.forEach((v, k) => { if (k < plain.length) plain[k] += v / 40; }); g = Blast.start(arm, new Set(set), net, Math.random); g.state.forEach((v, i) => { if (v) { net.nodes[i].hit = 1; rings.push({ i, t: 0 }); } }); over = false; wait = .5; s.live = true; go.disabled = true; boom(.5); tell(say, `${Blast.ARMS[arm][0]} away. ${Blast.down(g)} ${Blast.down(g) === 1 ? 'machine is' : 'machines are'} already infected.`); s.redraw(); graph.redraw(); };
  go.addEventListener('click', launch); drag(cv, { down: p => { const q = net.nodes.map(n => { const o = home(n, s.w, s.h); return [Math.hypot(o.x + n.dx - p.x, o.y + n.dy - p.y), n]; }).sort((a, b) => a[0] - b[0])[0]; if (q[0] > 34) return false; grab = { q: q[1], ...p }; }, move: p => { Object.assign(grab, p); s.redraw(); }, up: () => { grab = null; s.redraw(); } }); marks(); paint(); globalThis.Sim = { get over() { return over; }, get g() { return g; }, set, held };
}

/* Bomb disposal. Six kinds of module; every round picks four. */
{
  const MOD = {
    wires(el, win, lose) {
      const port = [53, 443, 22, 445, 631], good = mixUp(['laptop-4', 'printer-1', 'camera-2', 'phone-9', 'door-lock', 'till-3']), col = mixUp([C.red, C.yellow, C.blue, C.bone, C.green]), bad = Math.random() * 5 | 0; el.append(make('p', { textContent: 'One of these machines is talking to somewhere outside the building. Cut that wire.' }));
      const list = col.map((w, i) => { const b = make('button', { type: 'button', className: 'wire0' }, make('i'), `${good[i]} to ${i === bad ? `${pickOf(['203.0.113', '198.51.100', '192.0.2'])}.${20 + Math.random() * 200 | 0}` : `10.0.0.${2 + Math.random() * 60 | 0}`}, port ${i === bad ? pickOf([443, 53, 4444]) : port[i]}`); b.style.setProperty('--w', w); b.addEventListener('click', () => { b.classList.add('cut'); b.disabled = true; Sound.hiss(.05, { f: 4000, v: .5 }); if (i === bad) win(); else lose('That machine was only talking to the office. Addresses starting 10. are inside.'); }); return b; }); el.append(...list); return () => list[bad].click();
    },
    trigger(el, win, lose) {
      const DIAL = { day: ['MON', 'WED', 'FRI', 'SUN'], user: ['guest', 'admin', 'backup'], hour: [3, 10, 14, 22] }, rule = {}, at = {}, code = [], word = (k, v) => k === 'hour' ? `${v}` : `"${v}"`;
      for (const k of ['day', 'user']) { const v = pickOf(DIAL[k]), not = Math.random() < .5; rule[k] = x => not ? x !== v : x === v; code.push(`if ${k} ${not ? '!=' : '=='} ${word(k, v)}: fire()`); } const h = pickOf([10, 14, 22]), less = Math.random() < .5; rule.hour = x => less ? x < h : x >= h; code.push(`if hour ${less ? '<' : '>='} ${h}: fire()`);
      for (const k in DIAL) at[k] = Math.max(0, DIAL[k].findIndex(rule[k])); el.append(make('p', { textContent: 'Set the machine so that nothing here fires, then run it.' }), make('pre', { textContent: mixUp(code).join('\n') })); const row = make('div', { className: 'row' }), dials = {};
      for (const k in DIAL) { const b = dials[k] = make('button', { type: 'button' }), show = () => { b.textContent = `${k}: ${DIAL[k][at[k]]}`; }; show(); b.addEventListener('click', () => { at[k] = (at[k] + 1) % DIAL[k].length; blip(300); show(); }); row.append(b); } const run = make('button', { type: 'button', className: 'on', textContent: 'Run' }); row.append(run); el.append(row);
      run.addEventListener('click', () => { const hot = Object.keys(DIAL).find(k => rule[k](DIAL[k][at[k]])); if (hot) lose(`The ${hot} line fired. Read it again with your setting in place.`); else win(); }); return () => { for (const k in DIAL) while (rule[k](DIAL[k][at[k]])) dials[k].click(); run.click(); };
    },
    kill(el, win, lose) {
      const all = mixUp(['glasshouse', 'nightjar', 'paperclip', 'lanterns', 'tugboat', 'marzipan']), w = all[0], back = [...w].reverse().join(''), i = 2 + Math.random() * (w.length - 4) | 0, typo = w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2); el.append(make('p', { textContent: 'It looks up one address before it runs. If the address exists, it stops for good. Register the right one.' }), make('pre', { textContent: `host = "${back}"[::-1] + ".test"\nif exists(host): stop()` }));
      const opts = mixUp([...new Set([w, typo === w ? `${w}s` : typo, back, all[1]])]), row = make('div', { className: 'row' }), bs = opts.map(o => { const b = make('button', { type: 'button', textContent: `${o}.test` }); b.addEventListener('click', () => { if (o === w) win(); else { b.disabled = true; lose('Wrong address. [::-1] reads the text backwards.'); } }); return b; }); row.append(...bs); el.append(row); return () => bs[opts.indexOf(w)].click();
    },
    cipher(el, win, lose) {
      const w = pickOf(['SAFE', 'STOP', 'HALT', 'CALM', 'IDLE', 'COLD', 'QUIET']), key = 3 + Math.random() * 20 | 0; let at = 0; const drum = make('p', { className: 'drum' }), move = (t, n) => [...t].map(c => String.fromCharCode((c.charCodeAt(0) - 65 + n + 52) % 26 + 65)).join(''), secret = move(w, key), show = () => { drum.textContent = move(secret, -at); };
      const step = (n, t, l) => { const b = make('button', { type: 'button', textContent: t, ariaLabel: l }); b.addEventListener('click', () => { at = (at + n + 26) % 26; blip(240 + at * 14); show(); }); return b; }, enter = make('button', { type: 'button', className: 'on', textContent: 'Enter' }), up = step(1, '+', 'Turn forwards'); enter.addEventListener('click', () => { if (at === key) win(); else lose('That isn\'t a word. Keep turning.'); }); show(); el.append(make('p', { textContent: 'Every letter has been shifted by the same amount. Turn the drum until it reads as a word.' }), drum, make('div', { className: 'row' }, step(-1, '−', 'Turn back'), up, enter)); return () => { while (at !== key) up.click(); enter.click(); };
    },
    bits(el, win, lose) {
      const goal = 17 + Math.random() * 230 | 0; let now = 0; const sum = make('b', { textContent: '0x00' }), row = make('div', { className: 'row' }), bs = [128, 64, 32, 16, 8, 4, 2, 1].map(v => { const b = make('button', { type: 'button', textContent: v }); b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { now ^= v; const on = !!(now & v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); sum.textContent = `0x${now.toString(16).toUpperCase().padStart(2, '0')}`; blip(on ? 500 : 300); }); return b; }), enter = make('button', { type: 'button', className: 'on', textContent: 'Enter' }); enter.addEventListener('click', () => { if (now === goal) win(); else lose(`You entered ${sum.textContent}. The first digit comes from the big four switches, the second from the small four.`); });
      row.append(...bs); el.append(make('p', {}, 'Throw the switches until they add up to ', make('b', { textContent: `0x${goal.toString(16).toUpperCase().padStart(2, '0')}` }), '. You have ', sum, '.'), row, make('div', { className: 'row' }, enter)); return () => { bs.forEach((b, i) => { if (!!(goal & 128 >> i) !== !!(now & 128 >> i)) b.click(); }); enter.click(); };
    },
    race(el, win, lose) {
      const A = 1000 + Math.random() * 300, B = 1500 + Math.random() * 400, t0 = performance.now(), lit = p => (performance.now() - t0) % p < p * .5, a = make('i'), b = make('i'), hit = make('button', { type: 'button', className: 'on', textContent: 'Now' }); el.append(make('p', { textContent: 'Two programs share one lock. It only opens while both lights are on. Hit the button in that moment.' }), make('div', { className: 'beat' }, a, b), make('div', { className: 'row' }, hit));
      const id = setInterval(() => { if (!el.isConnected || el.classList.contains('ok')) { clearInterval(id); return; } a.classList.toggle('on', lit(A)); b.classList.toggle('on', lit(B)); }, 30); hit.addEventListener('click', () => { if (lit(A) && lit(B)) win(); else lose('One light was off. That gap is what a race condition is.'); }); return () => new Promise(r => { const q = setInterval(() => { if (lit(A) && lit(B)) { clearInterval(q); hit.click(); r(); } }, 10); });
    }
  };
  const TITLE = { wires: 'Wires', trigger: 'Trigger', kill: 'Kill switch', cipher: 'Code drum', bits: 'Switches', race: 'Race' }, TIME = [150, 110, 80], box = $('#modules'), bomb = $('#bomb'), clock = $('#timer'), lamps = $$('#lamps i'), arm = $('#arm'), say = $('#bombSay'); let level = 0, end = 0, tick = 0, strikes = 0, solved = 0, live = false, solve = [], whole = 0;
  const face = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
  const stop = won => { live = false; clearInterval(tick); $$('button', box).forEach(b => { b.disabled = true; }); if (won) { Sound.good(); Clear.done('bomb'); const left = face(end - performance.now()); level = Math.min(2, level + 1); arm.textContent = 'Arm a harder one'; tell(say, `Defused with ${left} on the clock${strikes ? ` and ${strikes} ${strikes === 1 ? 'mistake' : 'mistakes'}` : ', and no mistakes'}. Real logic bombs are found the same way: somebody reads the code.`, 'good'); } else { boom(1); bomb.classList.remove('boom'); void bomb.offsetWidth; bomb.classList.add('boom'); arm.textContent = 'Try another'; tell(say, `${strikes > 2 ? 'Three mistakes.' : 'Out of time.'} It went off, and all it held was confetti. Real ones delete the backups first.`, 'bad'); } };
  const lose = text => { if (!live) return; strikes++; lamps[strikes - 1]?.classList.add('on'); Sound.bad(); if (strikes > 2) stop(false); else tell(say, `${text} ${3 - strikes} ${strikes === 2 ? 'mistake' : 'mistakes'} left.`, 'bad'); };
  const start = (kinds = mixUp(Object.keys(MOD)).slice(0, 4)) => { box.replaceChildren(); strikes = solved = 0; live = true; bomb.classList.remove('boom'); lamps.forEach(l => l.classList.remove('on')); clearInterval(tick); end = performance.now() + TIME[level] * 1000; arm.textContent = 'Start again'; tell(say, 'Armed. Take the modules in any order.'); clank();
    solve = kinds.map(k => { const el = make('div', { className: 'mod' }, make('h4', { textContent: TITLE[k] })); box.append(el); return MOD[k](el, () => { if (!live || el.classList.contains('ok')) return; el.classList.add('ok'); $$('button', el).forEach(b => { b.disabled = true; }); clank(.5); if (++solved === 4) stop(true); else tell(say, `${TITLE[k]} clear. ${4 - solved} to go.`, 'good'); }, lose); }); whole = 0; clock.textContent = face(TIME[level] * 1000);
    tick = setInterval(() => { const ms = end - performance.now(), s = Math.ceil(ms / 1000); if (s !== whole) { whole = s; clock.textContent = face(ms); Sound.tone(s < 11 ? 1400 : 950, .05, { type: 'square', v: .08 }); } if (ms <= 0) stop(false); }, 100); };
  arm.addEventListener('click', () => start()); globalThis.Bomb = { start, MOD, get solve() { return solve; }, get live() { return live; }, get strikes() { return strikes; }, set end(v) { end = v; }, set level(v) { level = v; } };
}

/* Point defence. */
const Dome = {
  KINDS: [{ name: 'Flood', col: '#7dffd0', by: 'Rate limit', names: ['Traffic flood', 'SYN flood', 'Bot swarm'] }, { name: 'Injection', col: '#ff6a33', by: 'Input filter', names: ['SQL injection', 'Script in a comment', 'Poisoned upload'] }, { name: 'Password guessing', col: '#8fb4ff', by: 'Lockout', names: ['Password spray', 'Leaked passwords', 'Brute force'] }],
  WAVES: [[10, 13, 1.9], [14, 11, 1.45], [18, 9, 1.1]],
  wave(n, rand = Math.random) { const [count, trip, gap] = Dome.WAVES[n], list = Array.from({ length: count }, (_, i) => { const pal = i % 5 === 3, k = pal ? 3 : rand() * 3 | 0; return { k, a: rand() * 6.283, at: 1 + i * gap, d: 1, trip, name: pal ? 'Customer' : Dome.KINDS[k].names[rand() * 3 | 0], state: 'wait' }; }); return list; }
};
{
  const cv = $('#radar'), say = $('#domeSay'), go = $('#domeGo'), NOTE = ['A flood is just too much of everything. Slow it down with a rate limit.', 'An injection hides code in ordinary input. Filter the input.', 'Password guessing needs endless tries. Lock it out after a few.']; let wave = 0, load = 0, list = [], shots = [], puffs = [], lives = 5, clock = 0, on = false, aim = null, keys = false, s;
  const btn = Dome.KINDS.map((k, i) => { const b = make('button', { type: 'button', className: 'pick0' }, make('i'), `${i + 1} ${k.by}`, make('small', { textContent: ['Stops floods', 'Stops injections', 'Stops password guessing'][i] })); b.style.setProperty('--c', k.col); b.addEventListener('click', () => pick(i)); $('#ammo').append(b); return b; }), pick = i => { load = i; blip(300 + i * 120); btn.forEach((b, n) => b.setAttribute('aria-pressed', n === i)); s?.redraw(); };
  const R = () => Math.min(s.w * .5, s.h * .5) - 14, spot = b => ({ x: s.w / 2 + Math.cos(b.a) * b.d * R() * (s.w > s.h ? 1.2 : 1), y: s.h / 2 + Math.sin(b.a) * b.d * R() }), alive = () => list.filter(b => b.state === 'fly');
  const fire = b => { if (!on || !b || b.state !== 'fly' || shots.some(q => q.b === b && q.k === load)) return; shots.push({ b, k: load, x: s.w / 2, y: s.h / 2 }); Sound.hiss(.2, { f: 900, to: 2600, v: .3 }); };
  const hurt = (text) => { lives--; Sound.bad(); if (lives <= 0) { on = false; s.live = false; go.textContent = 'Try the wave again'; tell(say, `${text} The server is down.`, 'bad'); } else tell(say, `${text} ${lives} ${lives === 1 ? 'life' : 'lives'} left.`, 'bad'); };
  const start = () => { list = Dome.wave(wave); shots = []; puffs = []; lives = 5; clock = 0; on = true; s.live = true; aim = null; $('#waves').textContent = wave + 1; go.textContent = 'Start again'; tell(say, `Wave ${wave + 1}. Green needs 1, orange needs 2, blue needs 3. Leave the white ones alone.`); cv.focus({ preventScroll: true }); s.redraw(); };
  s = stage(cv, (c, w, h, t, dt) => {
    c.fillStyle = '#070813'; c.fillRect(0, 0, w, h); const x = w / 2, y = h / 2, r = R(), sx = w > h ? 1.2 : 1; c.strokeStyle = '#1b2156'; c.lineWidth = 2; for (const k of [.25, .5, .75, 1]) { c.beginPath(); c.ellipse(x, y, r * k * sx, r * k, 0, 0, TAU); c.stroke(); } c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * sx, y + Math.sin(a) * r); } c.stroke();
    if (!calm) for (let i = 0; i < 26; i++) { const a = t * 1.3 - i * .02; c.strokeStyle = `rgba(125,255,208,${.3 * (1 - i / 26)})`; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * sx, y + Math.sin(a) * r); c.stroke(); }
    if (on) { clock += dt; for (const b of list) { if (b.state === 'wait' && clock > b.at) b.state = 'fly'; if (b.state !== 'fly') continue; b.d -= dt / b.trip; if (b.d < .1) { b.state = 'in'; if (b.k < 3) { puffs.push({ x, y, t: 0, col: C.red }); hurt(`${b.name} got in. ${NOTE[b.k]}`); } else { puffs.push({ x, y, t: 0, col: C.bone }); blip(880); } } } if (on && list.every(b => b.state === 'in' || b.state === 'gone')) { on = false; s.live = false; Sound.good(); const last = wave === 2; tell(say, last ? 'All three waves held. Three kinds of attack, three different answers. That\'s why no single box protects a server.' : `Wave ${wave + 1} held with ${lives} ${lives === 1 ? 'life' : 'lives'} left. The next one is faster.`, 'good'); if (last) Clear.done('dome'); wave = last ? 0 : wave + 1; go.textContent = last ? 'Play again' : `Start wave ${wave + 1}`; } }
    if (!alive().includes(aim)) aim = null; const near = keys ? aim || alive().sort((p, q) => p.d - q.d)[0] : null; if (keys) aim = near || null;
    c.textAlign = 'center'; c.font = `700 ${w < 520 ? 12 : 14}px ${TEXT}`; for (const b of alive()) { const p = spot(b), z = w < 520 ? 11 : 14; c.fillStyle = b.k < 3 ? Dome.KINDS[b.k].col : C.bone; c.strokeStyle = c.fillStyle; c.lineWidth = 4; c.beginPath(); if (b.k === 0) { c.moveTo(p.x, p.y - z); c.lineTo(p.x + z, p.y + z * .8); c.lineTo(p.x - z, p.y + z * .8); } else if (b.k === 1) { c.moveTo(p.x, p.y - z * 1.15); c.lineTo(p.x + z * 1.15, p.y); c.lineTo(p.x, p.y + z * 1.15); c.lineTo(p.x - z * 1.15, p.y); } else if (b.k === 2) c.rect(p.x - z * .85, p.y - z * .85, z * 1.7, z * 1.7); else c.arc(p.x, p.y, z * .75, 0, TAU); c.closePath(); if (b.k < 3) c.fill(); else c.stroke(); c.fillText(b.name, clamp(p.x, 64, w - 64), p.y + z + 18 > h - 4 ? p.y - z - 8 : p.y + z + 18); if (b === near) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, z * 2, 0, TAU); c.stroke(); } }
    for (const q of [...shots]) { const p = spot(q.b), dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy), step = r * 2.3 * dt; c.strokeStyle = Dome.KINDS[q.k].col; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - dx / d * 20, q.y - dy / d * 20); c.stroke(); if (q.b.state !== 'fly') shots.splice(shots.indexOf(q), 1); else if (d <= step + 8) { shots.splice(shots.indexOf(q), 1); if (q.b.k === 3) { q.b.state = 'gone'; puffs.push({ x: p.x, y: p.y, t: 0, col: C.bone }); hurt('You blocked a customer.'); } else if (q.b.k === q.k) { q.b.state = 'gone'; puffs.push({ x: p.x, y: p.y, t: 0, col: Dome.KINDS[q.k].col }); boom(.25); } else { clank(.3); tell(say, `Bounced off. ${NOTE[q.b.k]}`, 'bad'); } } else { q.x += dx / d * step; q.y += dy / d * step; } }
    puffs = puffs.filter(p => (p.t += dt * 1.7) < 1); for (const p of puffs) { c.fillStyle = p.col; for (let i = 0; i < 10; i++) { const a = i * .628, q = p.t * 56; c.beginPath(); c.arc(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q, 7 * (1 - p.t), 0, TAU); c.fill(); } }
    c.fillStyle = C.green; c.strokeStyle = C.bone; c.lineWidth = 3; c.fillRect(x - 17, y - 21, 34, 42); c.strokeRect(x - 17, y - 21, 34, 42); c.fillStyle = '#070813'; for (let i = 0; i < 3; i++) c.fillRect(x - 11, y - 14 + i * 12, 22, 5); for (let i = 0; i < 5; i++) { c.fillStyle = i < lives ? C.red : '#1b2156'; c.fillRect(18 + i * 24, 18, 18, 18); }
  });
  cv.addEventListener('pointerdown', e => { keys = false; const p = where(e, cv), b = alive().map(q => { const o = spot(q); return [Math.hypot(o.x - p.x, o.y - p.y), q]; }).sort((a, q) => a[0] - q[0])[0]; if (b && b[0] < 46) fire(b[1]); });
  cv.addEventListener('keydown', e => { if ('123'.includes(e.key) && e.key) { pick(e.key - 1); return; } const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const l = alive().sort((p, q) => p.d - q.d); aim = l[(l.indexOf(aim) + d + l.length) % l.length] || null; keys = true; } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); keys = true; fire(aim || alive().sort((p, q) => p.d - q.d)[0]); } });
  go.addEventListener('click', start); pick(0); globalThis.DomeUI = { spot, pick, alive, get on() { return on; }, get wave() { return wave; }, set wave(v) { wave = v; }, get load() { return load; }, get shots() { return shots; } };
}
/* The worm. An 11 by 11 network of hexagons; it always takes the shortest way out. */
const Net = {
  N: 11,
  around: i => { const N = Net.N, r = i / N | 0, q = i % N, o = r % 2; return [[r, q - 1], [r, q + 1], [r - 1, q - 1 + o], [r - 1, q + o], [r + 1, q - 1 + o], [r + 1, q + o]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N).map(([a, b]) => a * N + b); },
  edge: i => { const N = Net.N, r = i / N | 0, q = i % N; return !r || !q || r === N - 1 || q === N - 1; },
  /* steps from every computer to the nearest edge, around the unplugged ones */
  dist: cut => { const d = Array(Net.N ** 2).fill(Infinity), todo = []; d.forEach((_, i) => { if (Net.edge(i) && !cut.has(i)) { d[i] = 0; todo.push(i); } }); for (let i; (i = todo.shift()) !== undefined;) for (const n of Net.around(i)) if (!cut.has(n) && d[n] === Infinity) { d[n] = d[i] + 1; todo.push(n); } return d; },
  crawl(at, cut, rand = Math.random) { const d = Net.dist(cut); if (d[at] === Infinity) return null; const open = Net.around(at).filter(n => !cut.has(n)), low = Math.min(...open.map(n => d[n])), best = open.filter(n => d[n] === low); return best[rand() * best.length | 0]; },
  start(rand = Math.random) { const at = 60, cut = new Set(); while (cut.size < 23) { const i = rand() * 121 | 0; if (i !== at) cut.add(i); } return Net.dist(cut)[at] === Infinity ? Net.start(rand) : { at, cut }; }
};
{
  const cv = $('#hex'), say = $('#hexSay'), turns = $('#turns'); let g, trail, count, over, cur = 60, keys = false, hover = -1, s;
  const start = () => { g = Net.start(); trail = [g.at]; count = 0; over = ''; cur = g.at; turns.textContent = 0; tell(say, 'It starts in the middle. Click any computer to unplug it. Don\'t chase: build a wall a few steps ahead.'); s?.redraw(); };
  const size = () => Math.min(s.w / (Net.N + .7) / Math.sqrt(3), s.h / (Net.N * 1.5 + .7)), spot = i => { const r = size(), W = r * Math.sqrt(3), y = i / Net.N | 0, x = i % Net.N; return { x: (s.w - (Net.N + .5) * W) / 2 + W * (x + .5 + (y % 2) / 2), y: (s.h - (Net.N * 1.5 + .5) * r) / 2 + r + y * r * 1.5 }; };
  const pull = i => {
    if (over || g.cut.has(i)) return; if (i === g.at) { tell(say, 'The worm is on that one. Cut off the computers around it instead.'); return; }
    g.cut.add(i); turns.textContent = ++count;
    const next = Net.crawl(g.at, g.cut);
    if (next === null) { over = 'won'; tell(say, `Contained after unplugging ${count}. The worm still runs, but it has nowhere to go. That's network segmentation.`, 'good'); Clear.done('worm'); }
    else { g.at = next; trail.push(next); blip(180); if (Net.edge(next)) { over = 'lost'; tell(say, 'It reached the edge and it\'s out on the internet. Start the wall further away next time.', 'bad'); } else { const d = Net.dist(g.cut)[next]; tell(say, d === 1 ? 'One step from the edge. Block it now.' : `${d} steps from the edge.`, d === 1 ? 'bad' : ''); } }
    s.redraw();
  };
  const find = p => { let b = -1, m = size(); for (let i = 0; i < 121; i++) { const q = spot(i), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < m) { m = d; b = i; } } return b; };
  s = stage(cv, (c, w, h, t) => {
    c.clearRect(0, 0, w, h); const r = size() * .92;
    for (let i = 0; i < 121; i++) {
      const q = spot(i), off = g.cut.has(i), sick = trail.includes(i); c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(q.x + Math.sin(k / 6 * TAU) * r, q.y + Math.cos(k / 6 * TAU) * r); c.closePath();
      c.fillStyle = off ? '#0d0f1c' : sick ? '#ffc3a8' : Net.edge(i) ? '#cfd9ff' : '#fff'; c.fill(); if (!off && !over && i === hover) { c.strokeStyle = '#0d0f1c'; c.lineWidth = 3; c.stroke(); }
      if (off) { c.strokeStyle = '#7dffd0'; c.lineWidth = Math.max(2, r * .13); c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x - r * .3, q.y - r * .3); c.lineTo(q.x + r * .3, q.y + r * .3); c.moveTo(q.x + r * .3, q.y - r * .3); c.lineTo(q.x - r * .3, q.y + r * .3); c.stroke(); }
      else { c.fillStyle = sick ? '#b83200' : '#7a84a3'; c.fillRect(q.x - r * .34, q.y - r * .3, r * .68, r * .42); c.fillRect(q.x - r * .2, q.y + r * .2, r * .4, r * .09); }
    }
    /* the worm lies along the last few computers it visited */
    const tail = trail.slice(-4), pt = tail.map(spot), wob = calm ? 0 : Math.sin(t * 6) * r * .1; c.strokeStyle = '#ff5a1f'; c.lineWidth = r * .62; c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (pt.length === 1) { c.moveTo(pt[0].x - r * .4, pt[0].y + wob); c.lineTo(pt[0].x + r * .3, pt[0].y - wob); } else pt.forEach((q, i) => c.lineTo(q.x, q.y + (i % 2 ? wob : -wob))); c.stroke();
    const hd = pt.at(-1), hy = hd.y + ((pt.length - 1) % 2 ? wob : -wob); c.fillStyle = '#ff5a1f'; c.beginPath(); c.arc(hd.x, hy, r * .46, 0, TAU); c.fill(); for (const e of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(hd.x + e * r * .18, hy - r * .1, r * .16, 0, TAU); c.fill(); c.fillStyle = '#0d0f1c'; c.beginPath(); c.arc(hd.x + e * r * .18, hy - r * (over === 'won' ? .02 : .1), r * .08, 0, TAU); c.fill(); }
    if (keys && !over) { const q = spot(cur); c.strokeStyle = '#2b3dff'; c.lineWidth = 5; c.beginPath(); c.arc(q.x, q.y, r * .95, 0, TAU); c.stroke(); }
  });
  cv.addEventListener('pointermove', e => { const i = find(where(e, cv)); if (i !== hover) { hover = i; s.redraw(); } }); cv.addEventListener('pointerleave', () => { hover = -1; s.redraw(); });
  cv.addEventListener('click', e => { if (!e.detail) return; keys = false; const i = find(where(e, cv)); if (i >= 0) pull(i); });
  cv.addEventListener('keydown', e => { const N = Net.N, x = cur % N, y = cur / N | 0, to = { ArrowLeft: x > 0 && cur - 1, ArrowRight: x < N - 1 && cur + 1, ArrowUp: y > 0 && cur - N, ArrowDown: y < N - 1 && cur + N }[e.key]; if (to !== undefined) { e.preventDefault(); keys = true; if (to !== false) cur = to; s.redraw(); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) { keys = true; pull(cur); } } });
  $('#hexNew').addEventListener('click', start); start();
  globalThis.Worm = { get g() { return g; }, get over() { return over; }, spot, pull };
}

/* Signatures. The first two bytes, 4D 5A, open every Windows program, so they prove nothing. */
const Sig = {
  LEVELS: [[4, 8], [4, 3], [6, 2]],
  make(n, rand = Math.random) {
    const [clean, max] = Sig.LEVELS[n], byte = not => { let b; do b = rand() * 256 | 0; while (b === not); return b; }, base = [0x4d, 0x5a, ...Array.from({ length: 6 }, () => byte())], cols = [2, 3, 4, 5, 6, 7].sort(() => rand() - .5), vary = cols.slice(0, 2), core = cols.slice(2), key = core.slice(0, Math.min(2, max));
    const bad = Array.from({ length: 4 }, (_, i) => base.map((b, c) => i && vary.includes(c) ? byte(b) : b));
    /* innocent files copy most of the family's bytes but always break at least one key byte */
    const good = Array.from({ length: clean }, (_, i) => { const f = [...bad[i % 4]]; f[key[i % key.length]] = byte(base[key[i % key.length]]); for (const c of core.slice(key.length)) if (rand() < .3) f[c] = byte(base[c]); return f; });
    return { bad, good, max, sig: base.map((b, c) => ({ b, any: false, vary: vary.includes(c) })), key };
  },
  hits: (g, f) => g.sig.every((s, c) => s.any || s.b === f[c]),
  check(g) { const caught = g.bad.filter(f => Sig.hits(g, f)).length, wrong = g.good.filter(f => Sig.hits(g, f)).length, fixed = g.sig.filter(s => !s.any).length; return { caught, wrong, fixed, won: caught === 4 && !wrong && fixed <= g.max }; }
};
{
  const top = $('#sig'), box = $('#samples'), say = $('#signSay'), hex = b => b.toString(16).toUpperCase().padStart(2, '0'); let level = 0, g, over;
  const keys = Array.from({ length: 8 }, (_, c) => { const b = make('button', { type: 'button' }); b.addEventListener('click', () => { if (over) return; g.sig[c].any = !g.sig[c].any; blip(g.sig[c].any ? 500 : 300); draw(); }); return b; }); top.append(...keys);
  const draw = () => {
    keys.forEach((k, c) => { const s = g.sig[c]; k.textContent = s.any ? '??' : hex(s.b); k.className = s.any ? 'any' : ''; k.ariaLabel = `Byte ${c + 1}: ${s.any ? 'anything' : hex(s.b)}`; });
    box.replaceChildren(...[...g.bad.map((f, i) => [f, `Malware sample ${i + 1}`, 1]), ...g.good.map((f, i) => [f, ['holiday.exe', 'chess.exe', 'printer.exe', 'notes.exe', 'camera.exe', 'radio.exe'][i], 0])].map(([f, name, evil]) => { const hit = Sig.hits(g, f); return make('div', { className: hit ? evil ? 'ok' : 'bad' : '' }, make('p', { className: 'rowname' }, name, make('b', { textContent: hit ? evil ? 'Caught' : 'Wrongly blocked' : evil ? 'Missed' : 'Left alone' })), make('div', { className: 'bytes' }, ...f.map((b, c) => make('i', { textContent: hex(b), className: g.sig[c].any || g.sig[c].b === b ? 'hit' : 'miss' })))); }));
    const r = Sig.check(g); $('#signLevel').textContent = level + 1;
    if (r.won) { over = true; Clear.done('sign'); Sound.good(); tell(say, level < 2 ? 'Every sample caught, nothing innocent blocked. The next family is harder.' : 'That\'s a signature worth shipping. Next week they change those two bytes, and you start again.', 'good'); $('#signNew').textContent = level < 2 ? 'Next family' : 'Start over'; }
    else if (r.wrong && r.wrong === g.good.length) tell(say, 'Now it blocks everything. Those first two bytes, 4D 5A, open every Windows program.', 'bad');
    else tell(say, `${r.caught} of 4 samples caught, ${r.wrong} innocent ${r.wrong === 1 ? 'file' : 'files'} blocked.${g.max < 8 ? ` You're using ${r.fixed} exact bytes, and the limit is ${g.max}.` : ''}`);
  };
  const start = () => { over = false; g = Sig.make(level); $('#signNew').textContent = 'New family'; draw(); };
  $('#signNew').addEventListener('click', () => { if (over) level = (level + 1) % 3; start(); }); start(); globalThis.SignUI = { get g() { return g; }, get level() { return level; } };
}
/* The rig: pairs of tools that really are used together make contact. */
{
  const REACT = {
    'Nmap+Nessus': ['Targeted scan', 'Nmap finds what is alive. Nessus only has to test that.'], 'Nmap+Metasploit': ['Shared notes', 'db_nmap writes straight into Metasploit\'s database, and its modules pick targets from there.'], 'Nmap+Hydra': ['Open door, many keys', 'An open SSH port meets a word list. Only with permission.'], 'Nmap+Nikto': ['Web sweep', 'Nmap finds the web servers. Nikto tells you which ones were set up badly.'], 'Nmap+Wireshark': ['Watch yourself scan', 'Capture your own scan once. You\'ll never forget what a SYN packet is.'],
    'Burp Suite+ffuf': ['Replay', 'ffuf can send only its hits on through Burp, so you start with the interesting ones.'], 'Burp Suite+Hydra': ['Login recipe', 'Burp shows the login form\'s exact fields. Hydra needs them to test it.'], 'Burp Suite+Nikto': ['Paper trail', 'Run Nikto through Burp and keep every request it makes.'], 'Burp Suite+OWASP ZAP': ['Two proxies', 'They do the same job. Chain them once out of curiosity, then pick one.'], 'Burp Suite+Nessus': ['Inside and out', 'Nessus checks the server. Burp checks what the app does with you.'],
    'Wireshark+Hashcat': ['Captured handshake', 'A recorded WPA2 handshake becomes a hash, and Hashcat tests the Wi-Fi password offline.'], 'John the Ripper+Hashcat': ['Extract and crack', 'John\'s helper scripts pull hashes out of files. Hashcat cracks them on the GPU.'], 'Metasploit+Hashcat': ['Hash dump', 'Hashes from a tested machine show how many of its passwords were weak.'], 'Metasploit+John the Ripper': ['Built in', 'Metasploit can run John itself on the hashes it has collected.'], 'Nessus+Metasploit': ['Prove it', 'Import the Nessus report, then check which findings can really be used.'],
    'Hydra+John the Ripper': ['Longer word list', 'John\'s rules turn one word into hundreds. Hydra tries them.'], 'Nikto+ffuf': ['Forgotten corners', 'ffuf finds folders nobody linked to. Nikto looks for what was left in them.'], 'OWASP ZAP+ffuf': ['Off the map', 'ZAP follows links. ffuf guesses the pages that have none.']
  };
  const total = Object.keys(REACT).length, seen = new Set(Store.get('bagul.lab.react', []).filter(k => REACT[k])), items = $$('.kit li'), pick = [], cv = $('#react'), say = $('#reactSay'); let made = '', heat = 0, col = [C.steel, C.steel];
  const tally = () => { $('#found').textContent = `${seen.size} of ${total} pairings found`; }; tally();
  const s = stage(cv, (c, w, h, t, dt) => {
    c.clearRect(0, 0, w, h); heat = Math.max(0, heat - dt * .5); const small = w < 200, gap = small ? 26 : 88, bw = (w - gap - 8) / 2, y = h * .18, bh = h * .58;
    c.fillStyle = '#4a5379'; c.fillRect(0, h - 14, w, 14); c.fillRect(bw * .4, y + bh, 14, h); c.fillRect(w - bw * .4 - 14, y + bh, 14, h);
    for (const n of [0, 1]) { const x = n ? w - bw - 2 : 2, tip = n ? x : x + bw, dir = n ? -1 : 1; c.fillStyle = pick[n] ? col[n] : '#1d2340'; c.strokeStyle = C.bone; c.lineWidth = 3; c.fillRect(x, y, bw, bh); c.strokeRect(x, y, bw, bh); c.fillStyle = C.bone; c.fillRect(tip - (n ? 10 : 0), y + bh * .5 - 9, 10, 18); if (!pick[n]) continue; const name = $('strong', pick[n]).textContent; c.fillStyle = C.ink; let size = small ? 18 : 40; c.font = `900 ${size}px ${STENCIL}`; const wide = c.measureText(name).width; if (wide > bw - 14) size *= (bw - 14) / wide; c.font = `900 ${size}px ${STENCIL}`; c.textAlign = 'center'; c.fillText(name, x + bw / 2, y + bh / 2 + size * .33); }
    const a = bw + 14, b = w - bw - 14, m = y + bh / 2; if (made) for (let k = 0; k < 3; k++) { const rnd = calm ? rng(`arc${k}`) : Math.random; c.strokeStyle = ['#fff', C.yellow, '#b5ffe4'][k]; c.lineWidth = [2, 5, 3][k]; c.beginPath(); c.moveTo(a, m); for (let i = 1; i < 7; i++) c.lineTo(mix(a, b, i / 7), m + (rnd() - .5) * bh * (.35 + heat * .8)); c.lineTo(b, m); c.stroke(); } else if (pick.length === 2) { c.fillStyle = '#7a84a3'; for (let i = 0; i < 3; i++) c.fillRect(mix(a, b, (i + .5) / 3) - 3, m - 3, 6, 6); }
    if (made && !calm) for (let i = 0; i < 18; i++) { const q = (t * 1.6 + i * .137) % 1, an = i * 2.4; c.fillStyle = C.yellow; c.globalAlpha = (1 - q) * (.3 + heat); c.fillRect(w / 2 + Math.cos(an) * q * w * .3, m + Math.sin(an) * q * h * .5 + q * q * 30, 4, 4); } c.globalAlpha = 1;
  });
  const put = li => {
    if (made || pick.length === 2) { pick.length = 0; made = ''; items.forEach(q => q.classList.remove('in')); } const i = pick.indexOf(li); if (i >= 0) { pick.splice(i, 1); li.classList.remove('in'); } else { pick.push(li); li.classList.add('in'); } pick.forEach((q, n) => { col[n] = getComputedStyle(q).backgroundColor; });
    const names = pick.map(q => $('strong', q).textContent); $('#mixing').textContent = names.join(' + ') || 'Pick any two tools'; clank(.3);
    if (names.length === 2) { const key = [names.join('+'), names.reverse().join('+')].find(k => REACT[k]); if (key) { made = key; heat = 1; seen.add(key); Store.set('bagul.lab.react', [...seen]); tally(); tell(say, `${REACT[key][0]}. ${REACT[key][1]}`, 'good'); Sound.hiss(.7, { f: 3800, q: 2, v: .5 }); Sound.tone(110, .7, { type: 'sawtooth', v: .12 }); if (seen.size >= 5) Clear.done('react'); } else tell(say, 'No contact. They work fine, just not on each other.'); } else tell(say, names.length ? 'Now clamp in another.' : 'Some of them were made for each other.');
    s.redraw();
  };
  items.forEach(li => { const b = make('button', { type: 'button', ariaLabel: `Clamp ${$('strong', li).textContent} into the rig` }); b.addEventListener('click', () => put(li)); li.append(b); }); globalThis.Chamber = { put, items, REACT, seen };
}
/* The big result, cut into steel plates and hung up as a target. */
{
  const word = $('.score').textContent.trim().toUpperCase(), cv = $('#plates'), chars = [...word].filter(q => q !== ' '), split = word.indexOf(' '), plates = chars.map(ch => ({ ch, a: 0, v: 0, b: 0, bv: 0, holes: [] })); let shells = [];
  const place = (w, h) => { const n = chars.length, gap = Math.min(16, w * .016), wide = w * .045, pw = Math.min((w - gap * (n - 1) - wide) / n, h * .66), all = pw * n + gap * (n - 1) + wide; return chars.map((_, i) => ({ x: (w > 900 ? 0 : (w - all) / 2) + i * (pw + gap) + (i >= split ? wide : 0) + pw / 2, w: pw, h: h * .76, top: h * .13 })); };
  const s = stage(cv, (c, w, h, t, dt) => {
    c.clearRect(0, 0, w, h); c.fillStyle = C.ink; c.fillRect(0, 0, w, 10); let busy = false;
    place(w, h).forEach((p, i) => { const q = plates[i]; if (!calm) { q.v += (-q.a * 26 - q.v * .8) * dt; q.a += q.v * dt; q.bv += (-q.b * 40 - q.bv * 1.1) * dt; q.b += q.bv * dt; if (Math.abs(q.v) + Math.abs(q.bv) + Math.abs(q.b) > .01) busy = true; }
      c.save(); c.translate(p.x, 8); c.rotate(q.a); c.strokeStyle = '#cdd6ee'; c.lineWidth = 5; c.setLineDash([3, 6]); c.beginPath(); for (const e of [-1, 1]) { c.moveTo(e * p.w * .34, 0); c.lineTo(e * p.w * .34, p.top); } c.stroke(); c.setLineDash([]); c.translate(0, p.top); c.scale(1, Math.cos(q.b)); c.transform(1, 0, q.b * .06, 1, 0, 0);
      c.fillStyle = i < split ? C.steel : C.yellow; c.beginPath(); c.moveTo(-p.w / 2 + 14, 0); c.lineTo(p.w / 2 - 14, 0); c.lineTo(p.w / 2, 14); c.lineTo(p.w / 2, p.h); c.lineTo(-p.w / 2, p.h); c.lineTo(-p.w / 2, 14); c.closePath(); c.fill(); c.strokeStyle = C.ink; c.lineWidth = 4; c.stroke(); c.fillStyle = C.ink; for (const e of [-1, 1]) { c.beginPath(); c.arc(e * p.w * .34, 14, 5, 0, TAU); c.fill(); }
      let size = p.h * 1.02; c.font = `900 ${size}px ${STENCIL}`; const m = c.measureText(q.ch).width; if (m > p.w * .84) size *= p.w * .84 / m; c.font = `900 ${size}px ${STENCIL}`; c.textAlign = 'center'; c.fillStyle = i < split ? C.ink : C.red; c.fillText(q.ch, 0, p.h * .54 + size * .36);
      for (const o of q.holes) { const x = o.x * p.w, y = o.y * p.h, r = Math.max(6, p.w * .038); c.fillStyle = '#eef2fb'; c.beginPath(); c.arc(x, y, r * 1.7, 0, TAU); c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 6; k++) { const a = o.r + k * 1.05; c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r * 2.3, y + Math.sin(a) * r * 2.3); } c.stroke(); c.fillStyle = C.olive; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); } c.restore(); });
    shells = shells.filter(q => (q.t += dt * 2.4) < 1); for (const q of shells) { c.fillStyle = C.yellow; for (let i = 0; i < 9; i++) { const a = i * .7; c.fillRect(q.x + Math.cos(a) * q.t * 80, q.y + Math.sin(a) * q.t * 60 + q.t * q.t * 60, 5 * (1 - q.t), 5 * (1 - q.t)); } } s.live = false; void busy;
  });
  cv.addEventListener('pointerdown', e => { const p = where(e, cv), all = place(s.w, s.h), i = all.findIndex(q => Math.abs(p.x - q.x) < q.w / 2 && p.y > q.top && p.y < q.top + q.h); Sound.hiss(.12, { f: 1200, type: 'lowpass', v: .8 }); if (i < 0) return; const q = plates[i], o = all[i], side = (p.x - o.x) / o.w; q.holes.push({ x: side, y: clamp((p.y - o.top - 8) / o.h, .03, .97), r: Math.random() * 6 }); if (q.holes.length > 24) q.holes.shift(); q.v += (side > 0 ? -1 : 1) * (.5 + Math.random() * .5); q.bv += 5; shells.push({ x: p.x, y: p.y, t: 0 }); for (const f of [780, 1170, 1955]) Sound.tone(f * (1 + i * .06), 1.1, { v: .1, at: .02 }); s.redraw(); });
  document.fonts?.ready.then(s.redraw); globalThis.Plates = { plates, place, s };
  /* credentials hang on chains and swing when you brush past */
  if (!calm) { const tags = $$('.dogs li').map(el => ({ el, a: 0, v: 0 })); let raf = 0, last = 0; const swing = t => { const dt = Math.min(.04, (t - last) / 1000); last = t; let busy = false; for (const q of tags) { q.v += (-q.a * 34 - q.v * 1.3) * dt; q.a += q.v * dt; if (Math.abs(q.a) + Math.abs(q.v) > .002) { busy = true; q.el.style.setProperty('--a', `${(q.a * 57.3).toFixed(2)}deg`); } else if (q.a) { q.a = q.v = 0; q.el.style.setProperty('--a', '0deg'); } } raf = busy ? requestAnimationFrame(swing) : 0; };
    tags.forEach(q => q.el.addEventListener('pointermove', e => { q.v = clamp(q.v - e.movementX * .045, -3.2, 3.2); if (!raf) { last = performance.now(); raf = requestAnimationFrame(swing); } })); globalThis.Tags = tags; }
}
/* The press. A recipe is any set that holds exactly its own parts. */
{
  const MIX = [
    [['MongoDB', 'Express', 'React', 'Node.js'], 'A whole web app, front to back. People call this one MERN.'], [['Java', 'JavaScript'], 'Nothing happened. All they share is four letters.'], [['Tailwind', 'Bootstrap'], 'Two parts for the same job. Pick one.'], [['HTML5', 'Tailwind'], 'A page that looks finished.'], [['HTML5', 'Bootstrap'], 'A page that looks familiar.'], [['HTML5', 'JavaScript'], 'A page that does things. This one is only that.'],
    [['C', 'C++'], 'It burst down one side. Always check your bounds.'], [['Bash', 'Linux'], 'One line that replaces an afternoon.'], [['Python', 'Computer networking'], 'A port scanner. There\'s one on the rack.'], [['Python', 'Linux'], 'Something that works while you sleep.'], [['SQL', 'Power BI'], 'A chart somebody will decide something from.'], [['SQL', 'DBMS'], 'Exact answers to exact questions.'], [['SQL', 'JavaScript'], 'Join them with a plus sign and it explodes. Use parameters.'], [['Windows', 'Linux'], 'Two operating systems on one disk, and a missing bootloader.'], [['C', 'Linux'], 'A kernel module. Stand well back.'], [['Node.js', 'Express'], 'A server. It wants a database.']
  ];
  const items = $$('.drawers li'), cv = $('#hopper'), say = $('#mixSay'), name = li => li.textContent.trim(), inside = []; let ram = 0, dir = 0, plaque = '', grab = null, s;
  const fits = () => MIX.find(([need]) => need.length === inside.length && need.every(n => inside.some(b => b.name === n || b.name.startsWith(`${n} `))));
  const land = () => { const hit = fits(); if (hit) { plaque = inside.map(b => b.name).join(' + '); inside.length = 0; items.forEach(li => li.classList.remove('used')); tell(say, hit[1], 'good'); boom(.5); if (hit === MIX[0]) Clear.done('mix'); } else { clank(1); inside.forEach(b => { b.vy = -260 - Math.random() * 200; b.vx = (Math.random() - .5) * 400; }); tell(say, inside.length > 1 ? 'They bounced. That mixture doesn\'t make anything, or it\'s missing a part.' : 'One part on its own just gets flatter.'); } };
  s = stage(cv, (c, w, h, t, dt) => {
    const R = Math.min(46, w * .12), top = 58, floor = h - 26; if (dir) { ram = clamp(ram + dir * dt * (dir > 0 ? 3.4 : 1.3)); if (ram >= 1 && dir > 0) { dir = -1; land(); } if (ram <= 0 && dir < 0) { dir = 0; s.live = false; } } const face = mix(top, floor - 20, ram);
    for (let k = 0; k < 3; k++) { for (const b of inside) { if (b === grab?.b) { b.vx = (grab.x - b.x) * 14; b.vy = (grab.y - b.y) * 14; } else b.vy += 1500 * dt / 3; b.x += b.vx * dt / 3; b.y += b.vy * dt / 3; b.vx *= .996; b.r += b.vx * dt / 3 / R; if (b.y > floor - R) { b.y = floor - R; b.vy *= -.35; b.vx *= .985; } if (b.x < R + 14) { b.x = R + 14; b.vx *= -.5; } if (b.x > w - R - 14) { b.x = w - R - 14; b.vx *= -.5; } if (ram > .02 && b.y < face + R && b.y > top) b.y = Math.min(floor - R * .5, face + R); }
      for (let i = 0; i < inside.length; i++) for (let j = i + 1; j < inside.length; j++) { const a = inside[i], b = inside[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = R * 2 - d; if (over <= 0) continue; const nx = dx / d, ny = dy / d; a.x -= nx * over / 2; a.y -= ny * over / 2; b.x += nx * over / 2; b.y += ny * over / 2; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { a.vx += v * nx * .7; a.vy += v * ny * .7; b.vx -= v * nx * .7; b.vy -= v * ny * .7; } } }
    c.fillStyle = C.ink; c.fillRect(0, 0, w, h); c.fillStyle = '#1d2340'; c.fillRect(14, top, w - 28, floor - top); c.fillStyle = '#4a5379'; c.fillRect(0, floor, w, h); c.fillRect(0, top, 14, h); c.fillRect(w - 14, top, 14, h);
    c.textAlign = 'center'; if (plaque && !inside.length) { c.fillStyle = C.yellow; c.fillRect(34, floor - 92, w - 68, 78); c.strokeStyle = C.bone; c.lineWidth = 4; c.strokeRect(34, floor - 92, w - 68, 78); c.fillStyle = C.ink; let size = 34; c.font = `900 ${size}px ${STENCIL}`; const m = c.measureText(plaque).width; if (m > w - 96) size *= (w - 96) / m; c.font = `900 ${size}px ${STENCIL}`; c.fillText(plaque, w / 2, floor - 53 + size * .33); }
    for (const b of inside) { const flat = ram > .9 ? .6 : 1; c.save(); c.translate(b.x, b.y); c.scale(1 / flat, flat); c.rotate(b.r); c.fillStyle = b.col; c.strokeStyle = C.bone; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, q = k % 4 < 2 ? R : R * .9; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = C.ink; c.beginPath(); c.arc(0, 0, R * .74, 0, TAU); c.fill(); c.rotate(-b.r); c.fillStyle = C.bone; const words = b.name.replace(/ \(.*/, '').split(' '), wide = Math.max(...words.map(q => q.length)), f = Math.min(R * .42, R * 2.1 / wide); c.font = `700 ${f}px ${TEXT}`; words.forEach((q, i) => c.fillText(q, 0, (i - (words.length - 1) / 2) * f * 1.05 + f * .35)); c.restore(); }
    c.fillStyle = '#7a84a3'; c.fillRect(w / 2 - 26, 0, 52, face - 30); c.fillStyle = C.red; c.fillRect(20, face - 40, w - 40, 40); c.fillStyle = C.ink; for (let x = 30; x < w - 60; x += 46) { c.beginPath(); c.moveTo(x, face); c.lineTo(x + 18, face); c.lineTo(x + 36, face - 14); c.lineTo(x + 18, face - 14); c.fill(); }
  });
  const pour = li => { if (dir) return; const at = inside.findIndex(b => b.li === li); if (at >= 0) { inside.splice(at, 1); li.classList.remove('used'); } else { if (inside.length === 5) { tell(say, 'The hopper is full. Press it or empty it.', 'bad'); return; } plaque = ''; inside.push({ li, name: name(li), col: getComputedStyle(li).getPropertyValue('--l'), x: s.w ? s.w * (.3 + Math.random() * .4) : 150, y: 110, vx: (Math.random() - .5) * 200, vy: 0, r: Math.random() * 6 }); li.classList.add('used'); clank(.35); } if (calm) for (const [i, b] of inside.entries()) { b.x = 60 + i * 76; b.y = 260; } tell(say, inside.length ? `${inside.map(b => b.name).join(', ')}. Ready to press.` : 'The hopper is empty.'); s.redraw(); };
  const stamp = () => { if (dir) return; if (!inside.length) { tell(say, 'Drop something in first.'); return; } if (calm) { land(); s.redraw(); return; } dir = 1; s.live = true; Sound.hiss(.4, { f: 240, to: 900, v: .4 }); s.redraw(); };
  items.forEach(li => { const b = make('button', { type: 'button', ariaLabel: `Drop ${name(li)} in the hopper` }); b.addEventListener('click', () => pour(li)); li.append(b); }); $('#stamp').addEventListener('click', stamp); $('#tip').addEventListener('click', () => { inside.length = 0; plaque = ''; items.forEach(li => li.classList.remove('used')); tell(say, 'Swept out. The floor will need a clean.'); s.redraw(); });
  drag(cv, { down: p => { const b = inside.find(q => Math.hypot(q.x - p.x, q.y - p.y) < 50); if (!b) return false; grab = { b, ...p }; }, move: p => { Object.assign(grab, p); }, up: () => { grab = null; } }); globalThis.Mixer = { pour, land, stamp, items, MIX, name, inside, get dir() { return dir; } };
}
/* The secure line. What you type is really encrypted, but only to show what it looks like. */
{
  const form = $('#request'), text = $('#notes'), out = $('#cipher'); let key = null, turn = 0; const lock = async () => { const me = ++turn; if (!text.value) { out.textContent = 'nothing yet'; return; } if (!globalThis.crypto?.subtle) { out.textContent = 'This browser can\'t scramble on a local page.'; return; } key ||= await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']); const iv = crypto.getRandomValues(new Uint8Array(12)), data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text.value)); if (me === turn) out.textContent = [...iv, ...new Uint8Array(data)].map(b => b.toString(16).padStart(2, '0')).join(' '); };
  text.addEventListener('input', () => { lock(); if ($('#sendSay').dataset.mood === 'bad') tell($('#sendSay'), 'Go on.'); blip(500 + Math.random() * 400); });
  form.addEventListener('submit', e => { e.preventDefault(); if (!text.value.trim()) { tell($('#sendSay'), 'Dead air. Write something first.', 'bad'); text.focus(); return; } Sound.tone(700, .5, { to: 2400, type: 'square', v: .1 }); tell($('#sendSay'), 'Opening your mail app with the readable message in it.'); setTimeout(() => post('Message from the weapons lab', text.value), 500); });
}
