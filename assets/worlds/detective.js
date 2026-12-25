/* The window, the red string, and the break-in. */
'use strict';
$$('.js').forEach(e => { e.hidden = false; });
const Book = Quest('detective', 'Case book', [
  ['window', 'You caught the watcher in the window', 'Someone across the street is watching. Part the blinds and click them'],
  ['board', 'You pulled the board about', 'Drag a photo off its spot'],
  ['phone', 'You answered the phone', 'Something in the office rings'],
  ['safe', 'You tried the safe', 'Try the safe'],
  ['case', 'You named the thief', 'Solve the break-in from the log'],
  ['memo', 'You rebuilt the shredded note', 'Put the torn note back together'],
  ['letter', 'You took a letter apart', 'Find all six lies in a letter'],
  ['stake', 'You found the machine that calls home', 'Win the stakeout'],
  ['word', 'You typed the hidden words', 'Read all ten photos under the UV lamp, then type what they say']
], 'Case closed. Every thread leads back to the logs');
Sound.bed = () => Sound.hiss(0, { f: 1400, q: .3, v: .05, sway: .13 });
{
  const cv = $('#blinds'), rnd = rng('street');
  const blocks = Array.from({ length: 16 }, (_, i) => ({ x: i / 15 * 1.1 - .05, w: .06 + rnd() * .06, h: .3 + rnd() * .42, g: 60 + rnd() * 60 | 0, lit: Array.from({ length: 60 }, () => rnd() > .62) }));
  const rain = Array.from({ length: 160 }, () => [rnd(), rnd(), .6 + rnd()]);
  let to = null, px = .74, py = .36, gap = 0, flash = 0, spy = null;
  const sill = (b, i, w, h) => ({ x: b.x * w + 8 + (i % 4) * b.w * w * .22, y: h * (1 - b.h - .2) + 14 + (i / 4 | 0) * 24 });
  cv.parentElement.addEventListener('click', e => { if (e.target.closest('a,button')) return; const p = where(e, cv); if (spy && Math.hypot(p.x - spy.x, p.y - spy.y) < 46) { Book.done('window'); spy = null; Sound.tone(1200, .5, { to: 300, v: .1 }); return; } flash = 1; Sound.hiss(1.8, { f: 300, to: 60, type: 'lowpass', v: .7, at: .25 }); });
  cv.parentElement.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { const p = where(e, cv); to = [p.x / cv.clientWidth, p.y / cv.clientHeight]; } });
  cv.parentElement.addEventListener('pointerleave', () => { to = null; });
  stage(cv, (c, w, h, t, dt) => {
    const small = w < 760, home = [small ? .62 : .76, (small ? .085 : .38) + Math.sin(t * .4) * .015], [gx, gy] = to || home, q = calm ? 1 : Math.min(1, dt * 5);
    px = mix(px, gx, q); py = mix(py, gy, q); gap = mix(gap, 1, calm ? 1 : dt * 1.5);
    /* the street outside */
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6b6d73'); g.addColorStop(1, '#c4c5c8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ececea'; c.beginPath(); c.arc(w * .62, h * .2, 38, 0, TAU); c.fill();
    for (const b of blocks) { const x = b.x * w, bw = b.w * w, top = h * (1 - b.h - .2); c.fillStyle = `rgb(${b.g * .5},${b.g * .5},${b.g * .53})`; c.fillRect(x, top, bw, h); c.fillStyle = '#e4e4e1'; b.lit.forEach((on, i) => { if (on) c.fillRect(x + 8 + (i % 4) * bw * .22, top + 14 + (i / 4 | 0) * 24, bw * .1, 11); }); }
    /* the neon sign. The only thing out there in colour */
    const sx = w * (small ? .62 : .79), z = small ? .4 : clamp(h / 900, .7, 1.1) * .56, sy = h * (small ? .085 : .38) - 200 * z, on = calm || !(Math.sin(t * 2.1) > .97 || (t % 7 > 6.7 && t * 14 % 2 > 1));
    c.save(); c.translate(sx, sy); c.scale(z, z); c.fillStyle = '#0b0b0d'; c.fillRect(-50, 0, 100, 400); if (on) { c.shadowColor = '#e0162e'; c.shadowBlur = 40; } c.fillStyle = c.strokeStyle = on ? '#ff2a43' : '#4a0a13'; c.lineWidth = 5; c.strokeRect(-41, 9, 82, 382); c.font = '88px "League Gothic",Impact,sans-serif'; c.textAlign = 'center'; [...'OPEN'].forEach((l, i) => c.fillText(l, 0, 92 + i * 92)); c.restore();
    /* someone is watching from across the street. They move every few seconds */
    if (!Book.got.has('window')) { const n = t / 6 | 0, k = rng(`spy${n}`), wins = []; for (const b of blocks) for (let i = 0; i < 28; i++) { const q = sill(b, i, w, h); if (q.x > w * (small ? .25 : .56) && q.x < w * .96 && q.y > h * (small ? .04 : .2) && q.y < h * (small ? .16 : .75)) wins.push(q); } spy = wins.length ? wins[k() * wins.length | 0] : null; if (spy) { c.fillStyle = '#fff'; c.fillRect(spy.x - 13, spy.y - 16, 26, 34); c.fillStyle = '#0b0b0d'; c.beginPath(); c.arc(spy.x, spy.y, 6, 0, TAU); c.fill(); c.fillRect(spy.x - 10, spy.y - 5, 20, 3); c.fillRect(spy.x - 6, spy.y - 11, 12, 7); c.beginPath(); c.arc(spy.x, spy.y + 18, 11, Math.PI, 0); c.fill(); c.fillStyle = '#e0162e'; c.fillRect(spy.x - 1.5 + Math.sin(t * 3), spy.y - 1, 3, 2); } }
    c.strokeStyle = '#ffffff8c'; c.lineWidth = 1.5; c.beginPath(); for (const [x, y, v] of rain) { const yy = (y + t * v * 1.6) % 1.05 * h; c.moveTo(x * w, yy); c.lineTo(x * w - 3, yy + 24 * v); } c.stroke();
    /* blinds, pulled apart where you look */
    const P = small ? 22 : 30, A = (small ? 44 : 104) * gap, N = Math.ceil(w / 24) + 1, spread = small ? 90 : 210, X = px * w, Y = py * h, step = 24;
    const bend = (x, y) => { const d = y - Y; return Math.sign(d || 1) * A * Math.exp(-(((x - X) / spread) ** 2)) * Math.exp(-Math.abs(d) / 90); };
    const car = (t * .11 % 1.6 - .3) * w;
    for (let y = -P * 3; y < h + P * 3; y += P) {
      const mid = y + P / 2, near = Math.exp(-Math.abs(mid - Y) / 130);
      c.beginPath(); for (let i = 0; i <= N; i++) c.lineTo(i * step, y + bend(i * step, mid)); for (let i = N; i >= 0; i--) { const x = i * step, f = near * Math.exp(-(((x - X) / spread) ** 2)); c.lineTo(x, y + P + 2 + bend(x, mid) - P * f * .6); }
      g = c.createLinearGradient(car - 340, 0, car + 340, 0); g.addColorStop(0, '#17181a'); g.addColorStop(.5, '#2c2d31'); g.addColorStop(1, '#17181a'); c.fillStyle = g; c.fill();
      c.strokeStyle = '#0b0b0d'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= N; i++) c.lineTo(i * step, y + bend(i * step, mid)); c.stroke();
    }
    c.strokeStyle = '#0b0b0d'; c.lineWidth = 4; for (const f of [.12, .5, .9]) { c.beginPath(); c.moveTo(w * f, 0); c.lineTo(w * f, h); c.stroke(); }
    if (flash > .02) { flash *= .9; c.fillStyle = `rgba(255,255,255,${flash * .55 * (Math.sin(t * 60) > -.3 ? 1 : .3)})`; c.fillRect(0, 0, w, h); }
    if (document.body.classList.contains('colour')) { c.globalCompositeOperation = 'soft-light'; g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0a6a8c'); g.addColorStop(1, '#ff8a3c'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
    g = c.createLinearGradient(0, h * .3, 0, h); g.addColorStop(0, '#0b0b0d00'); g.addColorStop(1, '#0b0b0df0'); c.fillStyle = g; c.fillRect(0, h * .3, w, h);
  });
}

