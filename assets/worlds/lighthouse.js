/* A carved-print sea, drawn once stormy and once at dawn. Then the harbour watch. */
'use strict';
$$('.js').forEach(e => { e.hidden = false; });
const Log = Quest('lighthouse', 'Keeper\'s log', [
  ['ship', 'You lit a ship into harbour', 'Keep your light on the ship in the storm until it reaches the rocks'],
  ['glass', 'You had both kinds of weather', 'Take the weather from storm to calm and back'],
  ['name', 'You flew your own name', 'Fly your own name in signal flags'],
  ['hail', 'You hailed the thing on the horizon', 'Sound the horn at whatever is out there'],
  ['watch', 'You kept the harbour safe', 'Finish a night\'s watch well'],
  ['run', 'You brought her home', 'Steer through the rocks'],
  ['tank', 'You kept the harbour calm', 'Build a breakwater that holds in all three storms'],
  ['bottles', 'You read all five bottles', 'Five bottles have washed up on this page'],
  ['sos', 'You sent an SOS', 'Send SOS with the lamp']
], 'The harbour is yours. Keep the lamp lit');
Sound.bed = () => { const a = Sound.hiss(0, { f: 420, type: 'lowpass', v: .16, sway: .11 }), b = Sound.hiss(0, { f: 2600, q: .4, v: .035, sway: .07 }); return () => { a(); b(); }; };
const horn = (f = 98, v = .5) => { for (const k of [1, 1.5, 2.01]) Sound.tone(f * k, 2.2, { type: 'sawtooth', v: v * .16 / k }); }, thunder = (at = .3) => Sound.hiss(2.4, { f: 260, to: 45, type: 'lowpass', v: 1, at });
const Print = {
  /* one row of waves: solid ink with carved light lines */
  row(c, w, h, y, amp, t, fill, cut, seed, step = 150) {
    const f = x => y + Math.sin(x / step + t) * amp + Math.sin(x / step * 2.3 - t * 1.3 + seed) * amp * .35;
    c.fillStyle = fill; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 14; x += 14) c.lineTo(x, f(x)); c.lineTo(w, h); c.fill();
    c.strokeStyle = cut; c.lineCap = 'round';
    for (let r = 0; r < 4; r++) { c.lineWidth = Math.max(1.4, 5 - r * 1.1); c.beginPath(); for (let x = -((t * 26 + r * 47 + seed * 60) % 120); x < w; x += 120 + r * 14) { const a = x + r * 22, b = a + 82 - r * 16; c.moveTo(a, f(a) + 7 + r * 11); for (let q = a; q <= b; q += 9) c.lineTo(q, f(q) + 7 + r * 11 + Math.sin((q - a) / (b - a) * Math.PI) * 3); } c.stroke(); }
  },
  tower(c, x, y, s, lamp) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#0b1b20'; c.beginPath(); c.moveTo(-190, 90); c.lineTo(-150, 20); c.lineTo(-96, 34); c.lineTo(-70, -8); c.lineTo(60, -6); c.lineTo(110, 26); c.lineTo(160, 14); c.lineTo(220, 90); c.fill();
    c.fillStyle = '#eef4ea'; c.beginPath(); c.moveTo(-42, 0); c.lineTo(-27, -300); c.lineTo(27, -300); c.lineTo(42, 0); c.fill();
    c.fillStyle = '#e8452c'; for (const [a, b] of [[0, .2], [.4, .6], [.8, 1]]) { const wd = k => 42 - 15 * k; c.beginPath(); c.moveTo(-wd(a), -300 * a); c.lineTo(-wd(b), -300 * b); c.lineTo(wd(b), -300 * b); c.lineTo(wd(a), -300 * a); c.fill(); }
    c.strokeStyle = '#12282e'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 26; i++) { const yy = -8 - i * 11.4, wd = 42 + yy * .05; c.moveTo(wd - 5, yy); c.lineTo(wd - 14 - i % 3 * 5, yy); } c.stroke();
    c.fillStyle = '#12282e'; c.fillRect(-11, -92, 14, 24); c.fillRect(-9, -212, 12, 22); c.fillRect(-40, -312, 80, 13); c.fillRect(-26, -356, 5, 46); c.fillRect(21, -356, 5, 46);
    c.fillStyle = lamp; c.fillRect(-21, -356, 42, 44); c.fillStyle = '#12282e'; c.beginPath(); c.moveTo(-34, -354); c.lineTo(0, -390); c.lineTo(34, -354); c.fill(); c.fillRect(-2, -408, 4, 22); c.restore();
    return { x, y: y - 334 * s };
  }
};
const Sky = { want: .85, level: .85 };
{
  const cv = $('#storm'), hero = cv.parentElement; let mx = null, ang = -2.7, bolt = null, boat = { x: 0, on: 0 }, dock = 0, fade = 0;
  const point = e => { mx = where(e, cv); clearTimeout(fade); if (e.pointerType === 'touch') fade = setTimeout(() => { mx = null; }, 5000); };
  hero.addEventListener('pointermove', point); hero.addEventListener('pointerdown', point); hero.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') mx = null; });
  /* a click brings lightning down where you clicked */
  const strike = (x, y) => { const pts = [[x + (Math.random() - .5) * 160, 0]]; while (pts.at(-1)[1] < y) { const [a, b] = pts.at(-1), n = Math.min(y, b + 24 + Math.random() * 40); pts.push([mix(a, x, (n - b) / (y - b + 1)) + (Math.random() - .5) * 46, n]); } bolt = { pts, life: 1 }; thunder(); };
  hero.addEventListener('click', e => { if (e.target.closest('a,button,label')) return; const p = where(e, cv); strike(p.x, p.y); s.redraw(); });
  const rnd = rng('rain'), drops = Array.from({ length: 190 }, () => [rnd(), rnd(), .5 + rnd()]), clouds = Array.from({ length: 9 }, (_, i) => [rnd(), .03 + rnd() * .2, 90 + rnd() * 160, i]), stars = Array.from({ length: 90 }, () => [rnd(), rnd(), rnd()]);
  const s = stage(cv, (c, w, h, t, dt) => {
    Sky.level = calm ? Sky.want : mix(Sky.level, Sky.want, 1 - Math.exp(-dt * 2.4)); const k = Sky.level, tone = (a, b) => `rgb(${a.map((v, n) => Math.round(mix(v, b[n], k)))})`;
    const small = w < 900, sea = h * (small ? .84 : .8), z = small ? w / 1000 : Math.min(h / 700, w / 1500) * 1.05, tx = w * (small ? .74 : .82), ty = sea - (small ? 0 : 4), amp = mix(.22, 1.25, k);
    c.fillStyle = tone([22, 42, 78], [18, 40, 46]); c.fillRect(0, 0, w, h);
    if (k < .7) { const a = 1 - k / .7; c.fillStyle = `rgba(238,244,234,${a})`; for (const [x, y, q] of stars) { c.beginPath(); c.arc(x * w, y * sea * .9, .8 + q * 1.7 * (1 + (calm ? 0 : Math.sin(t * 2 + q * 40) * .3)), 0, TAU); c.fill(); } c.beginPath(); c.arc(w * .62, h * .2, Math.min(w, h) * .07, 0, TAU); c.fill(); c.fillStyle = `rgba(22,42,78,${a})`; c.beginPath(); c.arc(w * .62 + Math.min(w, h) * .035, h * .19, Math.min(w, h) * .06, 0, TAU); c.fill(); }
    c.strokeStyle = `rgba(52,96,102,${clamp((k - .25) * 1.2) * .6})`; c.lineWidth = 7; c.lineCap = 'round';
    for (const [x, y, r, i] of clouds) { const cx = ((x + t * .004 * (1 + i % 3)) % 1.3 - .15) * w, cy = y * h * (small ? .6 : 1) + 20; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(cx + q * 7, cy + q * 3, Math.max(4, r - q * 22), 3.5 + q * .12, 5.6 - q * .05); c.stroke(); } }
    const lamp = { x: tx, y: ty - 334 * z }, want = mx ? Math.atan2(mx.y - lamp.y, mx.x - lamp.x) : -2.75 + Math.sin(t * .42) * .55;
    ang += Math.atan2(Math.sin(want - ang), Math.cos(want - ang)) * (calm ? 1 : Math.min(1, dt * 5));
    const far = Math.hypot(w, h) * 1.1, beam = (a, spread, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(lamp.x, lamp.y); c.lineTo(lamp.x + Math.cos(a - spread) * far, lamp.y + Math.sin(a - spread) * far); c.lineTo(lamp.x + Math.cos(a + spread) * far, lamp.y + Math.sin(a + spread) * far); c.fill(); };
    beam(ang, .15, tone([38, 68, 104], [31, 71, 74])); beam(ang, .085, tone([62, 96, 126], [43, 90, 88]));
    c.strokeStyle = '#3f6a6c'; c.lineWidth = 2; c.beginPath(); for (const [x, y, v] of drops.slice(0, clamp((k - .3) * 1.5) * 190 | 0)) { const yy = (y + t * v * 1.3) % 1.1 * h, xx = ((x - t * v * .22) % 1 + 1) % 1 * w * 1.1; c.moveTo(xx, yy); c.lineTo(xx - 12 * v * k, yy + 34 * v); } c.stroke();
    if (bolt) { c.globalAlpha = bolt.life; c.strokeStyle = '#eef4ea'; c.lineWidth = 7; c.lineJoin = 'miter'; c.beginPath(); bolt.pts.forEach(p => c.lineTo(...p)); c.stroke(); c.strokeStyle = '#ffd35a'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#eef4ea'; c.globalAlpha = bolt.life * .22; c.fillRect(0, 0, w, h); c.globalAlpha = 1; bolt.life -= calm ? 1 : dt * 2.2; if (bolt.life <= 0) bolt = null; }
    else if (!calm && k > .8 && Math.random() < dt * .09) strike(w * (.3 + Math.random() * .6), h * .55);
    Print.row(c, w, h, sea - h * .075, 12 * amp, t * .7, tone([40, 92, 112], [31, 90, 94]), '#5d9791', 1);
    /* keep the light on her and she sails for the harbour */
    const start = w * (small ? .1 : .56), pier = tx - 130 * z, len = pier - start, bx = start + boat.x * len, by = sea - h * .04 + Math.sin(t * 1.1) * 13 * amp, da = (Sky.boat = [bx, by], 1) && Math.abs(Math.atan2(Math.sin(Math.atan2(by - lamp.y, bx - lamp.x) - ang), Math.cos(Math.atan2(by - lamp.y, bx - lamp.x) - ang))), lit = da < .13;
    if (!calm || lit) boat.x = clamp(boat.x + (lit && mx ? .11 : -.012) * dt); if (boat.x >= .99 && !dock) { dock = 1; Log.done('ship'); horn(196, .4); } if (dock) { dock += dt; if (dock > 3) { dock = 0; boat.x = 0; } }
    c.save(); c.translate(bx, by); c.rotate(Math.sin(t * 1.1 + .8) * .17 * amp); c.scale(small ? .6 : 1, small ? .6 : 1); c.fillStyle = lit ? '#ff5a3d' : '#b93a26'; c.beginPath(); c.moveTo(-64, -10); c.lineTo(74, -18); c.lineTo(50, 26); c.lineTo(-46, 26); c.fill(); c.fillStyle = lit ? '#fff' : '#b9c6c0'; c.fillRect(-32, -40, 46, 28); c.fillStyle = '#ffd35a'; c.fillRect(-24, -33, 10, 11); c.fillRect(-6, -33, 10, 11); c.fillStyle = lit ? '#fff' : '#b9c6c0'; c.fillRect(20, -74, 5, 60); if (dock) { c.fillStyle = '#ffd35a'; for (let i = 0; i < 8; i++) { c.save(); c.translate(0, -60); c.rotate(i * .785 + t); c.fillRect(24 + dock * 26, -3, 22, 6); c.restore(); } } c.restore();
    Print.row(c, w, h, sea - h * .02, 17 * amp, t * .9 + 2, tone([28, 68, 92], [23, 70, 76]), '#a9cbc0', 2, 190);
    Print.tower(c, tx, ty, z, '#ffd35a'); c.fillStyle = '#ffd35a'; c.beginPath(); c.arc(lamp.x, lamp.y, 30 * z, 0, TAU); c.fill();
    Print.row(c, w, h, sea + h * .055, 21 * amp, t * 1.1 + 4, tone([18, 46, 70], [15, 50, 56]), '#eef4ea', 3, 230);
    if (k > .4) { const hit = (t * .3) % 1; c.fillStyle = '#eef4ea'; for (let i = 0; i < 26; i++) { const a = -2.7 + i * .09, r = hit * (120 + i * 37 % 90) * z * 1.6 * k; c.globalAlpha = 1 - hit; c.beginPath(); c.arc(tx - 150 * z + Math.cos(a) * r, ty + 10 + Math.sin(a) * r + hit * hit * 120 * z, 6 * z * (1 - hit * .5), 0, TAU); c.fill(); } c.globalAlpha = 1; }
  });
  const glass = $('#glass'); let low = false, high = false; const read = () => { const v = +glass.value; Sky.want = v / 100; $('#glassSay').textContent = v > 75 ? 'Storm' : v > 45 ? 'Rough' : v > 18 ? 'Clearing' : 'Calm'; if (v < 8) low = true; if (v > 92 && low) high = true; if (low && high) Log.done('glass'); s.redraw(); }; glass.addEventListener('input', read);
  let thrown = -9; globalThis.Bottle = { throw: () => { thrown = -1; }, get at() { return thrown; }, set at(v) { thrown = v; } };
  stage($('#dawn'), (c, w, h, t) => {
    const sea = h * .74, x = w * .74; c.fillStyle = '#ffc49a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd9a8'; for (let i = 0; i < 24; i++) { const a = Math.PI + i * TAU / 48 + t * .01; if (i % 2) continue; c.beginPath(); c.moveTo(x, sea); c.lineTo(x + Math.cos(a) * w * 1.3, sea + Math.sin(a) * w * 1.3); c.lineTo(x + Math.cos(a + .13) * w * 1.3, sea + Math.sin(a + .13) * w * 1.3); c.fill(); }
    c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(x, sea - 10, Math.min(w, h) * .19, 0, TAU); c.fill();
    c.strokeStyle = '#12282e'; c.lineWidth = 4; for (let i = 0; i < (w < 700 ? 0 : 6); i++) { const gx = ((i * .19 + t * .012) % 1.1) * w, gy = h * (.12 + (i * 37 % 20) / 90) + Math.sin(t + i) * 9, f = Math.sin(t * 4 + i) * 7; c.beginPath(); c.moveTo(gx - 20, gy - 5 - f); c.quadraticCurveTo(gx - 8, gy - 10, gx, gy); c.quadraticCurveTo(gx + 8, gy - 10, gx + 20, gy - 5 - f); c.stroke(); }
    Print.row(c, w, h, sea, 5, t * .4, '#4f9d95', '#ffe9b8', 1, 210); Print.tower(c, w * .9, sea + h * .06, Math.min(h / 1000, w / 1500) * .9, '#eef4ea'); Print.row(c, w, h, sea + h * .09, 7, t * .5 + 2, '#2f7d7b', '#a9dfcb', 2, 240); if (Bottle.at === -1) Bottle.at = t; if (Bottle.at > 0) { const q = t - Bottle.at, f = Math.min(1, q / 1.1), bx = mix(w * .2, w * .55, f) + Math.max(0, q - 1.1) * 14, by = f < 1 ? mix(h * .7, sea + h * .09, f) - Math.sin(f * Math.PI) * h * .4 : sea + h * .085 + Math.sin(t * 1.6) * 6; if (q < 24) { c.save(); c.translate(bx, by); c.rotate(f < 1 ? f * 9 : 1.2 + Math.sin(t) * .15); c.fillStyle = '#12282e'; c.fillRect(-9, -20, 18, 34); c.fillRect(-4, -34, 8, 16); c.fillStyle = '#eef4ea'; c.fillRect(-4, -12, 8, 20); c.fillStyle = '#e8452c'; c.fillRect(-4, -40, 8, 8); c.restore(); } } Print.row(c, w, h, sea + h * .17, 8, t * .6 + 4, '#1f5a5e', '#eef4ea', 3, 260);
  });
}

