/* A small 3D engine for technical models: flat shading, ink outlines, parts that come apart.
   The lab draws with it live, and tools/build.js uses it for the still pictures. */
'use strict';
const Solid = (() => {
  const INK = [13, 15, 28], EYE = 1100, LIGHT = [-.42, .74, .52];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const turn = ([x, y, z], [a, b, c]) => {
    let s = Math.sin(a), k = Math.cos(a); [y, z] = [y * k - z * s, y * s + z * k];
    s = Math.sin(b); k = Math.cos(b); [x, z] = [x * k + z * s, -x * s + z * k];
    s = Math.sin(c); k = Math.cos(c); return [x * k - y * s, x * s + y * k, z];
  };
  const normal = (v, f) => { for (let i = 1; i < f.length - 1; i++) { const n = cross(sub(v[f[i]], v[f[0]]), sub(v[f[i + 1]], v[f[0]])); if (Math.hypot(...n) > 1e-6) return unit(n); } return [0, 1, 0]; };
  /* each edge remembers the face on its other side, so outlines know where to go */
  const mesh = (v, f) => {
    const n = f.map(q => normal(v, q)), side = new Map(), key = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
    f.forEach((q, i) => q.forEach((a, k) => { const e = key(a, q[(k + 1) % q.length]); side.set(e, [...side.get(e) || [], i]); }));
    return { v, f, n, near: f.map((q, i) => q.map((a, k) => { const o = side.get(key(a, q[(k + 1) % q.length])).find(j => j !== i); return o === undefined ? [-1, true] : [o, dot(n[i], n[o]) < .62]; })) };
  };
  /* spin a profile around the upright axis. Points go from top to bottom: [radius, height] */
  const lathe = (prof, seg = 14) => {
    const v = [], rings = prof.map(([r, y]) => { const at = v.length; if (r < .01) { v.push([0, y, 0]); return () => at; } for (let k = 0; k < seg; k++) v.push([Math.cos(k / seg * 6.28319) * r, y, Math.sin(k / seg * 6.28319) * r]); return k => at + k % seg; }), f = [];
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) { const q = [...new Set([rings[i](k), rings[i](k + 1), rings[i + 1](k + 1), rings[i + 1](k)])]; if (q.length > 2) f.push(q); }
    return mesh(v, f);
  };
  const tube = (r, h, seg, r2 = r) => lathe([[0, h / 2], [r2, h / 2], [r, -h / 2], [0, -h / 2]], seg);
  const ball = (r, seg = 12, rows = 7) => lathe(Array.from({ length: rows + 1 }, (_, i) => [Math.sin(i / rows * Math.PI) * r, Math.cos(i / rows * Math.PI) * r]), seg);
  const ring = (R, r, h, seg = 20) => lathe([[r, h / 2], [R, h / 2], [R, -h / 2], [r, -h / 2], [r, h / 2]], seg);
  /* a flat outline, listed anticlockwise, given some thickness */
  const slab = (pts, d) => { const n = pts.length, v = [...pts.map(p => [p[0], p[1], d / 2]), ...pts.map(p => [p[0], p[1], -d / 2])]; return mesh(v, [pts.map((_, i) => i), pts.map((_, i) => 2 * n - 1 - i), ...pts.map((_, i) => [i, i + n, (i + 1) % n + n, (i + 1) % n])]); };
  const box = (w, h, d) => slab([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d);
  /* out is where the part goes when the model comes apart; turns is how fast it spins on its own axis */
  const part = (name, m, color, at = [0, 0, 0], out = [0, 0, 0], tilt = [0, 0, 0], turns = 0) => ({ name, m, color, at, out, tilt, turns });

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), memo = new Map();
  const shade = (hex, l) => { const step = l > .78 ? 3 : l > .3 ? 2 : l > -.15 ? 1 : 0, k = hex + step; if (!memo.has(k)) { const c = rgb(hex), [to, a] = [[INK, .5], [INK, .24], [c, 0], [[255, 255, 250], .34]][step]; memo.set(k, `#${c.map((q, i) => Math.round(q + (to[i] - q) * a).toString(16).padStart(2, '0')).join('')}`); } return memo.get(k); };
  /* o: yaw, pitch, base (how the model rests), zoom, x, y, apart 0 to 1, hot (which parts to light up), t */
  const faces = (parts, o) => {
    const list = [], base = o.base || [0, 0, 0], view = [o.pitch || 0, 0, 0], yaw = [0, o.yaw || 0, 0], a = o.apart || 0, eye = [0, 0, EYE];
    const go = p => turn(turn(turn(p, base), yaw), view);
    parts.forEach((p, i) => {
      if (p.hide) return; const spin = [0, p.turns * (o.t || 0), 0], own = q => turn(turn(q, spin), p.tilt), k = typeof a === 'function' ? a(i) : a;
      const v = p.m.v.map(q => { const w = own(q); return go([w[0] + p.at[0] + p.out[0] * k, w[1] + p.at[1] + p.out[1] * k, w[2] + p.at[2] + p.out[2] * k]); }), n = p.m.n.map(q => go(own(q)));
      const seen = p.m.f.map((f, j) => dot(n[j], sub(eye, v[f[0]])) > 0), flat = v.map(q => { const s = EYE / (EYE - q[2]) * o.zoom; return [o.x + q[0] * s, o.y - q[1] * s]; }), color = o.hot?.(p, i) ? '#7dffd0' : p.color;
      p.m.f.forEach((f, j) => { if (!seen[j]) return; list.push({ i, z: f.reduce((s, q) => s + v[q][2], 0) / f.length, p: f.map(q => flat[q]), fill: shade(color, dot(n[j], LIGHT)), ink: p.m.near[j].map(([q, hard]) => hard || !seen[q]) }); });
    });
    return list.sort((p, q) => p.z - q.z);
  };
  const draw = (c, list, line = 1.8) => {
    c.lineJoin = c.lineCap = 'round';
    for (const f of list) { c.beginPath(); for (const q of f.p) c.lineTo(q[0], q[1]); c.closePath(); c.fillStyle = c.strokeStyle = f.fill; c.lineWidth = 1; c.fill(); c.stroke(); c.strokeStyle = '#0d0f1c'; c.lineWidth = line; c.beginPath(); f.ink.forEach((on, k) => { if (!on) return; const a = f.p[k], b = f.p[(k + 1) % f.p.length]; c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }); c.stroke(); }
  };
  const pick = (list, x, y) => { for (let n = list.length - 1; n >= 0; n--) { const p = list[n].p; let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside; if (inside) return list[n].i; } return -1; };
  const svg = list => list.map(f => { const at = q => `${Math.round(q[0])} ${Math.round(q[1])}`, d = `M${f.p.map(at).join('L')}z`, ink = f.ink.map((on, k) => on ? `M${at(f.p[k])}L${at(f.p[(k + 1) % f.p.length])}` : '').join(''); return `<path fill="${f.fill}" stroke="${f.fill}" stroke-width="1" d="${d}"/>${ink ? `<path d="${ink}"/>` : ''}`; }).join('');
  return { lathe, tube, ball, ring, slab, box, part, faces, draw, pick, svg };
})();