/* The board. Photos can be pulled about, and the string comes with them. */
{
  const board = $('.board'), wall = $('#work'), svg = $('#string'), path = $('path', svg), pins = $$('.pin', board), cards = $$('article', board), sway = pins.map(() => [0, 0]); let long = 0, raf = 0, pulled = 0;
  const pull = () => { const r = board.getBoundingClientRect(), seen = clamp((innerHeight * .8 - r.top) / r.height); path.style.strokeDashoffset = calm ? 0 : long * (1 - seen); };
  const tie = () => {
    const r = board.getBoundingClientRect(), at = pins.map(p => { const q = p.getBoundingClientRect(); return [q.left - r.left + 11, q.top - r.top + 11]; });
    path.setAttribute('d', at.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = at[i - 1]; return `Q${(a + x) / 2 + sway[i][0] * .4} ${(b + y) / 2 + Math.min(60, Math.abs(x - a) * .12) + sway[i][0]} ${x} ${y}`; }).join(''));
    long = path.getTotalLength(); path.style.strokeDasharray = long; pull();
  };
  const twang = () => { raf = 0; let busy = false; for (const s of sway) { s[1] += -s[0] * .16; s[1] *= .9; s[0] += s[1]; if (Math.abs(s[0]) + Math.abs(s[1]) > .3) busy = true; else s[0] = s[1] = 0; } tie(); if (busy) raf = requestAnimationFrame(twang); };
  cards.forEach((card, i) => { const pic = $('figure', card), at = { x: 0, y: 0 };
    drag(pic, { down: (p, e) => { if (e.pointerType === 'touch') return false; e.preventDefault(); card.classList.add('held'); },
      move: (p, d, e) => { at.x += e.movementX; at.y += e.movementY; card.style.setProperty('--x', `${at.x}px`); card.style.setProperty('--y', `${at.y}px`); for (const k of [i, i + 1]) if (sway[k]) sway[k][1] += (e.movementX + e.movementY) * .12; if (!calm) raf ||= requestAnimationFrame(twang); else tie(); if ((pulled += Math.hypot(e.movementX, e.movementY)) > 160) Book.done('board'); },
      up: () => { card.classList.remove('held'); Sound.hiss(.07, { f: 2400, v: .3 }); } }); });
  new ResizeObserver(tie).observe(board); addEventListener('scroll', pull, { passive: true }); document.fonts?.ready.then(tie); arrive($$('.typed>div'));
  /* the UV lamp follows the pointer, or the middle of the screen on a phone */
  const lamp = $('.lamp'), uv = $('#uv'); let mouse = null;
  const shine = () => { if (!wall.classList.contains('uv')) return; const r = lamp.getBoundingClientRect(), p = mouse || { x: innerWidth / 2, y: innerHeight / 2 }; lamp.style.setProperty('--mx', `${p.x - r.left}px`); lamp.style.setProperty('--my', `${p.y - r.top}px`); };
  uv.addEventListener('click', () => { const on = wall.classList.toggle('uv'); uv.setAttribute('aria-pressed', on); uv.textContent = on ? 'Switch the UV lamp off' : 'Switch on the UV lamp'; Sound.tone(on ? 90 : 60, .4, { type: 'sawtooth', v: .08 }); shine(); });
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse = { x: e.clientX, y: e.clientY }; shine(); } }, { passive: true }); addEventListener('scroll', shine, { passive: true });
}

