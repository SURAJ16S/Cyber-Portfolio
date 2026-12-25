/* Everything breakable is real geometry: cut into shards once, then thrown, grabbed and mended. */
'use strict';
document.documentElement.classList.add('live'); $$('.js').forEach(e => { e.hidden = false; });
const Ticket = Quest('museum', 'Museum ticket', [
  ['vase', 'You mended the big vase by hand', 'Break the big vase, then drag every piece back yourself'],
  ['five', 'You broke five exhibits', 'Break five exhibits in the gallery'],
  ['bugs', 'You caught all eight bugs', 'Turn off the lights and catch what crawls'],
  ['sheet', 'You pulled the sheet', 'Pull hard on the sheet over the untitled piece'],
  ['pot', 'You threw a pot and fired it', 'Make something on the potter\'s wheel'],
  ['bench', 'You mended the bench vase', 'Match every crack to its repair'],
  ['fake', 'You restored the forgery', 'Find the five changes in the forgery'],
  ['hang', 'You straightened every frame', 'Somebody hung the permanent collection crooked']
], 'Member for life. Nothing here is unbroken, and that\'s the point');
Sound.bed = () => { const id = setInterval(() => { Sound.hiss(.02, { f: 3200, v: .12 }); }, 1000), stop = Sound.hiss(0, { f: 160, type: 'lowpass', v: .05 }); return () => { clearInterval(id); stop(); }; };
const crash = (big = 1) => { for (let i = 0; i < 9; i++) { Sound.hiss(.09 + Math.random() * .2, { f: 2600 + Math.random() * 5000, q: 4, v: .5 * big, at: i * .035 }); Sound.tone(1700 + Math.random() * 3200, .12, { v: .06 * big, at: i * .05 }); } }, clink = () => { Sound.tone(2300 + Math.random() * 900, .25, { v: .12 }); };
const canvas2x = (W, H) => { const cv = make('canvas', { width: W * 2, height: H * 2 }), c = cv.getContext('2d'); c.scale(2, 2); return [cv, c]; };
const paintVase = () => {
  const W = 340, H = 460, [art, a] = canvas2x(W, H);
  const outline = c => { c.beginPath(); c.moveTo(118, 20); c.lineTo(222, 20); c.bezierCurveTo(226, 44, 200, 52, 204, 92); c.bezierCurveTo(214, 142, 318, 160, 312, 262); c.bezierCurveTo(306, 350, 232, 384, 228, 440); c.lineTo(112, 440); c.bezierCurveTo(108, 384, 34, 350, 28, 262); c.bezierCurveTo(22, 160, 126, 142, 136, 92); c.bezierCurveTo(140, 52, 114, 44, 118, 20); c.closePath(); };
  outline(a); a.save(); a.clip(); a.fillStyle = '#f7f9ff'; a.fillRect(0, 0, W, H);
  a.strokeStyle = a.fillStyle = '#2346b0'; a.lineWidth = 7; for (const y of [34, 88, 100, 400, 424]) { a.beginPath(); a.moveTo(0, y); a.quadraticCurveTo(170, y + 14, W, y); a.stroke(); }
  /* painted flowers and leaves */
  const flower = (x, y, r, n) => { for (let i = 0; i < n; i++) { const q = i / n * TAU; a.save(); a.translate(x, y); a.rotate(q); a.beginPath(); a.ellipse(r * .66, 0, r * .46, r * .24, 0, 0, TAU); a.fill(); a.restore(); } a.save(); a.fillStyle = '#f7f9ff'; a.beginPath(); a.arc(x, y, r * .3, 0, TAU); a.fill(); a.restore(); a.beginPath(); a.arc(x, y, r * .17, 0, TAU); a.fill(); };
  a.lineWidth = 5; a.lineCap = 'round'; a.beginPath(); a.moveTo(40, 330); a.bezierCurveTo(90, 270, 60, 210, 130, 190); a.moveTo(300, 330); a.bezierCurveTo(250, 270, 280, 210, 210, 190); a.moveTo(170, 300); a.quadraticCurveTo(170, 350, 170, 392); a.stroke();
  for (const [x, y, q] of [[74, 262, .6], [58, 296, 2.6], [268, 262, 2.5], [284, 296, .5], [152, 344, 2.5], [188, 356, .6], [104, 200, 5.6], [236, 200, 3.8]]) { a.save(); a.translate(x, y); a.rotate(q); a.beginPath(); a.moveTo(0, 0); a.quadraticCurveTo(16, -16, 38, 0); a.quadraticCurveTo(16, 16, 0, 0); a.fill(); a.restore(); }
  flower(170, 252, 62, 10); flower(78, 356, 25, 7); flower(262, 356, 25, 7); flower(170, 148, 22, 7);
  a.fillStyle = '#23111a1f'; a.beginPath(); a.moveTo(W, 0); a.lineTo(240, 0); a.bezierCurveTo(210, 90, 300, 200, 262, 290); a.bezierCurveTo(240, 350, 196, 380, 196, H); a.lineTo(W, H); a.fill();
  a.fillStyle = '#ffffffb8'; a.beginPath(); a.ellipse(82, 214, 11, 42, .55, 0, TAU); a.fill(); a.restore();
  return { art, W, H, outline };
};
const Shatter = ({ art, W, H, outline }, seed, count, line = 1) => {
  const rnd = rng(seed), alpha = art.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W * 2, H * 2).data, solid = (x, y) => x > 0 && y > 0 && x < W && y < H && alpha[((y * 2 | 0) * W * 2 + (x * 2 | 0)) * 4 + 3] > 40;
  /* every shard is the area nearest to one random point */
  const pts = []; for (let n = 0; pts.length < count && n < 9000; n++) { const p = [rnd() * W, rnd() * H]; if (solid(...p) && pts.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > Math.sqrt(W * H / count) * .55)) pts.push(p); }
  const shards = pts.map((p, i) => { let poly = [[-9, -9], [W + 9, -9], [W + 9, H + 9], [-9, H + 9]];
    for (const q of pts) { if (q === p) continue; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = q[0] - p[0], ny = q[1] - p[1], side = v => (v[0] - mx) * nx + (v[1] - my) * ny, out = []; poly.forEach((v, k) => { const w = poly[(k + 1) % poly.length], s1 = side(v), s2 = side(w); if (s1 <= 0) out.push(v); if (s1 * s2 < 0) { const f = s1 / (s1 - s2); out.push([v[0] + (w[0] - v[0]) * f, v[1] + (w[1] - v[1]) * f]); } }); poly = out; }
    return { i, poly, cx: p[0], cy: p[1], x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, lift: 30, home: true, seam: 1 }; });
  const [gold, gc] = canvas2x(W, H); gc.lineJoin = 'round'; for (const [w, col] of [[8, '#9a6508'], [5.5, '#f2c14e'], [1.6, '#fff0bd']]) { gc.strokeStyle = col; gc.lineWidth = w * line; for (const s of shards) { gc.beginPath(); s.poly.forEach(v => gc.lineTo(...v)); gc.closePath(); gc.stroke(); } } gc.globalCompositeOperation = 'destination-in'; gc.setTransform(1, 0, 0, 1, 0, 0); gc.drawImage(art, 0, 0);
  const draw = (c, held) => { for (const s of [...shards].sort((p, q) => (p === held) - (q === held) || q.home - p.home)) { c.save(); c.translate(s.cx + s.x, s.cy + s.y); c.rotate(s.r); c.translate(-s.cx, -s.cy); c.beginPath(); s.poly.forEach(v => c.lineTo(...v)); c.closePath(); c.clip(); c.drawImage(art, 0, 0, W, H); if (s.seam > .01) { c.globalAlpha = s.seam; c.drawImage(gold, 0, 0, W, H); } c.restore(); } };
  /* pieces that belong are pulled home; loose ones fall, slide and stay where they land */
  const step = (dt, floor, push, held, left = -1e4, right = 1e4) => { for (const s of shards) {
    if (s === held) { s.r = mix(s.r, 0, 1 - Math.exp(-dt * 8)); s.seam = 0; continue; }
    if (s.home) { const k = 1 - Math.exp(-dt * 7); s.vx = s.vy = 0; let tx = 0, ty = 0; if (push) { const dx = s.cx - push.x, dy = s.cy - push.y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / (W * .55)) * W * .07; tx = dx / d * f; ty = dy / d * f; } s.x = mix(s.x, tx, k); s.y = mix(s.y, ty, k); s.r = mix(s.r, 0, k); s.seam = mix(s.seam, !it.fresh && Math.hypot(s.x - tx, s.y - ty) < 6 ? 1 : 0, 1 - Math.exp(-dt * 3)); }
    else { s.seam = 0; s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; if (s.cy + s.y > floor - s.lift) { s.y = floor - s.lift - s.cy; if (s.vy > 260) clink(); s.vy *= -.32; s.vx *= .6; s.vr *= .5; if (Math.abs(s.vy) < 60) s.vy = s.vx = s.vr = 0; } if (s.cx + s.x < left + 14) { s.x = left + 14 - s.cx; s.vx *= -.5; } if (s.cx + s.x > right - 14) { s.x = right - 14 - s.cx; s.vx *= -.5; } } } };
  const smash = at => shards.forEach(s => { it.fresh = false; s.home = false; s.lift = Math.sqrt(W * H / count) * (.26 + rnd() * .2); const dx = s.cx - (at?.x ?? W / 2), dy = s.cy - (at?.y ?? H * .6), d = Math.hypot(dx, dy) || 1, f = (260 + rnd() * 330) * W / 340; s.vx = dx / d * f; s.vy = dy / d * f * .6 - 210 * W / 340; s.vr = (rnd() - .5) * 9; });
  const settle = (floor = H * .96) => { for (let i = 0; i < 260; i++) step(.03, floor); };
  /* which shard is under this point? The top one, or the closest if a finger just missed */
  const hit = p => { let near = null, best = Math.sqrt(W * H / count) * .6; for (const s of shards.slice().reverse()) { if (s.home) continue; const dx = p.x - s.cx - s.x, dy = p.y - s.cy - s.y, x = Math.cos(-s.r) * dx - Math.sin(-s.r) * dy + s.cx, y = Math.sin(-s.r) * dx + Math.cos(-s.r) * dy + s.cy, inside = s.poly.every((v, k) => { const w = s.poly[(k + 1) % s.poly.length]; return (w[0] - v[0]) * (y - v[1]) - (w[1] - v[1]) * (x - v[0]) >= -1; }); if (inside && solid(x, y)) return s; const d = Math.hypot(dx, dy); if (d < best) { best = d; near = s; } } return near; };
  const ghost = c => { outline?.(c); c.stroke(); };
  /* fresh: never broken yet, so no gold */
  const it = { W, H, shards, ghost, solid, draw, step, smash, settle, hit, fresh: false }; return it;
};
/* Puts a breakable thing on a canvas. place() says where it stands. */
const Breakable = (cv, get, place, { before, broke, whole } = {}) => {
  let held = null, push = null, broken = false, byHand = 0, s; const local = p => { const q = place(s.w, s.h); return { x: (p.x - q.x) / q.z, y: (p.y - q.y) / q.z }; };
  const smash = at => { const v = get(); if (!v || broken) return; broken = true; byHand = 0; v.smash(at); if (calm) { const q = place(s.w, s.h); v.settle((q.floor - q.y) / q.z); } s.live = true; cv.style.touchAction = 'none'; crash(); broke?.(); s.redraw(); };
  const mend = () => { const v = get(); if (!v || !broken) return; v.shards.forEach(q => { q.home = true; }); held = null; s.redraw(); };
  s = stage(cv, (c, w, h, t, dt) => {
    c.clearRect(0, 0, w, h); const v = get(), p = place(w, h); before?.(c, w, h, t, p); if (!v) return;
    if (!calm || broken) v.step(dt, (p.floor - p.y) / p.z, !broken && !calm ? push : null, held, -p.x / p.z, (w - p.x) / p.z);
    c.save(); c.translate(p.x, p.y); c.scale(p.z, p.z); if (broken && v.ghost && p.ghost) { c.strokeStyle = p.ghost; c.lineWidth = 3; c.setLineDash([3, 11]); c.lineCap = 'round'; v.ghost(c); c.setLineDash([]); } v.draw(c, held); c.restore();
    if (broken && v.shards.every(q => q.home && Math.hypot(q.x, q.y) < 2)) { broken = false; s.live = false; cv.style.touchAction = ''; Sound.good(); whole?.(byHand === v.shards.length); }
  });
  drag(cv, { down: p => { const v = get(), q = v && local(p); if (!v || !broken) return; held = v.hit(q); if (!held) return; v.shards.push(...v.shards.splice(v.shards.indexOf(held), 1)); clink(); },
    move: (p, d) => { if (!held) return; const z = place(s.w, s.h).z; held.x += d.x / z; held.y += d.y / z; },
    up: (p, v, tap) => { if (!held) { if (tap && !broken) { const q = local(p), o = get(); if (o && (o.solid(q.x, q.y) || o.shards.some(a => Math.hypot(a.cx - q.x, a.cy - q.y) < 26))) smash(q); } return; } const o = get(), z = place(s.w, s.h).z, snap = o.W * .13; if (Math.hypot(held.x, held.y) < snap) { held.home = true; byHand++; clink(); Sound.tone(880, .3, { v: .08 }); } else { held.vx = clamp(v.x / z, -1400, 1400); held.vy = clamp(v.y / z, -1400, 1400); held.vr = v.x / z / 260; } held = null; } });
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') push = local(where(e, cv)); }); cv.addEventListener('pointerleave', () => { push = null; });
  return { smash, mend, stage: s, get broken() { return broken; } };
};
{
  const cv = $('#vase'), v = Shatter(paintVase(), 'hero', 13), btn = $('#drop');
  const at = (w, h) => { const small = w < 760, seen = small ? h : Math.min(h, innerHeight - 46), z = small ? w / 560 : Math.min(seen / 640, w / 1200); return { z, x: w * (small ? .5 : .77) - 170 * z, y: small ? h - 556 * z : seen * .47 - 230 * z, floor: small ? h - 14 : seen - 70, top: small ? h - 46 : seen - 104, ghost: '#ffffff55' }; };
  const b = Breakable(cv, () => v, at, {
    before: (c, w, h, t, { x, y, z, top }) => { const px = x + 170 * z, py = y + 439 * z; c.fillStyle = '#6d1029'; c.beginPath(); if (w < 760) c.rect(0, top, w, h - top); else c.ellipse(px, top + 46, Math.min(330 * z, w - px + 60), 42 * z, 0, 0, TAU); c.fill(); c.fillStyle = '#fbf3ee'; c.fillRect(px - 128 * z, py, 256 * z, 20 * z); c.fillStyle = '#f0ded6'; c.fillRect(px - 108 * z, py + 20 * z, 216 * z, h); c.fillStyle = '#d9bfb5'; c.fillRect(px + 48 * z, py + 20 * z, 60 * z, h);
      if (!calm) for (let i = 0; i < 26; i++) { const a = (i * .137 + t * .012) % 1, yy = ((i * .311 - t * .02) % 1 + 1) % 1; c.fillStyle = `rgba(255,220,150,${.25 * Math.sin(t + i) ** 2})`; c.beginPath(); c.arc(w * (.5 + a * .5), yy * h, 2, 0, TAU); c.fill(); } },
    broke: () => { btn.textContent = 'Mend it for me'; }, whole: hand => { btn.textContent = 'Drop the vase'; if (hand) Ticket.done('vase'); }
  });
  btn.hidden = false; btn.addEventListener('click', () => b.broken ? b.mend() : b.smash()); globalThis.Hero = { v, b, at };
}
/* every exhibit breaks */
{
  const smashed = new Set(); globalThis.Walls = $$('.wall').map((wall, n) => {
    const show = $('.show', wall), svg = $('svg', show), copy = svg.cloneNode(true), cv = make('canvas'); let v = null; $$('.gold', copy).forEach(g => g.remove()); copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', 600); copy.setAttribute('height', 540);
    cv.setAttribute('aria-hidden', 'true'); show.append(cv);
    const place = () => { const a = svg.getBoundingClientRect(), b = cv.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, z: a.width / 300, floor: b.height - (innerWidth > 760 ? 26 : 8) }; };
    const hit = make('button', { type: 'button', textContent: 'Break it' }), row = make('p', { className: 'touch' }, hit);
    const b = Breakable(cv, () => v, place, { broke: () => { hit.textContent = 'Mend it'; smashed.add(n); if (smashed.size === 5) Ticket.done('five'); }, whole: () => { hit.textContent = 'Break it'; } });
    hit.addEventListener('click', () => b.broken ? b.mend() : b.smash()); $('.links', wall).before(row);
    const img = new Image(); img.onload = () => { const [art, c] = canvas2x(300, 270); c.drawImage(img, 0, 0, 300, 270); v = Shatter({ art, W: 300, H: 270 }, wall.id, 9, .6); b.stage.redraw(); }; img.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    return { b, get v() { return v; } };
  });
  /* the audio guide uses a voice already on the visitor's device, so nothing leaves it */
  if ('speechSynthesis' in window) { let done = false; const voices = () => { const voice = speechSynthesis.getVoices().find(v => v.localService && v.lang.startsWith('en')); if (!voice || done) return; done = true; $$('.wall').forEach(w => { const b = make('button', { type: 'button', textContent: 'Audio guide' }); b.setAttribute('aria-pressed', 'false'); $('.touch', w).append(b); b.addEventListener('click', () => { const was = b.getAttribute('aria-pressed') === 'true'; speechSynthesis.cancel(); if (was) return; const u = new SpeechSynthesisUtterance(['h3', '.what', '.kind + .what + p'].map(q => $(`.plaque ${q}`, w).textContent).join('. ')); u.voice = voice; u.rate = .95; u.onend = u.onerror = () => b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', 'true'); speechSynthesis.speak(u); }); }); }; voices(); speechSynthesis.addEventListener?.('voiceschanged', voices); }
}
/* lights out */
{
  const BUGS = [['Off-by-one', 'It counted the fence posts, not the gaps.'], ['Race condition', 'It was here before you looked. Or after.'], ['Null pointer', 'It pointed at nothing, very confidently.'], ['Integer overflow', 'It grew until it was suddenly tiny.'], ['Use after free', 'It moved into a room somebody had just left.'], ['Memory leak', 'It never put anything back.'], ['Dangling DNS record', 'It lived in a subdomain everyone forgot.'], ['Typo', 'It was a single missing letter all along.']];
  const hall = $('#hall'), g = $('#gallery'), walls = $$('.wall'), btn = $('#lights'), say = $('#nightSay'); let left = BUGS.length, mouse = null, timer = 0;
  const bugs = BUGS.map(([name, line], i) => { const b = make('button', { type: 'button', className: 'bug', ariaLabel: `Bug ${i + 1}` }); b.innerHTML = `<svg viewBox="0 0 60 60"><g class="body"><path stroke="#23111a" stroke-width="4" d="M16 26L4 18M14 34H2M17 42L6 50M44 26l12-8M46 34h12M43 42l11 8"/><ellipse cx="30" cy="36" rx="17" ry="20" fill="${['#e3a02c', '#d6314a', '#2546a8', '#1f6b4f'][i % 4]}"/><path stroke="#23111a" stroke-width="3" d="M30 18v38"/><g fill="#23111a"><circle cx="21" cy="34" r="3.4"/><circle cx="39" cy="34" r="3.4"/><circle cx="23" cy="46" r="3"/><circle cx="37" cy="46" r="3"/></g><circle cx="30" cy="16" r="10" fill="#23111a"/></g><g class="eyes" fill="#fff36b"><circle cx="26" cy="14" r="3.4"/><circle cx="35" cy="14" r="3.4"/></g></svg>`;
    b.addEventListener('click', () => { if (b.classList.contains('got')) return; b.classList.add('got'); left--; Sound.hiss(.12, { f: 1800, v: .6 }); tell(say, `${name}. ${line} ${left ? `${left} to go.` : 'That was the last one. Lights back on.'}`); if (!left) { Ticket.done('bugs'); toggle(); } }); walls[i + 1].append(b); return b; });
  const scuttle = () => { for (const b of bugs) { const w = b.parentElement; b.style.left = `${8 + Math.random() * 80}%`; b.style.top = `${8 + Math.random() * 66}%`; b.style.rotate = `${Math.random() * 360}deg`; } setTimeout(shine, 700); };
  const shine = () => { if (!hall.classList.contains('dark')) return; const r = hall.getBoundingClientRect(), p = mouse || { x: innerWidth / 2, y: r.top + r.height * .45 }; $('.night').style.setProperty('--mx', `${p.x - r.left}px`); $('.night').style.setProperty('--my', `${p.y - r.top}px`); for (const b of bugs) { const q = b.getBoundingClientRect(); b.classList.toggle('lit', Math.hypot(q.left + 28 - p.x, q.top + 28 - p.y) < 190); } };
  const toggle = () => { const on = hall.classList.toggle('dark'); btn.setAttribute('aria-pressed', on); btn.textContent = on ? 'Turn the lights on' : 'Turn off the lights'; Sound.hiss(.05, { f: 2600, v: .6 }); clearInterval(timer); if (on) { if (!left) { left = bugs.length; bugs.forEach(b => b.classList.remove('got')); } tell(say, `Your torch follows you. ${left} bugs are out on the walls.`); scuttle(); if (!calm) timer = setInterval(scuttle, 3400); shine(); } };
  btn.addEventListener('click', toggle); addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse = { x: e.clientX, y: e.clientY }; shine(); } }, { passive: true }); g.addEventListener('scroll', shine, { passive: true }); addEventListener('scroll', shine, { passive: true });
}
/* the sheet: a real cloth, hung over something that breathes */
{
  const cv = $('#cloth'), NX = 30, NY = 20; let pts = null, held = null, box = '', tug = 0, s;
  const crown = (u, t) => { const lump = Math.exp(-(((u - .5) / .17) ** 2)) * .34 + Math.exp(-(((u - .27) / .09) ** 2)) * .16 + Math.exp(-(((u - .74) / .07) ** 2)) * .22; return lump * (1 + (calm ? 0 : Math.max(0, Math.sin(t * .7)) ** 8 * .09 * Math.sin(t * 19))); };
  const lay = (w, h) => { const small = w < 760, W = small ? w * .9 : w * .5, x0 = small ? w * .05 : w * .07, floor = small ? h * .56 : h - 60, top = small ? h * .24 : h * .46, amp = small ? h * .42 : h * .9; return { W, x0, floor, y: (u, t) => top - crown(u, t) * amp }; };
  const hang = (w, h) => { const o = lay(w, h); pts = Array.from({ length: NX * NY }, (_, k) => { const i = k % NX, j = k / NX | 0, u = i / (NX - 1), x = o.x0 + u * o.W, y = o.y(u, 0) + j * (o.floor + 30 - o.y(u, 0)) / (NY - 1); return { x, y, px: x, py: y, u, j, len: (o.floor + 30 - o.y(u, 0)) / (NY - 1) }; }); };
  s = stage(cv, (c, w, h, t, dt) => {
    if (box !== `${w}${h}`) { box = `${w}${h}`; hang(w, h); } const o = lay(w, h), gapx = o.W / (NX - 1); c.clearRect(0, 0, w, h); c.fillStyle = '#120c22'; c.fillRect(0, o.floor, w, h);
    /* what's underneath */
    c.fillStyle = '#0a0616'; c.beginPath(); c.moveTo(o.x0 + 12, o.floor); for (let i = 0; i <= 40; i++) c.lineTo(o.x0 + 12 + i / 40 * (o.W - 24), o.y(i / 40, t) + 8); c.lineTo(o.x0 + o.W - 12, o.floor); c.fill(); c.fillStyle = '#f2c14e'; c.font = `italic 600 ${Math.max(20, o.W * .05)}px "Bodoni Moda",serif`; c.textAlign = 'center'; c.fillText('Nice try.', o.x0 + o.W / 2, o.floor - 40);
    if (!calm || held) for (const p of pts) { if (!p.j) { p.x = o.x0 + p.u * o.W; p.y = o.y(p.u, t); continue; } const vx = (p.x - p.px) * .97, vy = (p.y - p.py) * .97; p.px = p.x; p.py = p.y; p.x += vx + Math.sin(t * 1.3 + p.u * 9 + p.j * .3) * .03; p.y += vy + 1100 * dt * dt; }
    if (held) { const reach = 60; for (const p of pts) { if (!p.j) continue; const d = Math.hypot(p.x - held.x, p.y - held.y); if (p === held.p || d < reach * .4) { p.x += (held.x - p.x) * .5; p.y += (held.y - p.y) * .5; } } }
    if (!calm || held) for (let n = 0; n < 5; n++) for (let k = 0; k < pts.length; k++) { const p = pts[k], fix = (q, L, tight) => { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (!tight && d < L) return; const f = (d - L) / d * .5, a = !p.j, b = !q.j; if (a && b) return; if (!a) { p.x += dx * f * (b ? 2 : 1); p.y += dy * f * (b ? 2 : 1); } if (!b) { q.x -= dx * f * (a ? 2 : 1); q.y -= dy * f * (a ? 2 : 1); } }; if (k % NX < NX - 1) fix(pts[k + 1], gapx * 1.06, false); if (p.j < NY - 1) fix(pts[k + NX], p.len, true); if (p.y > o.floor + 24) p.y = o.floor + 24; }
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = pts[j * NX + i], b = pts[j * NX + i + 1], d = pts[(j + 1) * NX + i], e = pts[(j + 1) * NX + i + 1], fold = Math.sin(a.u * 58 + Math.sin(a.u * 17) * 3 + a.j * .05) * .5 + (b.y - a.y) / gapx * .55 + (b.x - a.x) / gapx - 1, l = clamp(.46 + fold * .28); c.fillStyle = j === NY - 2 ? `rgb(${mix(150, 255, l) | 0},${mix(95, 214, l) | 0},${mix(20, 110, l) | 0})` : `rgb(${mix(88, 236, l) | 0},${mix(10, 62, l) | 0},${mix(40, 92, l) | 0})`; c.strokeStyle = c.fillStyle; c.lineWidth = 1; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(e.x, e.y); c.lineTo(d.x, d.y); c.closePath(); c.fill(); c.stroke(); }
  });
  drag(cv, { down: p => { if (!pts) return false; const near = pts.filter(q => q.j).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (Math.hypot(near.x - p.x, near.y - p.y) > 60) return false; held = { p: near, x: p.x, y: p.y }; tug = 0; s.live = true; Sound.hiss(.3, { f: 700, v: .2 }); }, move: p => { if (!held) return; tug = Math.max(tug, Math.hypot(p.x - held.p.x, p.y - held.p.y)); held.x = p.x; held.y = p.y; }, up: (p, v) => { held = null; s.live = false; Sound.hiss(.4, { f: 900, to: 200, v: .25 }); if (tug > 24 || Math.hypot(v.x, v.y) > 200) Ticket.done('sheet'); } });
}
/* the gallery plan */
{
  const g = $('#gallery'), walls = $$('.wall', g), links = $$('#plan a');
  links.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); const w = walls[i]; g.scrollTo({ left: w.offsetLeft - g.offsetLeft - (g.clientWidth - w.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); }));
  const look = () => { const mid = g.scrollLeft + g.clientWidth / 2, end = g.scrollLeft < 8 ? 0 : g.scrollLeft > g.scrollWidth - g.clientWidth - 8 ? walls.length - 1 : walls.findIndex(w => w.offsetLeft - g.offsetLeft + w.offsetWidth > mid); links.forEach((a, i) => { a.classList.toggle('here', i === end); if (i === end) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); };
  g.addEventListener('scroll', look, { passive: true }); look(); arrive(walls);
}
/* mending */
const Repair = {
  PAIRS: [['SQL glued together from user input', 'Send values as query parameters'], ['Comments shown on the page as raw HTML', 'Escape output for where it lands'], ['Change id=41 to id=42, read someone else\'s bill', 'Check who owns the record, every time'], ['Passwords stored as plain MD5', 'Hash with Argon2 and a salt'], ['Token accepted with algorithm: none', 'Pin the algorithm on the server'], ['The server fetches any URL you give it', 'Allow only a list of known hosts'], ['Upload accepts invoice.pdf.php', 'Rename files and store them outside the web folder'], ['Ten thousand login tries, no slowdown', 'Rate-limit and lock out'], ['API key committed to the repository', 'Revoke it, then use a secret store'], ['A form any other site can submit', 'Add an anti-CSRF token']],
  deal: (rand = Math.random) => Repair.PAIRS.map(p => [rand(), p]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(([, p]) => p)
};
{
  const cv = $('#mend'), say = $('#mendSay'), left = $('#cracks'), right = $('#glue'); let v, pairs, chosen, fixed, slips, s, round = 0;
  const show = () => { if (calm) v.settle(450); s?.redraw(); };
  const start = () => {
    v = Shatter(paintVase(), `bench${round++}`, 18); v.smash(); v.settle(450); pairs = Repair.deal(); chosen = null; fixed = 0; slips = 0;
    const fill = (box, k) => box.replaceChildren(...pairs.map((p, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => { const b = make('button', { type: 'button', textContent: pairs[i][k] }); b.setAttribute('aria-pressed', 'false'); b.dataset.pair = i; b.addEventListener('click', () => tap(k, b)); return b; }));
    fill(left, 0); fill(right, 1); tell(say, 'Pick a crack to start, then the repair that fixes it.'); show();
  };
  const tap = (side, b) => {
    if (!chosen || chosen.side === side) { chosen?.b.setAttribute('aria-pressed', 'false'); chosen = { side, b }; b.setAttribute('aria-pressed', 'true'); tell(say, side ? 'Good glue. Which crack is it for?' : 'Now, what would mend that?'); return; }
    const other = chosen.b, i = +b.dataset.pair; other.setAttribute('aria-pressed', 'false'); chosen = null;
    if (other.dataset.pair === b.dataset.pair) { b.disabled = other.disabled = true; v.shards.filter(x => x.i % 6 === i).forEach(x => { x.home = true; }); clink(); if (++fixed === 6) Ticket.done('bench'); tell(say, fixed === 6 ? `The vase stands again${slips ? '' : ', and you never slipped'}. Fixing a flaw properly leaves it stronger than it was, and a record of where it broke.` : `That holds. ${6 - fixed} ${fixed === 5 ? 'crack' : 'cracks'} left.`, 'good'); }
    else { slips++; const lose = [...new Set(v.shards.filter(x => x.home).map(x => x.i % 6))].pop(); if (lose !== undefined) { v.shards.filter(x => x.i % 6 === lose).forEach(x => { x.home = false; x.vy = -260; x.vx = (Math.random() - .5) * 300; x.vr = 4; x.lift = 30; }); crash(.4); fixed--; $$('button', left).concat($$('button', right)).filter(x => +x.dataset.pair === lose).forEach(x => { x.disabled = false; }); } tell(say, `That doesn't hold.${lose !== undefined ? ' A mended piece fell off again.' : ''} Try another repair for "${(side ? other : b).textContent}".`, 'bad'); }
    show();
  };
  s = stage(cv, (c, w, h, t, dt) => { c.clearRect(0, 0, w, h); const z = Math.min((h - 40) / v.H, w / 470); if (!calm) v.step(dt, 450); c.fillStyle = '#f2dcd6'; c.fillRect(0, h - 22, w, 22); c.save(); c.translate(w / 2 - v.W * z / 2, h - 20 - v.H * .965 * z); c.scale(z, z); c.strokeStyle = '#d9a99e'; c.lineWidth = 3; c.setLineDash([3, 11]); c.lineCap = 'round'; v.ghost(c); c.setLineDash([]); v.draw(c); c.restore(); });
  $('#smash').addEventListener('click', start); start();
  globalThis.Bench = { get v() { return v; }, get pairs() { return pairs; }, get fixed() { return fixed; } };
}

/* the forgery: two paintings built from the same list of shapes, with five changed */
{
  const COL = ['#c92a45', '#2546a8', '#e3a02c', '#1f6b4f', '#23111a', '#e8788a', '#6a2a72'], A = $('#real'), B = $('#fake'), say = $('#forgeSay'); let real, fake, diff, misses, cur = { x: 50, y: 52 }, keys = false, a, b;
  const paint = (c, w, h, list) => { const z = w / 100; c.fillStyle = '#efe3cf'; c.fillRect(0, 0, w, h); for (const q of list) { if (q.gone) continue; c.save(); c.translate(q.x * z, q.y * z); c.rotate(q.r); c.scale(z, z); c.fillStyle = c.strokeStyle = COL[q.c]; c.lineWidth = 1.6; const k = q.s; c.beginPath(); if (q.t === 0) { c.arc(0, 0, k * .55, 0, TAU); c.fill(); } else if (q.t === 1) c.fillRect(-k * .8, -k * .22, k * 1.6, k * .44); else if (q.t === 2) { c.moveTo(0, -k * .7); c.lineTo(k * .65, k * .5); c.lineTo(-k * .65, k * .5); c.fill(); } else if (q.t === 3) { c.arc(0, 0, k * .6, 0, Math.PI); c.fill(); } else if (q.t === 4) { c.arc(0, 0, k * .5, 0, TAU); c.stroke(); } else for (let i = -2; i <= 2; i++) c.fillRect(-k * .6, i * k * .2, k * 1.2, k * .07); c.restore(); } };
  const hash = async list => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(list))))].map(x => x.toString(16).padStart(2, '0')).join('');
  const prints = async () => { if (!globalThis.crypto?.subtle) return; const [x, y] = [await hash(real), await hash(fake)]; $('#realHash').textContent = x; $('#fakeHash').replaceChildren(...[...y].map((ch, i) => ch === x[i] ? ch : make('i', { textContent: ch }))); };
  const start = () => {
    real = []; for (let n = 0; real.length < 22 && n < 4000; n++) { const q = { t: Math.random() * 6 | 0, x: 8 + Math.random() * 84 | 0, y: 8 + Math.random() * 88 | 0, s: 7 + Math.random() * (real.length < 5 ? 20 : 9) | 0, r: +(Math.random() * 3.1).toFixed(2), c: Math.random() * 7 | 0 }; if (real.every(o => Math.hypot(o.x - q.x, o.y - q.y) > 13)) real.push(q); }
    fake = real.map(q => ({ ...q })); diff = real.map((_, i) => [Math.random(), i]).sort((p, q) => p[0] - q[0]).slice(0, 5).map(p => p[1]); misses = 0;
    diff.forEach((i, n) => { const q = fake[i]; if (n === 0) q.c = (q.c + 1 + Math.random() * 5 | 0) % 7; else if (n === 1) q.s = Math.round(q.s * 1.55); else if (n === 2) q.t = (q.t + 1 + Math.random() * 4 | 0) % 6; else if (n === 3) { q.x += q.x > 50 ? -6 : 6; q.y += q.y > 50 ? -4 : 4; } else q.gone = 1; }); tell(say, 'Five changes. You can be wrong four times.'); prints(); a?.redraw(); b?.redraw();
  };
  const look = p => { if (!diff.length || misses > 3) return; const i = diff.map(k => [Math.min(Math.hypot(real[k].x - p.x, real[k].y - p.y), Math.hypot(fake[k].x - p.x, fake[k].y - p.y)) - real[k].s * .4, k]).sort((q, r) => q[0] - r[0])[0]; if (i[0] < 5) { fake[i[1]] = { ...real[i[1]] }; diff = diff.filter(k => k !== i[1]); clink(); if (!diff.length) { Ticket.done('fake'); tell(say, 'Restored. The two fingerprints match in all 64 places, so the paintings are identical. That\'s how you check a download, too.', 'good'); } else tell(say, `Restored one. The fingerprint changed completely, and still doesn't match. ${diff.length} left.`, 'good'); prints(); } else { misses++; Sound.bad(); if (misses > 3) { tell(say, `Your brush is worn out. The last ${diff.length === 1 ? 'change is' : `${diff.length} changes are`} ringed.`, 'bad'); } else tell(say, `Nothing wrong there. ${4 - misses} ${misses === 3 ? 'mistake' : 'mistakes'} left.`, 'bad'); } b.redraw(); };
  start(); a = stage(A, (c, w, h) => paint(c, w, h, real)); b = stage(B, (c, w, h) => { paint(c, w, h, fake); const z = w / 100; if (misses > 3) for (const k of diff) { c.strokeStyle = '#d6314a'; c.lineWidth = 5; c.beginPath(); c.arc(real[k].x * z, real[k].y * z, 9 * z, 0, TAU); c.stroke(); } if (keys) { c.strokeStyle = '#23111a'; c.lineWidth = 3; c.beginPath(); c.arc(cur.x * z, cur.y * z, 4 * z, 0, TAU); c.stroke(); } });
  B.addEventListener('click', e => { if (!e.detail) return; keys = false; const p = where(e, B); look({ x: p.x / b.w * 100, y: p.y / b.w * 100 }); });
  B.addEventListener('keydown', e => { const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (d) { e.preventDefault(); keys = true; cur = { x: clamp(cur.x + d[0], 2, 98), y: clamp(cur.y + d[1], 2, 102) }; b.redraw(); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) { keys = true; look(cur); } } });
  $('#forgeNew').addEventListener('click', start); globalThis.Forge = { get real() { return real; }, get fake() { return fake; }, get diff() { return diff; }, look };
}
/* type that notices you, crooked frames, and the postcard */
{
  const names = $$('.tray b'), base = names.map(b => +getComputedStyle(b).fontWeight);
  if (!calm) $('#tools').addEventListener('pointermove', e => names.forEach((b, i) => { const r = b.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, (e.clientY - r.top - r.height / 2) * 1.6); b.style.fontWeight = Math.round(mix(900, base[i], clamp(d / 420))); }));
  const frames = $$('.frame'); frames.forEach(f => { const n = make('button', { type: 'button', className: 'nail', ariaLabel: 'Straighten this frame' }); f.append(n); f.addEventListener('click', e => { if (e.target.closest('a')) return; if (f.classList.toggle('straight')) Sound.tone(300, .12, { v: .2, type: 'triangle' }); if (frames.every(x => x.classList.contains('straight'))) Ticket.done('hang'); }); });
  const form = $('#card'), text = $('#cardText'); form.addEventListener('submit', e => { e.preventDefault(); if (!text.value.trim()) { tell($('#cardSay'), 'Write something on the back first.', 'bad'); text.focus(); return; } form.classList.add('posted'); Sound.tone(110, .2, { v: .5 }); tell($('#cardSay'), 'Stamped. Opening your mail app with the message in it.'); setTimeout(() => post('A postcard from the museum', text.value), 500); });
}