/* The watch. Every ship carries one request; six are attacks. */
const Harbour = {
  GOOD: [['Web page, port 443', 'An ordinary secure page.'], ['DNS question, 40 bytes', 'A normal lookup.'], ['SSH login with a key, port 22', 'Keys are how SSH should be used.'], ['Backup to your own server, 02:00', 'It runs every night.'], ['Login, first try, right password', 'Just a person.'], ['API call with a signed token', 'The signature checks out.'], ['Photo upload, cat.jpg', 'It really is a cat.'], ['Software update, signed', 'The signature matches the maker.'], ['Search for O\'Brien', 'An apostrophe in a name. Not every quote is an attack.'], ['Ping, once a minute', 'Your own monitoring, checking you are up.']],
  BAD: [['Web page, port 4444', "4444 is Metasploit's default port, and web pages don't use it."], ['DNS question, 9,000 bytes', 'Far too big for a question. Someone is smuggling data out.'], ['SSH login, try 412 this minute', 'Nobody forgets a password that fast. Brute force.'], ["Search for ' OR 1=1 --", 'SQL injection in the search box.'], ['API token, algorithm: none', 'An unsigned token. Anyone could have written it.'], ['Photo upload, cat.php', 'A script pretending to be a photo.'], ['Telnet to a camera, admin / admin', 'A botnet looking for default passwords.'], ['GET /../../../etc/passwd', 'Climbing out of the web folder. Path traversal.'], ['Invoice.docm asking to run macros', 'Invoices don\'t need to run code.'], ['DNS lookup for x7f3kq9z2v.biz', 'Nobody typed that. Malware makes these names up.']],
  NIGHTS: [[12, 15, 3.4], [14, 12.5, 2.8], [16, 10.5, 2.3]],
  night(rand = Math.random, n = 0) {
    const [ships, , gap] = Harbour.NIGHTS[n];
    const pick = (list, bad) => [...list].map(x => [rand(), x]).sort((a, b) => a[0] - b[0]).slice(0, ships / 2).map(([, x]) => ({ text: x[0], why: x[1], bad }));
    return [...pick(Harbour.GOOD, false), ...pick(Harbour.BAD, true)].map(x => [rand(), x]).sort((a, b) => a[0] - b[0]).map(([, x], i) => ({ ...x, i, at: i * gap + 1, d: 0, a: ((i * 5) % 9 - 4) / 4 * .82 + (rand() - .5) * .1, lit: 0, state: 'sea' }));
  },
  grade: fleet => { const through = fleet.filter(s => s.bad && s.state === 'docked').length, wrong = fleet.filter(s => !s.bad && s.state === 'away').length; return { through, wrong, won: through + wrong <= 2 }; }
};
{
  const cv = $('#bay'), say = $('#baySay'), go = $('#bayGo'), no = $('#bayNo'), tally = $('#bayTally'), log = $('#bayLog');
  let fleet = [], night = 0, clock = 0, aim = 0, on = false, lit = null, turn = 0, s;
  const spot = (p, w, h) => { const k = p.state === 'away' ? Math.max(0, p.d - p.back) : p.d, r = mix(.94, .2, k); return { x: w / 2 + Math.sin(p.a) * r * Math.min(w * .56, h * 1.25), y: h * .96 - Math.cos(p.a) * r * h * .82, k }; };
  const sail = () => { fleet = Harbour.night(Math.random, night); clock = 0; on = s.live = true; lit = null; log.replaceChildren(); no.disabled = false; go.textContent = 'Start again'; tell(say, `Night ${night + 1} of 3. ${fleet.length} ships.`); horn(130, .4); count(); cv.focus({ preventScroll: true }); s.redraw(); };
  const count = () => { const n = f => fleet.filter(f).length; tally.textContent = `Turned away: ${n(p => p.state === 'away')}. Docked: ${n(p => p.state === 'docked')}. Still to come: ${n(p => p.state === 'sea')}.`; };
  const away = p => { if (!on || !p || p.state !== 'sea') return; p.state = 'away'; p.back = 0; Sound.tone(p.bad ? 330 : 140, .25, { v: .15, type: 'triangle' }); tell(say, p.bad ? `Turned away. ${p.why}` : `That one was harmless. ${p.why}`, p.bad ? 'good' : 'bad'); count(); };
  const end = () => {
    on = s.live = false; no.disabled = true; const g = Harbour.grade(fleet), bad = fleet.length / 2, caught = bad - g.through; if (g.won) { Log.done('watch'); Sound.good(); night = Math.min(2, night + 1); go.textContent = night === 2 && fleet.length === 16 ? 'Play night three again' : `Start night ${night + 1}`; } else Sound.bad();
    tell(say, `${g.won ? 'A good watch.' : 'A rough night.'} You stopped ${caught} of ${bad} attacks and turned away ${g.wrong} honest ${g.wrong === 1 ? 'ship' : 'ships'}. ${g.won ? 'An intrusion prevention system makes this call on every request.' : 'Read what slipped past, then try again.'}`, g.won ? 'good' : 'bad');
    log.replaceChildren(...fleet.filter(p => p.bad ? p.state === 'docked' : p.state === 'away').map(p => make('li', {}, make('b', { textContent: `${p.bad ? 'Let in' : 'Turned away'}: ${p.text}` }), p.why)));
  };
  s = stage(cv, (c, w, h, t, dt) => {
    aim = clamp(aim + turn * dt * 1.3, -1.05, 1.05);
    const lx = w / 2, ly = h * .96, z = clamp(w / 1000, .55, 1.1);
    c.fillStyle = '#0b1b20'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#12282e'; c.fillRect(0, h * .13, w, h);
    c.strokeStyle = '#1b3c43'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 90; i++) { const y = h * (.16 + (i % 15) / 15 * .72), x = ((i * 137 + t * 9 * (1 + i % 3)) % (w + 120)) - 60; c.moveTo(x, y); c.quadraticCurveTo(x + 18 * z, y - 7, x + 36 * z, y); } c.stroke();
    if (on || !fleet.length) { const L = h * 1.5; c.save(); c.beginPath(); c.rect(0, h * .02, w, h); c.clip(); for (const [q, col] of [[.17, '#24494a'], [.12, '#3a6660']]) { c.fillStyle = col; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.sin(aim - q) * L, ly - Math.cos(aim - q) * L); c.lineTo(lx + Math.sin(aim + q) * L, ly - Math.cos(aim + q) * L); c.fill(); } c.restore(); }
    if (on) clock += dt;
    lit = null; let near = .15;
    for (const p of fleet) {
      if (on && p.state === 'sea' && clock > p.at) { p.d += dt / Harbour.NIGHTS[night][1]; if (p.d >= 1) { p.state = 'docked'; if (p.lit < .2) tell(say, `A ship docked unread.`, 'bad'); count(); } }
      if (p.state === 'away') p.back += dt * .32;
      if (p.state === 'sea' && p.d > 0) { const q = spot(p, w, h), a = Math.atan2(q.x - lx, ly - q.y), off = Math.abs(a - aim); if (off < near) { near = off; lit = p; } }
    }
    if (lit && on) lit.lit += dt;
    for (const p of [...fleet].sort((a, b) => a.d - b.d)) {
      if (!p.d || p.state === 'docked') continue; const q = spot(p, w, h); if (p.state === 'away' && q.k <= 0) continue;
      const k = (.42 + q.k * .75) * z, L = p === lit;
      c.save(); c.translate(q.x, q.y + Math.sin(t * 2 + p.i) * 4); c.rotate(Math.sin(t * 1.4 + p.i) * .06); c.scale(p.state === 'away' ? -k : k, k);
      c.fillStyle = L ? '#e8452c' : '#071215'; c.beginPath(); c.moveTo(-58, -6); c.lineTo(62, -12); c.lineTo(42, 24); c.lineTo(-42, 24); c.fill(); c.fillStyle = L ? '#eef4ea' : '#0e2126'; c.fillRect(-30, -34, 42, 28); c.fillRect(20, -62, 5, 52); c.fillStyle = '#ffd35a'; c.fillRect(-22, -27, 9, 9); c.restore();
    }
    if (lit) { const q = spot(lit, w, h); c.font = `700 ${w < 600 ? 15 : 19}px "Zilla Slab",serif`; const tw = c.measureText(lit.text).width + 26, x = clamp(q.x - tw / 2, 8, w - tw - 8), y = Math.max(8, q.y - 118 * (.42 + q.k * .75) * z - 26); c.fillStyle = '#ffd35a'; c.fillRect(x, y, tw, 38); c.fillStyle = '#12282e'; c.textAlign = 'left'; c.fillText(lit.text, x + 13, y + 25); }
    c.fillStyle = '#eef4ea'; c.beginPath(); c.moveTo(lx - 46 * z, h); c.lineTo(lx - 30 * z, h * .97 - 34 * z); c.lineTo(lx + 30 * z, h * .97 - 34 * z); c.lineTo(lx + 46 * z, h); c.fill(); c.fillStyle = '#ffd35a'; c.beginPath(); c.arc(lx, ly - 12, 20 * z, 0, TAU); c.fill();
    if (on && fleet.every(p => p.state !== 'sea')) end();
  });
  const point = e => { const p = where(e, cv); aim = clamp(Math.atan2(p.x - s.w / 2, s.h * .96 - p.y), -1.05, 1.05); s.redraw(); return p; };
  cv.addEventListener('pointermove', point);
  cv.addEventListener('pointerdown', e => { const p = point(e), hit = fleet.filter(q => q.state === 'sea' && q.d > 0).map(q => { const o = spot(q, s.w, s.h); return [Math.hypot(o.x - p.x, o.y - p.y), q]; }).sort((a, b) => a[0] - b[0])[0]; if (hit && hit[0] < 60 && hit[1].lit > .15) away(hit[1]); });
  cv.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); turn = d; if (!s.live) { aim += d * .05; s.redraw(); } } if (e.key === ' ') { e.preventDefault(); if (!e.repeat) away(lit); } });
  cv.addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) turn = 0; }); cv.addEventListener('blur', () => { turn = 0; });
  no.addEventListener('click', () => lit ? away(lit) : tell(say, 'No ship in the light. Aim at one first.'));
  go.addEventListener('click', sail);
  globalThis.Watch = { set night(v) { night = v; }, get fleet() { return fleet; }, get on() { return on; }, spot: p => spot(p, s.w, s.h), away, end };
}