/* The office. */
{
  const say = $('#roomSay'), box = $('.stagebox'), on = (id, fn) => press($(`#o-${id}`), fn), lines = {}; let turn = 0, music = 0, ring = 0;
  const next = (k, list) => { lines[k] = ((lines[k] ?? -1) + 1) % list.length; tell(say, list[lines[k]]); };
  on('lamp', () => { const off = box.classList.toggle('dark-room'); Sound.hiss(.05, { f: 3000, v: .5 }); tell(say, off ? 'Dark. The safe is still glowing.' : 'Better.'); });
  on('fan', () => { const f = box.classList.toggle('fast'); tell(say, f ? 'It was only ever decorative.' : 'Back to moving the dust around.'); if (f) Sound.hiss(1.4, { f: 200, to: 700, v: .25 }); });
  on('man', () => { const g = $('#o-man'); g.classList.add('nod'); setTimeout(() => g.classList.remove('nod'), 700); next('man', ['"I read other people\'s logs for a living."', '"Everyone says nobody would ever type that into the box. Somebody always does."', '"The password was on a sticky note. It\'s always on a sticky note."', '"Permission first, in writing. That\'s the difference between me and the other fellow."']); });
  on('phone', () => { const g = $('#o-phone'); g.classList.remove('ringing'); const up = g.classList.toggle('talking'); clearTimeout(ring); if (!up) { tell(say, 'You hang up.'); return; } Book.done('phone'); Sound.tone(420, .5, { v: .1 }); next('phone', ['"Hello, this is IT. We need your password to fix your password." You hang up on them.', '"Your parcel is waiting. Pay a small fee." There is no parcel.', 'Breathing. Then a modem noise. Then a second modem, answering.']); });
  if (!calm) new IntersectionObserver(e => { clearTimeout(ring); if (e.at(-1).isIntersecting) ring = setTimeout(() => { if ($('#o-phone').classList.contains('talking')) return; $('#o-phone').classList.add('ringing'); tell(say, 'The phone is ringing.'); for (let i = 0; i < 24; i++) Sound.tone(i % 2 ? 660 : 880, .07, { at: i * .06, v: .12, type: 'square' }); }, 7000); }, { threshold: .5 }).observe(box);
  /* a slow blues, made up as it goes */
  const blues = () => { const roots = [110, 110, 146.8, 110, 164.8, 146.8, 110, 110], r = roots[turn % 8], scale = [2, 2.4, 2.667, 2.828, 3, 3.6, 4]; for (let b = 0; b < 4; b++) { Sound.tone(r * [1, 1.189, 1.335, 1.498][b] / 1, .5, { at: b * .5, v: .22, type: 'triangle' }); Sound.hiss(.12, { at: b * .5 + .25, f: 6000, v: .05 }); } for (let n = 0; n < 5; n++) if (Math.random() > .35) Sound.tone(r * scale[Math.random() * 7 | 0], .7, { at: n * .4 + (n % 2) * .12, v: .1 }); turn++; };
  on('record', () => { const g = $('#o-record'); if (music) { clearInterval(music); music = 0; g.classList.remove('playing'); tell(say, 'Quiet again. Just the rain.'); return; } if (!Sound.on) $('.snd').click(); g.classList.add('playing'); blues(); music = setInterval(blues, 2000); tell(say, 'A slow blues in A. The band is a few lines of code.'); });
  on('safe', () => { const g = $('#o-safe'), d = $('.dial', g); turn += 1; d.style.transform = `rotate(${(turn % 2 ? 1 : -1) * (120 + turn * 47 % 200)}deg)`; g.classList.remove('thud'); void g.getBoundingClientRect(); g.classList.add('thud'); for (let i = 0; i < 6; i++) Sound.hiss(.03, { f: 3400, v: .4, at: i * .12 }); Sound.tone(60, .7, { at: .8, v: .5 }); Book.done('safe'); next('safe', ['The dial turns. The handle doesn\'t. Something inside shifts its weight.', 'You put an ear to the door. It\'s humming.', 'The tag on the handle says: "Early 2027. Not a day before."', 'It\'s bigger than the last one. That\'s all anybody will tell you.', 'You try 1-2-3-4. The safe is disappointed in you.']); });
}