/* The potter's wheel. The clay keeps its volume: squeeze it in and it has to go up. */
{
  const N = 64, VOL = 88 * 88 * 128, cv = $('#clay'), done = $('#fired'), say = $('#claySay'), btn = { shape: $('#clShape'), glaze: $('#clGlaze'), fire: $('#clFire'), again: $('#clAgain') }, GLAZE = [['Cobalt', '#2546a8'], ['Madder', '#a3244a'], ['Celadon', '#8fb79a'], ['Honey', '#d9932b'], ['White', '#fbf3ee']], BARE = '#b9674a';
  let r = Array(N).fill(88), coat = Array(N).fill(''), mode = 'shape', tint = 0, hand = null, stress = 0, spin = 0, row = 40, keyed = false, tall = 128, heat = 0, v = null, b = null;
  const height = () => VOL / (r.reduce((n, q) => n + q * q, 0) / N), smooth = () => { r = r.map((q, i) => (r[Math.max(0, i - 1)] + q * 6 + r[Math.min(N - 1, i + 1)]) / 8); };
  const push = (i, to, dt) => { const was = r[i]; r = r.map((q, j) => { const k = Math.exp(-(((i - j) / 6) ** 2)); return clamp(q + (to - q) * k * Math.min(1, dt * 5) * (j < 3 ? .35 : 1), 13, 150); }); smooth(); return Math.abs(r[i] - was); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = q => clamp(Math.round(q * k), 0, 255); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  /* one thin slice at a time, bottom to top, so the rim is drawn last */
  const paint = (c, cx, base, h, wob = 0, turn = 0, shine = false) => {
    const dy = h / N; for (let i = 0; i < N; i++) { const a = r[i], x = cx + Math.sin(i * .09 + turn) * wob * i / N, y = base - i * dy, col = coat[i] || BARE, k = 1 + Math.sin(i * 1.7) * (shine ? .02 : .05), q = c.createLinearGradient(x - a, 0, x + a, 0); q.addColorStop(0, shade(col, .58 * k)); q.addColorStop(.3, shade(col, 1.08 * k)); q.addColorStop(.62, shade(col, .9 * k)); q.addColorStop(1, shade(col, .42 * k)); c.fillStyle = q; c.fillRect(x - a, y - dy - .8, a * 2, dy + 1.6); if (!i) { c.beginPath(); c.ellipse(x, y, a, a * .13, 0, 0, Math.PI); c.fill(); } }
    if (shine) { c.fillStyle = '#ffffffa8'; c.beginPath(); for (let i = 10; i < N - 8; i++) c.lineTo(cx - r[i] * .62, base - i * dy); for (let i = N - 9; i >= 10; i--) c.lineTo(cx - r[i] * .52, base - i * dy); c.fill(); }
    const a = r[N - 1], x = cx + Math.sin(N * .09 + turn) * wob, y = base - h, col = coat[N - 1] || BARE; c.fillStyle = shade(col, 1.18); c.beginPath(); c.ellipse(x, y, a, a * .2, 0, 0, TAU); c.fill(); c.fillStyle = shade(BARE, .36); c.beginPath(); c.ellipse(x, y + 1, Math.max(3, a - 9), Math.max(1.5, a * .2 - 3), 0, 0, TAU); c.fill();
  };
  const at = (w, h) => { const z = Math.min(h / 520, w / 420); return { z, cx: w / 2, base: h - 92 * z }; };
  const s = stage(cv, (c, w, h, t, dt) => {
    const { z, cx, base } = at(w, h); c.clearRect(0, 0, w, h); c.save(); c.translate(cx, base); c.scale(z, z); spin += dt * 9; let i = row;
    if (hand && mode === 'shape') { const y = (base - hand.y) / z; i = clamp(Math.round(y / tall * N), 0, N - 1); if (y < tall + 30 && y > -24) { push(i, clamp(Math.abs(hand.x - cx) / z, 13, 150), dt); if (Math.random() < .1) Sound.hiss(.12, { f: 420 + r[i] * 3, v: .12 }); } }
    if (hand && mode === 'glaze') { const y = (base - hand.y) / z; i = clamp(Math.round(y / tall * N), 0, N - 1); if (y < tall + 14 && y > -14) for (let k = -1; k < 2; k++) if (coat[i + k] !== undefined) coat[i + k] = GLAZE[tint][1]; }
    tall = calm ? height() : mix(tall, height(), 1 - Math.exp(-dt * 7)); const low = Math.min(...r.slice(0, 44)), over = Math.max(0, (height() - 330) / 70, (24 - low) / 14); stress = clamp(stress + (over > 0 && mode === 'shape' ? over * dt * .9 : -dt * .7));
    if (stress >= 1) { stress = 0; r = r.map((_, k) => 122 - (k / N) ** 2 * 44); coat.fill(''); hand = null; Sound.hiss(.5, { f: 260, to: 70, type: 'lowpass', v: .9 }); tell(say, 'It folded. Too thin at the bottom, or too tall for its waist. Every potter does this. Pull it back into shape.', 'bad'); tall = height() * 1.5; }
    c.fillStyle = '#5a3524'; c.beginPath(); c.ellipse(0, 26, 176, 34, 0, 0, TAU); c.fill(); c.fillStyle = '#7d4d35'; c.beginPath(); c.ellipse(0, 12, 176, 34, 0, 0, TAU); c.fill(); c.strokeStyle = '#94634a'; c.lineWidth = 2; for (const k of [150, 122]) { c.beginPath(); c.ellipse(0, 12, k, k * .19, 0, 0, TAU); c.stroke(); } c.fillStyle = '#e8b39a'; for (let k = 0; k < 5; k++) { const q = (calm ? 0 : spin) + k * 1.3; c.beginPath(); c.arc(Math.cos(q) * (134 + k * 7), 12 + Math.sin(q) * 26, 3, 0, TAU); c.fill(); }
    paint(c, 0, 14, tall, stress * 22, calm ? 0 : spin); if (!calm) { c.fillStyle = '#ffffff55'; for (let k = 0; k < 9; k++) { const q = k * 7 + 3, a = spin + k * 2.1; if (Math.sin(a) > .1) c.fillRect(Math.cos(a) * r[q] - 7 * Math.sin(a), 14 - q / N * tall, 14 * Math.sin(a), 2.5); } }
    if (heat > 0) { heat = Math.max(0, heat - dt * .55); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(255,${120 + Math.sin(t * 20) * 30 | 0},30,${Math.sin(Math.min(1, heat) * Math.PI) * .85})`; c.fillRect(-400, -700, 800, 900); c.globalCompositeOperation = 'source-over'; if (heat === 0) kiln(); } c.restore();
    if (keyed && document.activeElement === cv) { const y = base + 14 * z - row / N * tall * z; c.strokeStyle = '#2546a8'; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(cx - 170 * z, y); c.lineTo(cx + 170 * z, y); c.stroke(); c.setLineDash([]); }
    if (hand && mode === 'shape') { const side = hand.x < cx ? -1 : 1; c.fillStyle = '#e9b48c'; c.strokeStyle = '#23111a'; c.lineWidth = 2.5; for (const k of [-1, 1]) { c.save(); c.translate(cx + side * k * r[i] * z, hand.y); c.scale(side * k, 1); c.beginPath(); c.roundRect(2, -13, 62, 26, 13); c.fill(); c.stroke(); c.restore(); } }
  });
  /* once it is fired it is an exhibit like the others, so it can be dropped and mended too */
  const kiln = () => {
    const wide = Math.ceil(Math.max(...r)) + 8, W = wide * 2, H = Math.ceil(tall + 60), [art, a] = canvas2x(W, H), base = H - 30; paint(a, wide, base, tall, 0, 0, true); const outline = c => { c.beginPath(); for (let i = 0; i < N; i++) c.lineTo(wide - r[i], base - i / N * tall); c.lineTo(wide - r[N - 1], base - tall); c.lineTo(wide + r[N - 1], base - tall); for (let i = N - 1; i >= 0; i--) c.lineTo(wide + r[i], base - i / N * tall); c.closePath(); };
    v = Shatter({ art, W, H, outline }, `pot${Math.random()}`, 12); v.fresh = true; v.shards.forEach(q => { q.seam = 0; }); cv.hidden = true; done.hidden = false; mode = 'done'; b ||= Breakable(done, () => v, (w, h) => { const { z, cx, base: y } = at(w, h); return { z, x: cx - v.W / 2 * z, y: y + 14 * z - (v.H - 30) * z, floor: h - 34 * z, ghost: '#23111a66' }; }, { before: (c, w, h) => { const { z, cx, base: y } = at(w, h); c.fillStyle = '#fbf3ee'; c.fillRect(cx - 150 * z, y + 14 * z, 300 * z, 16 * z); c.fillStyle = '#e6d2c8'; c.fillRect(cx - 132 * z, y + 30 * z, 264 * z, h); }, broke: () => { btn.fire.textContent = 'Mend it for me'; tell(say, 'You made it, and you broke it. Now you know what the gold is for. Drag the pieces back.'); }, whole: () => { btn.fire.textContent = 'Drop it'; tell(say, 'Mended. It\'s worth more now than when it was perfect.', 'good'); } });
    b.stage.redraw(); btn.fire.disabled = false; btn.fire.textContent = 'Drop it'; Sound.good(); Ticket.done('pot'); const top = Math.max(...r), waist = Math.min(...r.slice(8)), name = tall > 270 ? 'A tall vase' : top > 125 ? 'A wide bowl' : waist < 36 ? 'A bottle' : 'A pot'; tell(say, `${name}, maker unknown, early this morning. It goes in the collection. Click it if you dare.`, 'good'); set();
  };
  const set = () => { btn.shape.setAttribute('aria-pressed', mode === 'shape'); btn.glaze.setAttribute('aria-pressed', mode === 'glaze'); btn.shape.disabled = btn.glaze.disabled = mode === 'done'; $('#clTints').hidden = mode !== 'glaze'; }, go = (m, text) => { mode = m; set(); tell(say, text); s.redraw(); };
  $('#clTints').append(...GLAZE.map(([n, col], i) => { const q = make('button', { type: 'button' }, make('i'), n); $('i', q).style.background = col; q.setAttribute('aria-pressed', !i); q.addEventListener('click', () => { tint = i; $$('#clTints button').forEach((o, k) => o.setAttribute('aria-pressed', k === i)); }); return q; }));
  btn.shape.addEventListener('click', () => go('shape', 'Hands on the clay. Push in to make it taller, pull out to make it wider.')); btn.glaze.addEventListener('click', () => go('glaze', 'Pick a glaze and hold it against the pot. The wheel paints the band for you.'));
  btn.fire.addEventListener('click', () => { if (mode === 'done') { if (b.broken) b.mend(); else b.smash(); return; } hand = null; stress = 0; mode = 'kiln'; btn.fire.disabled = true; tell(say, 'Into the kiln. Don\'t open the door.'); Sound.hiss(1.8, { f: 200, to: 700, type: 'lowpass', v: .6 }); if (calm) { tall = height(); kiln(); } else { heat = 1; s.redraw(); } });
  btn.again.addEventListener('click', () => { r = Array(N).fill(88); coat.fill(''); stress = heat = 0; tall = 128; cv.hidden = false; done.hidden = true; btn.fire.disabled = false; btn.fire.textContent = 'Fire it'; go('shape', 'Fresh clay, dead centre. That was the hard part, and it\'s done for you.'); });
  drag(cv, { down: p => { if (mode !== 'shape' && mode !== 'glaze') return false; hand = p; keyed = false; s.redraw(); if (calm) s.live = true; }, move: p => { if (hand) hand = p; }, up: () => { hand = null; if (calm) s.live = false; } });
  cv.addEventListener('keydown', e => { if (mode !== 'shape' && mode !== 'glaze') return; const up = { ArrowUp: 2, ArrowDown: -2 }[e.key], side = { ArrowLeft: -7, ArrowRight: 7 }[e.key]; if (!up && !side && e.key !== 'Enter') return; e.preventDefault(); keyed = true; if (up) row = clamp(row + up, 0, N - 1); if (side && mode === 'shape') push(row, r[row] + side * 2, .2); if (mode === 'glaze' && !side) for (let k = -1; k < 2; k++) if (coat[row + k] !== undefined && (e.key === 'Enter' || e.shiftKey)) coat[row + k] = GLAZE[tint][1]; s.redraw(); });
  set(); globalThis.Potter = { at, get r() { return r; }, get tall() { return tall; }, get coat() { return coat; }, get mode() { return mode; }, get b() { return b; }, get v() { return v; }, get stress() { return stress; } };
}