/* Steering at night. You can only avoid what you can see. */
{
  const cv = $('#run'), say = $('#runSay'), go = $('#runGo'), FAR = 6800; let g = null, aim = .5, turn = 0, s;
  const chart = w => { const rocks = [], buoys = []; let mid = .5; for (let y = 700, n = 0; y < FAR; y += 175 - Math.min(35, n), n++) { mid = clamp(mid + (Math.random() - .5) * 2 * Math.min(.31, 130 / w), .14, .86); const gap = Math.max(150, 240 - n * 3) / 2 + (w > 900 ? 26 : 0); for (let x = 10 + Math.random() * 40; x < w; x += 66 + Math.random() * 60) if (Math.abs(x - mid * w) > gap && Math.random() > .16) rocks.push({ x, y: y + (Math.random() - .5) * 50, r: 24 + Math.random() * 20, k: Math.random() * 6, see: 0 }); if (n % 4 === 1) buoys.push({ x: mid * w + (Math.random() - .5) * gap, y }); } return { rocks, buoys }; };
  const start = () => { g = { ...chart(s.w), x: s.w / 2, at: 0, lives: 3, reach: 240, safe: 0, flash: 1, over: '' }; aim = .5; s.live = true; go.textContent = 'Start again'; tell(say, 'Lamp on. Slow is not an option.'); cv.focus({ preventScroll: true }); s.redraw(); };
  s = stage(cv, (c, w, h, t, dt) => {
    c.fillStyle = '#0b1b20'; c.fillRect(0, 0, w, h); const sy = h * .82, run = g && !g.over; if (!g) g = { ...chart(w), x: w / 2, at: 330, lives: 3, reach: 260, safe: 0, flash: .5, over: 'wait' };
    if (run) { aim = clamp(aim + turn * dt * .75); g.at += dt * (165 + g.at * .012); g.x += (aim * w - g.x) * Math.min(1, dt * 4.6); g.safe = Math.max(0, g.safe - dt); g.flash = Math.max(0, g.flash - dt * 1.7); if (Math.random() < dt * .17) { g.flash = 1; thunder(.1); } }
    c.strokeStyle = '#15333a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 70; i++) { const y = ((i * 97 + g.at) % (h + 60)) - 30, x = i * 173 % w; c.moveTo(x, y); c.quadraticCurveTo(x + 16, y - 6, x + 32, y); } c.stroke();
    const lean = clamp((aim * w - g.x) / 260, -.6, .6), a0 = -Math.PI / 2 + lean * .7; for (const [q, col] of [[.42, '#17383d'], [.3, '#234d50']]) { c.fillStyle = col; c.beginPath(); c.moveTo(g.x, sy); c.arc(g.x, sy, g.reach + 70, a0 - q, a0 + q); c.fill(); }
    if (g.flash > .02) { c.fillStyle = `rgba(238,244,234,${g.flash * .3})`; c.fillRect(0, 0, w, h); }
    for (const r of g.rocks) { const y = sy - (r.y - g.at); if (y < -60 || y > h + 60) continue; const d = Math.hypot(r.x - g.x, y - sy), off = Math.abs(Math.atan2(y - sy, r.x - g.x) - a0), seen = d < g.reach + 90 && off < .46 ? 1 : 0; r.see = Math.max(seen, g.flash, r.see - dt * 1.3); if (g.over && g.over !== 'wait') r.see = 1; if (r.see > .02) { c.globalAlpha = clamp(r.see); c.fillStyle = '#eef4ea'; c.beginPath(); for (let k = 0; k < 8; k++) c.lineTo(r.x + Math.cos(k * .785 + r.k) * r.r * (k % 2 ? 1 : .8), y + Math.sin(k * .785 + r.k) * r.r * (k % 2 ? .9 : .74)); c.closePath(); c.fill(); c.strokeStyle = '#12282e'; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(r.x - r.r * .5 + k * 6, y - r.r * .2 + k * 8); c.lineTo(r.x + r.r * .5 - k * 5, y - r.r * .3 + k * 8); } c.stroke(); c.globalAlpha = 1; }
      if (run && !g.safe && d < r.r * .82 + 15) { g.lives--; g.safe = 1.6; g.flash = .8; r.see = 1; Sound.hiss(.5, { f: 300, to: 80, v: .9 }); if (!g.lives) { g.over = 'lost'; s.live = false; Sound.bad(); tell(say, `She went down ${Math.round((1 - g.at / FAR) * 100)}% short of home. You can't steer around what you can't see: that's the case for logging.`, 'bad'); } else tell(say, `Hit. ${g.lives} ${g.lives === 1 ? 'plank' : 'planks'} left.`, 'bad'); } }
    for (const b of g.buoys) { const y = sy - (b.y - g.at); if (b.got || y < -40 || y > h + 40) continue; c.fillStyle = '#e8452c'; c.beginPath(); c.arc(b.x, y, 11 + Math.sin(t * 5) * 2, 0, TAU); c.fill(); c.fillStyle = '#ffd35a'; c.beginPath(); c.arc(b.x, y - 3, 4, 0, TAU); c.fill(); if (run && Math.hypot(b.x - g.x, y - sy) < 44) { b.got = true; g.reach += 22; Sound.tone(1046, .8, { v: .14 }); } }
    if (!g.safe || Math.sin(t * 30) > 0) { c.save(); c.translate(g.x, sy); c.rotate(lean * .7); c.fillStyle = '#e8452c'; c.beginPath(); c.moveTo(0, -34); c.quadraticCurveTo(19, -8, 14, 26); c.lineTo(-14, 26); c.quadraticCurveTo(-19, -8, 0, -34); c.fill(); c.fillStyle = '#eef4ea'; c.fillRect(-7, -2, 14, 20); c.fillStyle = '#ffd35a'; c.beginPath(); c.arc(0, -12, 5, 0, TAU); c.fill(); c.restore(); }
    c.fillStyle = '#24494a'; c.fillRect(20, 20, w - 40, 8); c.fillStyle = '#ffd35a'; c.fillRect(20, 20, (w - 40) * clamp((g.over === 'wait' ? 0 : g.at) / FAR), 8); c.fillRect(w - 26, 12, 8, 24);
    if (run && g.at >= FAR) { g.over = 'won'; s.live = false; Log.done('run'); horn(196, .5); tell(say, `Home, with ${g.lives} ${g.lives === 1 ? 'plank' : 'planks'} to spare. More light, fewer surprises: good logs do the same for a network.`, 'good'); }
  });
  const steer = e => { aim = clamp(where(e, cv).x / s.w); }; cv.addEventListener('pointermove', steer); cv.addEventListener('pointerdown', steer);
  cv.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); turn = d; } }); cv.addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) turn = 0; }); cv.addEventListener('blur', () => { turn = 0; });
  go.addEventListener('click', start); globalThis.Run = { get g() { return g; }, set aim(v) { aim = v; }, FAR };
}
/* Your name in flags. */
{
  const box = $('#ownName'), line = $('#ownLine'), NS = 'http://www.w3.org/2000/svg'; let was = '';
  box.addEventListener('input', () => { const name = box.value.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, ''); if (!name.startsWith(was)) line.replaceChildren(); while (line.children.length > name.length) line.lastChild.remove(); for (const l of name.slice(line.children.length)) { const svg = document.createElementNS(NS, 'svg'), use = document.createElementNS(NS, 'use'); svg.setAttribute('viewBox', '0 0 60 44'); use.setAttribute('href', `#F-${l}`); svg.append(use); line.append(svg); Sound.hiss(.16, { f: 1100, v: .3 }); } was = name; line.setAttribute('aria-label', name ? `Signal flags spelling ${name}` : 'Your name in signal flags'); if (name.length > 1) Log.done('name'); });
  $('#own').addEventListener('submit', e => e.preventDefault());
}
/* The thing in the fog. It gets harder to see where you look. */
{
  const cv = $('#fog'), say = $('#hailSay'); let mouse = null, thick = 0, answer = 0, n = 0;
  const s = stage(cv, (c, w, h, t, dt) => {
    c.fillStyle = '#7fa09c'; c.fillRect(0, 0, w, h); const small = w < 900, sea = h * .8, z = small ? w / 800 : w / 1500, x = w * (small ? .55 : .66) + Math.sin(t * .13) * 26; answer = Math.max(0, answer - dt * .5);
    /* far too big */
    c.save(); c.translate(x, sea + 14); c.scale(z, z); c.fillStyle = '#4d6f70'; c.beginPath(); c.moveTo(-560, -190); c.lineTo(620, -230); c.lineTo(480, 60); c.lineTo(-470, 60); c.fill(); c.fillRect(-330, -330, 470, 150); c.fillRect(-250, -430, 260, 110); for (const f of [-190, -90, 200]) c.fillRect(f, -580, 62, 260); c.fillRect(330, -620, 14, 420); c.fillStyle = `rgba(255,211,90,${.25 + answer * .75})`; for (let i = 0; i < 19; i++) if ((i * 7 + (answer ? t * 9 | 0 : 0)) % 5) c.fillRect(-470 + i * 50, -130 + (i % 3) * 5, 16, 16); for (let i = 0; i < 8; i++) c.fillRect(-300 + i * 54, -290, 22, 26);
    [...'?!?!'].forEach((_, i) => { c.fillStyle = ['#5f8382', '#58797a'][i % 2]; c.fillRect(346, -600 + i * 58, 80, 50); }); c.restore();
    thick = mix(thick, mouse ? 1 : 0, calm ? 1 : dt * 2); for (let i = 0; i < 15; i++) { const y = h * (.1 + i * .058), off = ((i * 311 + t * (9 + i % 4 * 7) * (i % 2 ? 1 : -1)) % (w + 900) + w + 900) % (w + 900) - 450; c.fillStyle = ['#9ab8b2', '#8aaba6', '#a9c4bd'][i % 3]; c.globalAlpha = .62; c.beginPath(); c.roundRect(off - 420, y, 840, h * .036, h * .02); c.roundRect(off - 200, y + h * .03, 560, h * .03, h * .02); c.fill(); }
    if (mouse && thick > .02) { c.globalAlpha = thick * .9; c.fillStyle = '#a9c4bd'; for (let i = 0; i < 9; i++) { c.beginPath(); c.roundRect(mouse.x - 210 + Math.sin(i * 2 + t) * 50, mouse.y - 130 + i * 29, 400 + Math.cos(i * 3) * 80, 24, 12); c.fill(); } } c.globalAlpha = 1;
    Print.row(c, w, h, sea + 26, 7, t * .5, '#2f5f62', '#a9cbc0', 1, 210); Print.row(c, w, h, sea + h * .09, 9, t * .7 + 2, '#17464c', '#eef4ea', 2, 230);
  });
  cv.parentElement.addEventListener('pointermove', e => { mouse = where(e, cv); s.redraw(); }); cv.parentElement.addEventListener('pointerleave', () => { mouse = null; });
  $('#hail').addEventListener('click', () => { horn(98, .6); setTimeout(() => { horn(41, 1.2); answer = 1; s.redraw(); tell(say, ['It answers, a lot lower than you expected.', 'The lights go out and come back on, one at a time. You\'re being counted.', 'It signals: "Early 2027. Leave the lamp on."', 'The fog closes. It was closer that time.'][n++ % 4]); Log.done('hail'); }, calm ? 200 : 1500); });
}
/* Bottles, the lamp room, Morse, and a message to throw. */
{
  const NOTES = ['A VPN doesn\'t remove trust. It moves it to somebody else.', 'Read the scope twice. Then read it out loud to someone.', 'If the fix is "users should be careful", it isn\'t a fix.', 'A log nobody reads is a diary.', 'Default passwords are public. So is yours, if you reused it.'], SPOTS = [['#work', 'right:3%;top:90px'], ['#play', 'right:6%;top:110px'], ['#records', 'right:5%;top:70px'], ['#stack', 'right:4%;top:100px'], ['#more', 'right:7%;bottom:60px']], got = new Set();
  const words = make('p'), left = make('small'), shut = make('button', { type: 'button', className: 'btn', textContent: 'Put it back' }), box = make('dialog', { ariaLabel: 'Message in a bottle' }, make('div', { className: 'scroll' }, words, left, shut)); document.body.append(box); shut.addEventListener('click', () => box.close()); box.addEventListener('click', e => { if (e.target === box) box.close(); });
  SPOTS.forEach(([where, css], i) => { const b = make('button', { type: 'button', className: 'bottle', ariaLabel: 'A bottle with a message in it' }); b.innerHTML = '<svg viewBox="0 0 64 88"><path fill="#7fd1b4" stroke="#12282e" stroke-width="5" stroke-linejoin="round" d="M25 14h14v18q14 6 14 20v30H11V52q0-14 14-20z"/><path fill="#fff" d="M21 46h22v28H21z"/><path stroke="#e8452c" stroke-width="3" d="M25 53h14M25 60h14M25 67h9"/><path fill="#a5622f" d="M24 3h16v13H24z"/></svg>'; b.style.cssText = css; b.addEventListener('click', () => { got.add(i); b.classList.add('got'); words.textContent = NOTES[i]; left.textContent = got.size < 5 ? `${got.size} of 5 bottles found.` : 'That was the last bottle.'; box.showModal(); Sound.tone(500, .12, { to: 1100, v: .2 }); if (got.size === 5) Log.done('bottles'); }); $(where).append(b); });
  const room = $('#tools'), lit = make('div', { className: 'lit' }, ...[...room.children].map(n => n.cloneNode(true))); lit.setAttribute('aria-hidden', 'true'); room.append(lit); room.classList.add('lens'); let mouse = null;
  const shine = () => { const r = room.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const p = mouse || { x: innerWidth * .62, y: innerHeight * .5 }; lit.style.setProperty('--mx', `${p.x - r.left}px`); lit.style.setProperty('--my', `${p.y - r.top}px`); lit.style.setProperty('--rad', `${Math.min(300, innerWidth * .42)}px`); }; addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse = { x: e.clientX, y: e.clientY }; shine(); } }, { passive: true }); addEventListener('scroll', shine, { passive: true }); shine();
  /* playing a line of Morse lights each mark as it sounds */
  const key = $('#key'), out = $('#sent'), table = Object.fromEntries($$('.chart button').map(b => [b.dataset.m, b.dataset.l])), codes = Object.fromEntries($$('.chart button').map(b => [b.dataset.l, b.dataset.m])); let run = 0;
  const play = async marks => { const me = ++run; $$('.morse .hot').forEach(m => m.classList.remove('hot')); for (const letter of marks) { for (const m of letter) { if (me !== run) return; const long = m.tagName === 'U'; m.classList.add('hot'); Sound.tone(620, long ? .27 : .1, { v: .2 }); await new Promise(r => setTimeout(r, long ? 280 : 110)); m.classList.remove('hot'); await new Promise(r => setTimeout(r, 80)); } await new Promise(r => setTimeout(r, 150)); } };
  $$('.tapper').forEach(b => b.addEventListener('click', () => play($$('.morse i', b).map(i => [...i.children]))));
  const answer = async word => { for (const l of word) { for (const m of codes[l]) { const ms = m === '-' ? 280 : 110; key.classList.add('answer'); Sound.tone(420, ms / 1000, { v: .2 }); await new Promise(r => setTimeout(r, ms)); key.classList.remove('answer'); await new Promise(r => setTimeout(r, 100)); } await new Promise(r => setTimeout(r, 220)); } };
  let down = 0, code = '', text = '', wait = 0, hum = null; const draw = () => { out.textContent = `${text}${code ? ` ${code.replaceAll('.', '•').replaceAll('-', '–')}` : ''}` || ' '; };
  const on = () => { if (down) return; down = performance.now(); clearTimeout(wait); key.classList.add('down'); if (Sound.on) { const o = Sound.ac.createOscillator(), v = Sound.ac.createGain(); o.frequency.value = 620; v.gain.value = .2; o.connect(v).connect(Sound.out); o.start(); hum = o; } };
  const off = () => { if (!down) return; code += performance.now() - down < 210 ? '.' : '-'; down = 0; key.classList.remove('down'); hum?.stop(); hum = null; draw(); wait = setTimeout(() => { text = (text + (table[code] || '?')).slice(-14); code = ''; draw(); if (text.endsWith('SOS')) { Log.done('sos'); text = ''; setTimeout(() => { answer('OK'); out.textContent = 'Coastguard: OK'; }, 500); } else if (/(HI|HELLO)$/.test(text)) { text = ''; setTimeout(() => { answer('HI'); out.textContent = 'Someone: HI'; }, 500); } }, 650); };
  key.addEventListener('pointerdown', e => { e.preventDefault(); key.focus({ preventScroll: true }); key.setPointerCapture(e.pointerId); on(); }); for (const k of ['pointerup', 'pointercancel']) key.addEventListener(k, off); key.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) on(); } }); key.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); off(); } }); key.addEventListener('blur', off); key.addEventListener('contextmenu', e => e.preventDefault());
  const cork = $('#corkText'); $('#cork').addEventListener('submit', e => { e.preventDefault(); if (!cork.value.trim()) { tell($('#corkSay'), 'An empty bottle is just litter. Write something first.', 'bad'); cork.focus(); return; } Bottle.throw(); Sound.hiss(.6, { f: 700, v: .4, at: 1 }); tell($('#corkSay'), 'Away it goes. Opening your mail app with the message in it.'); setTimeout(() => post('A message in a bottle', cork.value), 1300); });
}