/* The break-in. Four log lines each settle one fact, and only one suspect fits all four. */
const Mystery = {
  FACTS: [
    { yes: 'Runs Linux', no: 'Runs Windows', log: ['web    GET /admin  "X11; Linux x86_64"', 'web    GET /admin  "Windows NT 10.0; Win64"'], say: ['The browser gave away its system: Linux.', 'The browser gave away its system: Windows.'] },
    { yes: 'Logs in with a key', no: 'Logs in with a password', log: ['sshd   Accepted publickey for deploy', 'sshd   Accepted password for deploy'], say: ['They logged in with a key, not a password.', 'They typed a password. No key was used.'] },
    { yes: 'Sits in the office', no: 'Connects by VPN', log: ['fw     allow 10.0.4.17 from office switch 3', 'fw     allow 10.8.0.6 from vpn tunnel'], say: ['The connection came from a desk inside the office.', 'The connection came in through the VPN.'] },
    { yes: 'Works nights', no: 'Works days', log: ['db     pg_dump customers, 48,211 rows', 'db     pg_dump customers, 48,211 rows'], say: ['That is the theft itself, at two in the morning. Someone who works nights.', 'That is the theft itself, at two in the afternoon. Someone who works days.'] }
  ],
  NOISE: ['cron   weekly report sent', 'web    GET /favicon.ico  404', 'ntp    clock moved 0.2 seconds', 'disk   71% full', 'web    GET /health  200', 'mail   queue empty', 'cert   renews in 41 days'],
  NAMES: ['The Intern', 'The Contractor', 'The Night Admin', 'The New Developer', 'The Sales Manager', 'The Office Printer', 'The Consultant', 'The Backup Account'],
  open(rand = Math.random) {
    const mixUp = a => a.map(x => [rand(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    const thief = rand() * 16 | 0, facts = n => [0, 1, 2, 3].map(b => n >> b & 1);
    /* everyone else is wrong on at least one fact, and each fact clears somebody */
    const others = [0, 1, 2, 3].map(b => thief ^ 1 << b); let extra; do extra = rand() * 16 | 0; while (extra === thief || others.includes(extra));
    const people = mixUp([thief, ...others, extra]), names = mixUp(Mystery.NAMES), truth = facts(thief), hour = truth[3] ? '02' : '14';
    const lines = [...truth.map((v, b) => ({ b, text: Mystery.FACTS[b].log[v ? 0 : 1], say: Mystery.FACTS[b].say[v ? 0 : 1] })), ...mixUp(Mystery.NOISE).slice(0, 5).map(text => ({ b: -1, text, say: 'Routine. It would be there on any night.' }))];
    const last = lines[3], rest = mixUp(lines.filter(l => l !== last)); rest.splice(6, 0, last);
    return { suspects: people.map((n, i) => ({ name: names[i], facts: facts(n), guilty: n === thief })), truth, lines: rest.map((l, i) => ({ ...l, text: `${hour}:${String(4 + i * 2 + (i > 4 ? 1 : 0)).padStart(2, '0')}  ${l.text}` })) };
  }
};
{
  const say = $('#caseSay'), log = $('#logLines'), row = $('#suspects'); let c, tries, found;
  const start = () => {
    c = Mystery.open(); tries = 2; found = new Set();
    log.replaceChildren(...c.lines.map(l => { const b = make('button', { type: 'button', textContent: l.text }); b.addEventListener('click', () => { b.className = l.b < 0 ? 'dull' : 'key'; if (l.b >= 0) found.add(l.b); tell(say, `${l.say}${l.b >= 0 ? found.size < 4 ? ` ${4 - found.size} more ${found.size === 3 ? 'line matters' : 'lines matter'}.` : ' That\'s everything the log knows. Who fits all four?' : ''}`); }); return make('li', {}, b); }));
    row.replaceChildren(...c.suspects.map(s => { const b = make('button', { type: 'button' }, make('b', { textContent: s.name }), ...s.facts.map((f, i) => make('span', { textContent: Mystery.FACTS[i][f ? 'yes' : 'no'] }))); b.addEventListener('click', () => accuse(s, b)); return b; }));
    tell(say, 'Click a log line to think about it. When you know who did it, click the suspect. You get two tries.');
  };
  const accuse = (s, b) => {
    b.disabled = true;
    if (s.guilty) { b.className = 'yes'; $$('button', row).forEach(x => { x.disabled = true; }); Book.done('case'); tell(say, `${s.name} did it. The system, the login, the connection and the hour all point one way. Real incident reports are written like this: one log line at a time.`, 'good'); return; }
    b.className = 'no'; tries--; const i = s.facts.findIndex((f, n) => f !== c.truth[n]), slip = c.lines.find(l => l.b === i).text.slice(0, 5);
    if (tries) tell(say, `Not ${s.name}. Read the ${slip} line again: it doesn't fit someone who "${Mystery.FACTS[i][s.facts[i] ? 'yes' : 'no'].toLowerCase()}". One try left.`, 'bad');
    else { const g = c.suspects.findIndex(x => x.guilty), el = row.children[g]; el.className = 'yes'; $$('button', row).forEach(x => { x.disabled = true; }); tell(say, `Wrong again, and ${c.suspects[g].name} walks out of the door. The ${slip} line cleared ${s.name}.`, 'bad'); }
  };
  $('#newCase').addEventListener('click', start); start();
  globalThis.Case = { get now() { return c; } };
}

/* The torn note: one drawing cut into strips. */
{
  const box = $('#shred'), say = $('#memoSay'), N = 11, W = 1100, H = 480; let order, pick = -1, whole;
  const art = make('canvas', { width: W, height: H }); const paint = () => { const c = art.getContext('2d'); c.fillStyle = '#fbfbf9'; c.fillRect(0, 0, W, H); c.fillStyle = '#0b0b0d'; c.font = '64px Yesteryear,cursive'; c.fillText('Burn after reading', 60, 92); c.fillStyle = '#e0162e'; c.fillRect(60, 116, 980, 6); c.fillStyle = '#0b0b0d'; c.font = '700 33px "Courier Prime",monospace'; ['Nobody shreds properly. The strips go in one', 'bag, in order, and anyone with an evening', 'and some tape can read them. Deleting a file', 'is the same: the name goes, the rest stays', 'until something is written over the top.'].forEach((l, i) => c.fillText(l, 60, 178 + i * 47)); c.strokeStyle = '#e0162e'; c.lineWidth = 5; c.beginPath(); c.ellipse(905, 428, 120, 32, -.06, 0, TAU); c.stroke(); c.fillStyle = '#e0162e'; c.font = '400 40px "League Gothic",sans-serif'; c.fillText('WIPE IT', 856, 442); };
  const show = () => { box.replaceChildren(...order.map((s, at) => { const b = make('button', { type: 'button', ariaLabel: `Strip in place ${at + 1}` }); b.style.backgroundImage = `url(${url})`; b.style.backgroundSize = `${N * 100}% 100%`; b.style.backgroundPosition = `${s / (N - 1) * 100}% 0`; b.setAttribute('aria-pressed', at === pick); b.dataset.s = s; b.addEventListener('click', () => tap(at)); return b; })); box.classList.toggle('whole', whole); };
  const check = () => { whole = order.every((s, i) => s === i); if (whole) { pick = -1; Book.done('memo'); tell(say, 'All eleven in place. Shredded isn\'t gone, and neither is deleted.', 'good'); } else { const n = order.filter((s, i) => i && s === order[i - 1] + 1).length; tell(say, `${n} of ${N - 1} edges match.`); } };
  const swap = (a, b) => { [order[a], order[b]] = [order[b], order[a]]; Sound.hiss(.12, { f: 2600, v: .3 }); check(); };
  const tap = at => { if (whole || dragged) return; if (pick < 0) { pick = at; show(); box.children[at].focus(); return; } const from = pick; pick = -1; if (from !== at) swap(from, at); show(); box.children[at].focus(); };
  const start = () => { do order = Array.from({ length: N }, (_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(p => p[1]); while (order.filter((s, i) => s === i).length > 1); pick = -1; whole = false; show(); tell(say, 'Eleven strips. Start with an edge.'); };
  let url = '', dragged = false; const ready = () => { paint(); url = art.toDataURL(); order ? show() : start(); }; ready(); document.fonts?.ready.then(ready);
  /* dragging a strip moves it along the row */
  box.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || whole) return; let at = [...box.children].indexOf(b); dragged = false; const go = q => { const to = [...box.children].findIndex(k => { const r = k.getBoundingClientRect(); return q.clientX >= r.left && q.clientX < r.right; }); if (to >= 0 && to !== at) { dragged = true; const [s] = order.splice(at, 1); order.splice(to, 0, s); at = to; pick = -1; show(); box.children[at].style.transform = 'translateY(-16px)'; } }; const end = () => { removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (dragged) { Sound.hiss(.12, { f: 2600, v: .3 }); check(); show(); setTimeout(() => { dragged = false; }); } }; addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end); });
  $('#memoNew').addEventListener('click', start); globalThis.Memo = { get order() { return order; }, tap };
}

/* The stakeout. People are random. Malware that calls home keeps time. */
const Beacon = {
  LEVELS: [[1.5, 0], [2.1, .03], [2.6, .08]],
  /* seconds until this window lights up again */
  wait: (bot, level, rand = Math.random) => { const [every, loose] = Beacon.LEVELS[level]; return bot ? every * (1 + (rand() - .5) * 2 * loose) : .5 + -Math.log(1 - rand() * .97) * every * .8; }
};
{
  const cv = $('#block'), say = $('#stakeSay'); let level, wins, cur = 0, keys = false, misses, over, s; const cols = () => s.w < 640 ? 5 : 10;
  const deal = () => { const bot = Math.random() * 40 | 0; wins = Array.from({ length: 40 }, (_, i) => ({ bot: i === bot, next: Math.random() * 2, on: 0, log: [], out: false, who: Math.random() * 4 | 0 })); for (const w of wins) for (let t = -10 + Math.random() * 2; t < 0; t += Beacon.wait(w.bot, level)) w.log.push(s.now + t); for (const w of wins) w.next = Math.max(.05, (w.log.at(-1) ?? s.now) + Beacon.wait(w.bot, level) - s.now); };
  const start = () => { level = 0; misses = 0; over = false; deal(); tell(say, 'Watch for even spacing. Click the window that keeps time.'); s.redraw(); };
  const name = i => { const w = wins[i]; if (over || !w || w.out) return; s.live = true; if (w.bot) { Sound.good(); if (++level === 3) { over = true; level = 2; Book.done('stake'); tell(say, 'That\'s the third. Infected machines check in with their owner on a timer, and defenders find them exactly like this.', 'good'); } else { deal(); tell(say, `Got it: every ${Beacon.LEVELS[level - 1][0]} seconds. The next one ${level === 1 ? 'is a little sloppy on purpose' : 'is worse at keeping time, so nobody notices'}.`, 'good'); } } else { w.out = true; misses++; Sound.bad(); if (misses >= 4) { over = true; tell(say, 'Four doors kicked in, four confused neighbours. The one in red was the machine.', 'bad'); } else tell(say, `No, those gaps are all different lengths. That's a person. ${4 - misses} ${misses === 3 ? 'try' : 'tries'} left.`, 'bad'); } s.redraw(); };
  const cell = i => { const n = cols(), rows = 40 / n, W = s.w / n, H = (s.h - 24) / rows; return { x: i % n * W, y: 12 + (i / n | 0) * H, W, H }; };
  s = stage(cv, (c, w, h, t, dt) => {
    c.fillStyle = '#131417'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f2024'; c.lineWidth = 2; for (let y = 0; y < h; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    wins.forEach((q, i) => {
      const { x, y, W, H } = cell(i), bw = W * .72, bh = H * .58, bx = x + (W - bw) / 2, by = y + H * .1; if (!over) { q.next -= dt; if (q.next <= 0) { q.log.push(t); q.on = .34; q.next = Beacon.wait(q.bot, level); if (q.log.length > 30) q.log.shift(); } } q.on = Math.max(0, q.on - dt); const lit = q.on > 0;
      c.fillStyle = '#0b0b0d'; c.fillRect(bx - 5, by - 5, bw + 10, bh + 10); c.fillStyle = over && q.bot ? '#e0162e' : lit ? '#f6f6f4' : '#2b2c30'; c.fillRect(bx, by, bw, bh);
      if (lit || (over && q.bot)) { c.fillStyle = '#0b0b0d'; const px = bx + bw * .5, py = by + bh; if (q.who === 0) { c.fillRect(px - bw * .2, py - bh * .5, bw * .4, bh * .34); c.fillRect(px - 3, py - bh * .18, 6, bh * .18); } else { c.beginPath(); c.arc(px + (q.who - 2) * 7, py - bh * .46, bh * .15, 0, TAU); c.fill(); c.beginPath(); c.arc(px + (q.who - 2) * 7, py, bh * .3, Math.PI, 0); c.fill(); } }
      c.fillStyle = '#0b0b0d'; c.fillRect(bx + bw / 2 - 2, by, 4, bh); c.fillStyle = '#5b5d63'; c.fillRect(bx - 8, by + bh + 5, bw + 16, 4);
      c.fillStyle = q.out ? '#5b5d63' : '#d9dadc'; for (const m of q.log) { const k = (t - m) / 10; if (k < 1 && k >= 0) c.fillRect(bx + bw * (1 - k) - 1, by + bh + 13, 2.5, 9); }
      if (q.out) { c.strokeStyle = '#e0162e'; c.lineWidth = 4; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + bw, by + bh); c.moveTo(bx + bw, by); c.lineTo(bx, by + bh); c.stroke(); } if (keys && i === cur) { c.strokeStyle = '#e0162e'; c.lineWidth = 4; c.strokeRect(x + 3, y + 3, W - 6, H - 6); }
    });
  });
  const init = () => { if (s.w) start(); else requestAnimationFrame(init); }; wins = []; level = 0; init();
  const pickAt = e => { const p = where(e, cv), n = cols(); return clamp(Math.floor((p.y - 12) / ((s.h - 24) / (40 / n))), 0, 40 / n - 1) * n + clamp(Math.floor(p.x / (s.w / n)), 0, n - 1); };
  cv.addEventListener('click', e => { if (e.detail) { keys = false; name(pickAt(e)); } });
  cv.addEventListener('keydown', e => { const n = cols(), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key]; s.live = true; if (d) { e.preventDefault(); keys = true; if (cur + d >= 0 && cur + d < 40) cur += d; s.redraw(); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) { keys = true; name(cur); } } });
  $('#stakeNew').addEventListener('click', start); globalThis.Stake = { get wins() { return wins; }, get over() { return over; }, name };
}

/* The typewriter. Typing the hidden words turns the film to colour. */
{
  const sheet = $('#sheet'), say = $('#typeSay'), keys = Object.fromEntries($$('#keys b').map(b => [b.dataset.k, b])); let was = '';
  const hit = k => { const b = keys[k]; if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110); } sheet.style.translate = `${-(sheet.value.split('\n').pop().length % 40) * .5}px`; Sound.hiss(.035, { f: 2000 + Math.random() * 900, v: .7 }); Sound.tone(180, .04, { v: .2, type: 'square' }); };
  const look = () => { const v = sheet.value.toUpperCase(); if (v.length > was.length) hit(v.at(-1)); if (v.endsWith('\n') && v.length > was.length) Sound.tone(2100, .7, { v: .12 }); was = v; if (v.replace(/[^A-Z]/g, '').includes('FOLLOWLOGS') && !document.body.classList.contains('colour')) { document.body.classList.add('colour'); Book.done('word'); tell(say, 'Follow logs. The film turns to colour. Look around again.', 'good'); } };
  sheet.addEventListener('input', look);
  $('#keys').addEventListener('pointerdown', e => { const b = e.target.closest('b'); if (!b) return; e.preventDefault(); sheet.value += b.dataset.k; look(); });
  $('#typer').addEventListener('submit', e => { e.preventDefault(); if (!sheet.value.trim()) { tell(say, 'The sheet is blank. Type something first.', 'bad'); sheet.focus(); return; } Sound.hiss(.5, { f: 900, to: 3000, v: .4 }); tell(say, 'Opening your mail app with the message in it.'); post('A note from the detective\'s office', sheet.value); });
  if (Book.got.has('word')) document.body.classList.add('colour');
}