/* The tide tank. A real wave equation on a grid: each cell is pulled towards the average of its neighbours. */
const Tank = {
  W: 150, H: 84, STONES: 60, SINK: .34, TIME: 15, STORMS: [['Storm one', 'The swell comes straight in.', 0, 15, 1], ['Storm two', 'The wind has gone round, so it comes in at a slant.', .55, 13, 2.4], ['Storm three', 'Long, slow and heavy. These bend round corners.', -.4, 22, 1.15]],
  BOATS: [[128, 16], [138, 29], [126, 42], [139, 55], [129, 68]],
  make() { const n = Tank.W * Tank.H, g = { u: new Float32Array(n), v: new Float32Array(n), a: new Float32Array(n), wall: new Uint8Array(n), t: 0, rough: Tank.BOATS.map(() => 0), sunk: Tank.BOATS.map(() => false) }; for (let y = 0; y < Tank.H; y++) for (let x = 104; x < 109; x++) if (y < 18 + (x * 7 % 3) || y > 65 - (x * 5 % 3)) g.wall[y * Tank.W + x] = 1; return g; },
  /* wall: 1 is coast, 2 is a stone somebody placed */
  step(g, storm, dt = 1 / 60) {
    const { W, H } = Tank, { u, v, a, wall } = g, [, , slant, long, amp] = Tank.STORMS[storm], w = TAU / long * .52; g.t++;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (wall[i]) continue; const c = u[i], n = (wall[i - 1] ? c : u[i - 1]) + (wall[i + 1] ? c : u[i + 1]) + (wall[i - W] ? c : u[i - W]) + (wall[i + W] ? c : u[i + W]) - 4 * c; a[i] = n * .27; }
    for (let i = 0; i < u.length; i++) { v[i] = (v[i] + a[i]) * .9985; u[i] += v[i]; }
    /* the open sea drives one side; the far shores soak waves up instead of bouncing them */
    const up = Math.min(1, g.t / 120); for (let y = 0; y < H; y++) { const i = y * W + 1; u[i] = Math.sin(g.t * w - y * slant * TAU / long) * amp * up; u[i - 1] = u[i]; v[i] = 0; }
    for (let k = 0; k < 7; k++) { const f = 1 - (7 - k) * .022; for (let y = 0; y < H; y++) { const i = y * W + W - 1 - k; v[i] *= f; u[i] *= f; } for (let x = 0; x < W; x++) { v[k * W + x] *= f; v[(H - 1 - k) * W + x] *= f; } }
    Tank.BOATS.forEach(([x, y], n) => { if (g.sunk[n]) return; const h = Math.abs(u[y * W + x]); g.rough[n] = Math.max(h, g.rough[n] - dt * .25); if (g.t > 60 && h > Tank.SINK) g.sunk[n] = true; });
  },
  /* a ship needs five clear cells side by side, and keeps well off the walls if it can. Returns its way in, or null */
  way(g) {
    const { W, H } = Tank, close = new Uint8Array(W * H), cost = new Int32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), queue = [], out = [];
    for (let i = 0; i < close.length; i++) if (g.wall[i]) { const x = i % W, y = i / W | 0; for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) { const p = x + a, q = y + b, d = Math.max(Math.abs(a), Math.abs(b)); if (p >= 0 && p < W && q >= 0 && q < H) close[q * W + p] = Math.max(close[q * W + p], 9 - d); } }
    const go = (i, c, back) => { if (close[i] > 6 || c >= cost[i]) return; cost[i] = c; from[i] = back; (queue[c] ||= []).push(i); }, first = 42 * W + 4; go(first, 0, first);
    for (let c = 0; c < queue.length; c++) for (const i of queue[c] || []) { if (cost[i] !== c) continue; const x = i % W, y = i / W | 0; if (x === 119) { for (let k = i; ; k = from[k]) { out.unshift([k % W, k / W | 0]); if (from[k] === k) return out; } } for (const [k, ok] of [[i + 1, x < W - 2], [i - 1, x > 2], [i + W, y < H - 3], [i - W, y > 2]]) if (ok) go(k, c + 1 + close[k] * 2, i); }
    return null;
  },
  run(stones, storm) { const g = Tank.make(); for (const [x, y] of stones) g.wall[y * Tank.W + x] ||= 2; while (g.t < Tank.TIME * 60) Tank.step(g, storm); return { saved: g.sunk.filter(q => !q).length, open: !!Tank.way(g), rough: g.rough }; }
};
{
  const { W, H } = Tank, cv = $('#tank'), say = $('#tankSay'), go = $('#tankGo'), lift = $('#tankLift'), wipe = $('#tankWipe'), SC = 3, IW = W * SC, IH = H * SC, off = make('canvas', { width: IW, height: IH }), oc = off.getContext('2d'), img = oc.createImageData(IW, IH), pix = new Uint32Array(img.data.buffer), hex = q => { const n = parseInt(q.slice(1), 16); return 255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16; }, BAND = ['#0b1b20', '#12343b', '#1f5a5e', '#3d8583', '#8fc4b8', '#eef4ea'].map(hex);
  let g = Tank.make(), storm = 0, on = false, took = false, cur = null, path = null, ship = 0, carry = 0; const shape = rng('stones'), size = Array.from({ length: W * H }, () => .75 + shape() * .5), count = () => g.wall.reduce((n, v) => n + (v === 2), 0), rate = () => { $('#tankLeft').textContent = `${Tank.STONES - count()} stones left`; };
  const fresh = () => { const old = g.wall; g = Tank.make(); old.forEach((v, i) => { if (v === 2) g.wall[i] = 2; }); path = null; ship = 0; }, place = (x, y, off0) => { if (x < 3 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (off0) { if (g.wall[i] === 2) g.wall[i] = 0; } else if (!g.wall[i]) { if (count() >= Tank.STONES) { tell(say, 'No stones left. Lift some and use them somewhere better.', 'bad'); return; } if (Tank.BOATS.some(([a, b]) => Math.hypot(a - x, b - y) < 5)) return; g.wall[i] = 2; Sound.tone(150 + Math.random() * 60, .08, { v: .25 }); } rate(); };
  const line = (a, b, off0) => { const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1); for (let i = 0; i <= n; i++) { const x = Math.round(mix(a.x, b.x, i / n)), y = Math.round(mix(a.y, b.y, i / n)); if (off0) for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) place(x + p, y + q, true); else place(x, y); } };
  const s = stage(cv, (c, w, h, t, dt) => {
    const z = w / W, z2 = h / H; if (on || !calm) { carry = Math.min(4, carry + dt * 60); while (carry >= 1) { carry--; if (on) { Tank.step(g, storm); if (g.t >= Tank.TIME * 60) { end(); break; } } else for (let i = 0; i < g.u.length; i++) { g.u[i] *= .965; g.v[i] = 0; } } }
    for (let y = 0; y < IH; y++) { const fy = Math.min(H - 1.001, y / SC), y0 = fy | 0, ky = fy - y0; for (let x = 0; x < IW; x++) { const fx = Math.min(W - 1.001, x / SC), x0 = fx | 0, kx = fx - x0, i = y0 * W + x0, v = (g.u[i] * (1 - kx) + g.u[i + 1] * kx) * (1 - ky) + (g.u[i + W] * (1 - kx) + g.u[i + W + 1] * kx) * ky + Math.sin(x * .05 + Math.sin(y * .11) * 1.4 + t * .9) * Math.sin(y * .19 - x * .021 + t * .4) * .135; pix[y * IW + x] = BAND[v < -.45 ? 0 : v < -.1 ? 1 : v < .1 ? 2 : v < .34 ? 3 : v < .75 ? 4 : 5]; } }
    oc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(off, 0, 0, w, h);
    c.fillStyle = '#eef4ea'; for (const p of [0, 1]) for (let i = 0; i < g.wall.length; i++) { const k = g.wall[i]; if (!k) continue; const x = (i % W + .5) * z, y = ((i / W | 0) + .5) * z2, r = z * (k === 1 ? 1.15 : 1.05) * size[i]; c.fillStyle = p ? k === 1 ? '#0b1b20' : '#12282e' : '#eef4ea'; c.beginPath(); c.arc(x, y, p ? r : r + 2.6, 0, TAU); c.fill(); if (p && k === 2) { c.fillStyle = '#7d9a94'; c.beginPath(); c.arc(x - r * .25, y - r * .3, r * .32, 0, TAU); c.fill(); } }
    Tank.BOATS.forEach(([x, y], n) => { const i = y * W + x, tilt = clamp((g.u[i + 2] - g.u[i - 2]) * 1.6, -.8, .8), q = Math.max(.7, w / 900) * 1.05, lost = g.sunk[n]; c.save(); c.translate((x + .5) * z, (y + .5) * z2 - g.u[i] * 9 * q); c.rotate(lost ? 2.6 : tilt); c.scale(q, q); c.fillStyle = lost ? '#e8452c' : '#eef4ea'; c.strokeStyle = '#0b1b20'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-17, 0); c.lineTo(17, 0); c.lineTo(11, 10); c.lineTo(-12, 10); c.closePath(); c.fill(); c.stroke(); if (!lost) { c.fillStyle = '#ffd35a'; c.beginPath(); c.moveTo(0, -3); c.lineTo(0, -25); c.lineTo(14, -5); c.closePath(); c.fill(); c.stroke(); } c.restore(); if (on && !lost) { c.fillStyle = '#0b1b20'; c.fillRect((x + .5) * z - 19, (y + .5) * z2 + 15, 38, 7); c.fillStyle = g.rough[n] > Tank.SINK * .7 ? '#e8452c' : '#ffd35a'; c.fillRect((x + .5) * z - 17, (y + .5) * z2 + 17, 34 * clamp(g.rough[n] / Tank.SINK), 3); } });
    if (path) { ship = calm ? 1 : Math.min(1, ship + dt * .32); const near = [-4, -2, 0, 2, 4].map(o => path[clamp((ship * (path.length - 1) | 0) + o, 0, path.length - 1)]), a = [0, 1].map(o => near.reduce((n, q) => n + q[o], 0) / 5); c.save(); c.translate((a[0] + .5) * z, (a[1] + .5) * z2); const q = Math.max(.7, w / 900); c.scale(q, q); c.fillStyle = '#ffd35a'; c.strokeStyle = '#0b1b20'; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 0); c.lineTo(30, 0); c.lineTo(20, 14); c.lineTo(-22, 14); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e8452c'; c.fillRect(-14, -16, 14, 15); c.strokeRect(-14, -16, 14, 15); c.restore(); }
    if (on) { c.fillStyle = '#eef4ea'; c.fillRect(0, h - 9, w, 9); c.fillStyle = '#e8452c'; c.fillRect(0, h - 9, w * g.t / (Tank.TIME * 60), 9); } if (cur && document.activeElement === cv) { c.strokeStyle = '#ffd35a'; c.lineWidth = 4; c.strokeRect((cur.x - 1) * z, (cur.y - 1) * z2, z * 3, z2 * 3); }
  });
  const end = () => {
    on = false; if (calm) s.live = false; go.disabled = false; const saved = g.sunk.filter(q => !q).length, way = Tank.way(g), [name] = Tank.STORMS[storm]; path = way;
    if (saved === 5 && way) { Sound.good(); const last = storm === 2; if (last) Log.done('tank'); tell(say, last ? 'All three storms, all five boats, and the supply ship still got in. That is rate limiting: the door stays open, but nothing comes through it at full force.' : `${name} is over. All five boats are fine and the supply ship is coming in. ${Tank.STORMS[storm + 1][1]}`, 'good'); storm = last ? 0 : storm + 1; go.textContent = last ? 'Start again from storm one' : `Raise ${Tank.STORMS[storm][0].toLowerCase()}`; }
    else if (saved === 5) { Sound.bad(); tell(say, 'Every boat is safe, and your own supply ship is stuck outside. A wall with no door is an outage you made yourself. Leave a gap.', 'bad'); go.textContent = 'Try that storm again'; } else { Sound.bad(); tell(say, `${5 - saved} of 5 boats went over.${count() < 12 ? ' Draw some stones between the sea and the boats.' : ' Narrow the gap, move it away from the boats, or put a second wall behind it.'}`, 'bad'); go.textContent = 'Try that storm again'; }
  };
  const start = () => { if (on) return; fresh(); on = s.live = true; carry = 0; go.disabled = true; tell(say, `${Tank.STORMS[storm][0]}. ${Tank.STORMS[storm][1]}`); Sound.hiss(9, { f: 300, to: 160, type: 'lowpass', v: .5 }); horn(130, .3); s.redraw(); };
  const cell = p => ({ x: clamp(p.x / s.w * W | 0, 0, W - 1), y: clamp(p.y / s.h * H | 0, 0, H - 1) }), busy = () => { if (on) tell(say, 'Too late to build now. Hold on to something.', 'bad'); return on; }; let from = null, lifting = false;
  drag(cv, { down: p => { if (busy()) return false; path = null; from = cell(p); lifting = took || g.wall[from.y * W + from.x] === 2; line(from, from, lifting); s.redraw(); }, move: p => { const q = cell(p); line(from, q, lifting); from = q; s.redraw(); }, up: () => { from = null; } });
  cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; cur ||= { x: 100, y: 30 }; if (d) { e.preventDefault(); cur = { x: clamp(cur.x + d[0], 3, W - 1), y: clamp(cur.y + d[1], 0, H - 1) }; if (e.shiftKey && !busy()) place(cur.x, cur.y, took); } if ((e.key === 'Enter' || e.key === ' ') && !busy()) { e.preventDefault(); place(cur.x, cur.y, g.wall[cur.y * W + cur.x] === 2); } s.redraw(); });
  cv.addEventListener('focus', () => s.redraw()); cv.addEventListener('blur', () => s.redraw()); go.addEventListener('click', start); lift.addEventListener('click', () => { took = !took; lift.setAttribute('aria-pressed', took); }); wipe.addEventListener('click', () => { if (busy()) return; g.wall = Tank.make().wall; path = null; rate(); tell(say, 'All the stones are back on the quay.'); s.redraw(); });
  rate(); globalThis.TankUI = { get g() { return g; }, get on() { return on; }, get storm() { return storm; }, line, start, s };
}