/* The letter. Six things in each one are lies. The glass shows what small print and links really say. */
{
  /* [text, is it a lie, what it means, what the glass shows] */
  const LETTERS = [
    { from: [['"Harbour Savings"', 0, 'Anybody can type any name they like there. Look at the address beside it.'], ['<security@harbour-savings.help-desk.example>', 1, 'The part just before the last dot is what counts. This was sent by help-desk, not by the bank.', 'really from: help-desk.example']], reply: [['refunds.hs@freemail.example', 1, 'It says it\'s from the bank, but your answer would go to a free mailbox.', 'replies go to a free mailbox']], subject: [['Your account closes in 2 hours', 1, 'Hurry is the oldest trick there is. People in a hurry don\'t check.']],
      body: [[['Dear Customer,', 1, 'Your bank knows your name. This went to ten thousand people.']], [['We noticed a sign-in from a new device.', 0, 'Real banks do send this. On its own it proves nothing.']], [['Please reply with your password and PIN', 1, 'No bank asks for these. Not by letter, not by phone, not ever.'], ['or sign in here:', 0, 'Those words are harmless. Look at what comes after them.']], [['https://harboursavings.example/login', 1, 'The link says one thing and goes somewhere else.', 'goes to: login-check.example/x9']], [['Our branches are open from 9 to 5.', 0, 'True, dull, and copied from the real website to look honest.']]] },
    { from: [['"Maya, Accounts"', 0, 'Maya does work in accounts. That\'s why they chose the name.'], ['<maya@northwlnd-parts.example>', 1, 'Look closely. That isn\'t an i in the middle. It\'s an L, and it isn\'t your supplier.', 'n-o-r-t-h-w-L-n-d']], reply: [], subject: [['Invoice 4471', 0, 'An ordinary subject. Good forgeries are mostly ordinary.']],
      body: [[['Hello, hope your week is going well.', 0, 'Manners aren\'t evidence.']], [['Our bank details have changed. Please use the new account.', 1, 'This one line steals more money than any virus. Ring them, on a number you already had.']], [['I\'m in meetings all day so I can\'t take calls.', 1, 'Of course they can\'t. One call would end it.']], [['If it isn\'t paid by five, delivery stops.', 1, 'A deadline, so there\'s no time to ask anyone.']], [['Best to keep this between us for now.', 1, 'A secret is how they keep you away from the person who would spot it.']], [['Invoice_4471.pdf', 1, 'The real name was too long to show. It ends in .exe, so it\'s a program.', 'Invoice_4471.pdf.exe']]] },
    { from: [['"IT Helpdesk"', 0, 'Only a label. The address is what matters.'], ['<helpdesk.support@freemail.example>', 1, 'Your own IT team doesn\'t write from a free mailbox.', 'a free mailbox']], reply: [], subject: [['Your mailbox is 98% full', 0, 'Mailboxes do fill up. Suspicious at most.']],
      body: [[['Hello Sam,', 0, 'They know the name. Names are easy to find.']], [['We have just texted you a six-digit code. Send it to us.', 1, 'That code is the second lock on your account. Anyone asking for it is at your door already.']], [['Turn off your antivirus first,', 1, 'Nobody honest needs the guard to go home.'], ['as it can slow things down.', 0, 'That\'s an excuse. The line before it is the lie.']], [['Then scan the square code below with your phone.', 1, 'A code hides where it goes, and your phone has none of the office filters.', 'goes to: login-check.example/qr']], [['Otherwise all your mail is deleted tonight.', 1, 'A threat and a deadline in one line.']], [['IT Team, extension 4O17', 1, 'Real extensions are all numbers. That is a letter O.', '4 - letter O - 1 - 7']]] }
  ];
  const sheet = $('#mail'), desk = $('#mailDesk'), say = $('#mailSay'), glass = $('#glass'), big = make('div', { className: 'sheet' }), cap = make('small'), Z = 1.9; let no = 0, found = 0, wrong = 0, over = false, seen = null; glass.append(big, cap);
  const token = ([text, lie, why, truth]) => { const b = make('button', { type: 'button', className: 'tok', textContent: text }); b.dataset.lie = lie; b._ = { lie, why, truth }; return b; }, copy = () => { big.replaceChildren(...[...sheet.children].map(q => q.cloneNode(true))); $$('button', big).forEach(q => { q.replaceWith(make('span', { className: q.className, textContent: q.textContent })); }); big.style.width = `${sheet.offsetWidth}px`; };
  const look = (x, y, tok) => { glass.hidden = false; const R = glass.clientWidth / 2; glass.style.transform = `translate(${x - R - 12}px,${y - R - 12}px)`; big.style.transform = `translate(${R - (x - sheet.offsetLeft) * Z}px,${R - (y - sheet.offsetTop) * Z}px) scale(${Z})`; const t = tok?._.truth; cap.textContent = t || ''; cap.hidden = !t; seen = tok; }, over1 = b => { const r = b.getBoundingClientRect(), d = desk.getBoundingClientRect(); look(r.left - d.left + Math.min(r.width / 2, 130), r.top - d.top + r.height / 2, b); };
  const deal = () => {
    const L = LETTERS[no % LETTERS.length]; found = wrong = 0; over = false; const row = (k, list) => list.length ? [make('p', { className: 'head' }, make('span', { textContent: k }), ...list.map(token))] : []; sheet.replaceChildren(...row('From', L.from), ...row('Reply to', L.reply), ...row('Subject', L.subject), ...L.body.map(p => make('p', {}, ...p.map(token)))); sheet.dataset.no = no % LETTERS.length; glass.hidden = true;
    $$('.tok', sheet).forEach(b => { b.addEventListener('focus', () => { if (b.matches(':focus-visible')) over1(b); }); b.addEventListener('click', e => { if (over || b.dataset.mark) return; if (e.pointerType === 'touch' && seen !== b) { over1(b); tell(say, 'Look first. Tap it again if you think it\'s a lie.'); return; } judge(b); }); }); copy(); count(); tell(say, 'Six lies in this one. Pick out anything that gives it away.');
  }, count = () => { $('#mailCount').textContent = `${found} of 6 found, ${3 - wrong} wrong ${3 - wrong === 1 ? 'guess' : 'guesses'} left`; };
  const judge = b => { const { lie, why } = b._; b.dataset.mark = lie ? 'lie' : 'ok'; if (lie) { found++; Sound.hiss(.18, { f: 2600, q: 2, v: .5 }); } else { wrong++; Sound.bad(); } copy(); count(); if (found === 6) { over = true; Book.done('letter'); Sound.good(); tell(say, `${why} That's all six. Whoever wrote this should have stuck to crosswords.`, 'good'); $('#mailNew').textContent = 'Open the next letter'; } else if (wrong === 3) { over = true; $$('.tok', sheet).forEach(q => { if (q._.lie) q.dataset.mark = 'lie'; }); copy(); tell(say, `${why} That's three wrong. The lies are circled now, so you'll know them next time.`, 'bad'); $('#mailNew').textContent = 'Open the next letter'; } else tell(say, why, lie ? 'good' : 'bad'); };
  desk.addEventListener('pointermove', e => { const d = where(e, desk), t = document.elementsFromPoint(e.clientX, e.clientY).find(q => q._); look(d.x, d.y, t); }); desk.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') glass.hidden = true; }); new ResizeObserver(() => { big.style.width = `${sheet.offsetWidth}px`; }).observe(sheet);
  $('#mailNew').addEventListener('click', () => { no++; $('#mailNew').textContent = 'Another letter'; deal(); }); deal(); globalThis.Mail = { LETTERS, deal, judge, get over() { return over; }, get found() { return found; } };
}
