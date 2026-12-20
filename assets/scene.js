/* Everything that moves: the paper burglar, the scenes between floors, the living posters. */
'use strict';
const INK = '#2a0f2c', INK2 = '#43204a', NIGHT = '#190819', SUN = '#ffd23f', SUND = '#d9a91e',
  RED = '#f2472d', REDD = '#cf3019', PINK = '#ffdcd5', PINK2 = '#ffc4b8';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

/* One shared clock. It stops when nothing on screen needs it. */
const Ticker = {
  jobs: new Set(), id: 0, last: 0,
  add(f) {
    this.jobs.add(f);
    if (!this.id) { this.last = performance.now(); this.id = requestAnimationFrame(t => this.run(t)); }
  },
  remove(f) { this.jobs.delete(f); },
  run(t) {
    const dt = clamp((t - this.last) / 1000, 0, .05);
    this.last = t;
    this.jobs.forEach(f => f(dt, t));
    this.id = this.jobs.size ? requestAnimationFrame(n => this.run(n)) : 0;
  }
};
const SEEN = [];
function whenSeen(el, on, off) {
  const io = new IntersectionObserver(es => (es[es.length - 1].isIntersecting ? on : off)(), { rootMargin: '60px' });
  io.observe(el);
  SEEN.push(io);
}

/* ---------- the burglar: two-bone limbs solved from where hands and feet are planted ---------- */
function limb(ax, ay, bx, by, l1, l2, bend, toe = 0) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .01;
  const reach = l1 + l2 - .4;
  if (d > reach) { dx *= reach / d; dy *= reach / d; d = reach; }
  const t = Math.atan2(dy, dx) + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const n = v => v.toFixed(1);
  return `M${n(ax)} ${n(ay)}L${n(ax + Math.cos(t) * l1)} ${n(ay + Math.sin(t) * l1)}L${n(ax + dx)} ${n(ay + dy)}${toe ? `l${toe} 0` : ''}`;
}
/* Half the cycle the foot stays put on the floor, half it swings. So feet never slide. */
function stride(p) {
  const u = p - Math.floor(p);
  return u < .5 ? [.25 - u, 0] : [u - .75, Math.sin((u - .5) * TAU)];
}
function burglar(host) {
  const g = shape(host, 'g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const line = (stroke, w) => shape(g, 'path', { stroke, 'stroke-width': w });
  const farArm = line(INK2, 8), farLeg = line(INK2, 11), bag = shape(g, 'path', { fill: RED, stroke: 'none' });
  const torso = line(INK, 22), stripes = line(PINK, 3.4), nearLeg = line(INK, 12), head = shape(g, 'circle', { r: 12.5, fill: INK, stroke: 'none' });
  const brim = line(INK, 7), eye = line(SUN, 4.5), nearArm = line(INK, 8.5);
  const pose = ({ hip, neck, skull, feet, hands, look = 0, elbow = 1, knee = -1, toe = 6 }) => {
    farLeg.setAttribute('d', limb(...hip, ...feet[1], 24, 24, knee, toe));
    nearLeg.setAttribute('d', limb(...hip, ...feet[0], 24, 24, knee, toe));
    farArm.setAttribute('d', limb(...neck, ...hands[1], 18, 18, elbow));
    nearArm.setAttribute('d', limb(...neck, ...hands[0], 18, 18, elbow));
    torso.setAttribute('d', `M${hip}L${neck}`);
    const vx = neck[0] - hip[0], vy = neck[1] - hip[1], len = Math.hypot(vx, vy) || 1, nx = -vy / len, ny = vx / len;
    stripes.setAttribute('d', [.22, .55, .88].map(k => `M${hip[0] + vx * k - nx * 9} ${hip[1] + vy * k - ny * 9}l${nx * 18} ${ny * 18}`).join(''));
    const bx = hip[0] + vx * .55 - ny * 0 + vy / len * 17, by = hip[1] + vy * .55 - vx / len * 17, a = Math.atan2(vy, vx) * 180 / Math.PI + 90;
    bag.setAttribute('d', 'M-9-16h18l3 30h-24z');
    bag.setAttribute('transform', `translate(${bx} ${by}) rotate(${a})`);
    head.setAttribute('cx', skull[0]);
    head.setAttribute('cy', skull[1]);
    brim.setAttribute('d', `M${skull[0] - 11} ${skull[1] - 4}h24`);
    eye.setAttribute('d', `M${skull[0] + 3 + look} ${skull[1] + 1}h7`);
  };
  const place = (x, y, face = 1) => g.setAttribute('transform', `translate(${x.toFixed(1)} ${y}) scale(${face} 1)`);
  return {
    g, place,
    sneak(d, duck = 0) {
      const S = 84, p = d / S, a = stride(p), b = stride(p + .5), bob = Math.cos(p * TAU * 2) * 2.5;
      const hip = [-duck * 10, -42 + bob + duck * 17], neck = [hip[0] + 11 + duck * 17, hip[1] - 31 + duck * 15];
      const w = Math.sin(p * TAU) * 7;
      pose({ hip, neck, skull: [neck[0] + 7 + duck * 5, neck[1] - 13 + duck * 5], feet: [[a[0] * S, -a[1] * 20 - 3], [b[0] * S, -b[1] * 20 - 3]], hands: [[neck[0] + 25, neck[1] + 4 + w], [neck[0] + 22, neck[1] + 4 - w]] });
    },
    crawl(d) {
      const S = 52, p = d / S, a = stride(p), b = stride(p + .5), bob = Math.sin(p * TAU * 2) * 1.5;
      const hip = [-20, -25 + bob], neck = [17, -27 - bob];
      pose({ hip, neck, skull: [34, -34 - bob], feet: [[-38 + a[0] * S, -4 - a[1] * 5], [-38 + b[0] * S, -4 - b[1] * 5]], hands: [[26 + b[0] * S, -3 - b[1] * 8], [26 + a[0] * S, -3 - a[1] * 8]], toe: -5 });
    },
    hang(d) {
      const S = 72, p = d / S, a = stride(p), b = stride(p + .5), sway = Math.sin(p * TAU * 2 + .6) * 7;
      const neck = [0, 33], hip = [-5 - sway * .7, 66];
      pose({ hip, neck, skull: [17, 40], feet: [[hip[0] - 9 - sway, 110], [hip[0] + 9 - sway * 1.5, 101]], hands: [[a[0] * S, a[1] * 7], [b[0] * S, b[1] * 7]], elbow: -1 });
    },
    abseil(d) {
      const S = 40, p = d / S, a = stride(p), b = stride(p + .5);
      pose({ hip: [-25, 12], neck: [-34, -20], skull: [-38, -35], feet: [[18, 22 - a[0] * S], [18, 22 - b[0] * S]], hands: [[0, -26 - b[0] * S * .8], [0, -14 - a[0] * S * .5]], look: -1, toe: 0 });
    }
  };
}
function cat(host) {
  const g = shape(host, 'g', { stroke: INK, 'stroke-linecap': 'round', fill: 'none' });
  const legs = [0, 1, 2, 3].map(() => shape(g, 'path', { 'stroke-width': 6 }));
  shape(g, 'path', { stroke: 'none', fill: INK, d: 'M-27-32Q-29-20-20-18H18Q28-18 27-30L38-32Q46-36 42-48L41-58 34-51H27L21-58 20-44Q0-36-27-32z' });
  const tail = shape(g, 'path', { 'stroke-width': 6 });
  shape(g, 'path', { stroke: SUN, 'stroke-width': 3, d: 'M34-43h1M39-43h.5' });
  return {
    walk(x, y, face) {
      const d = face * x, S = 38, p = d / S;
      [[-18, 0], [20, .5], [-13, .5], [15, 0]].forEach(([hx, off], i) => {
        const s = stride(p + off);
        legs[i].setAttribute('d', `M${hx}-24L${hx + s[0] * S} ${-3 - s[1] * 6}`);
      });
      const w = Math.sin(p * 2) * 8;
      tail.setAttribute('d', `M-25-28Q${-44 - w}-30 ${-40 + w}-58`);
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y}) scale(${face} 1)`);
    }
  };
}

/* ---------- hero ---------- */
const Hero = (() => {
  const thief = burglar($('#climber'));
  let at = 0, goal = 0;
  const draw = () => { thief.abseil(at); thief.place(182, 300 + at); };
  const move = dt => {
    at += clamp(goal - at, -150 * dt, 150 * dt);
    draw();
    if (Math.abs(goal - at) < .3) { at = goal; draw(); Ticker.remove(move); }
  };
  /* Riso-style halftone: one path of dots that swell towards the horizon. */
  let dots = '';
  for (let r = 0; r < 24; r++) for (let c = 0; c < 28; c++) {
    const x = -212 + c * 16 + (r % 2) * 8, y = -40 + r * 11, k = (y + 40) / 252 * 6.4;
    if (Math.hypot(x, y) < 206 - k && k > .5) dots += `M${x - k} ${y}a${k} ${k} 0 1 0 ${k * 2} 0a${k} ${k} 0 1 0 ${-k * 2} 0`;
  }
  shape($('#sunDots'), 'path', { d: dots, fill: '#ff8266' });
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * TAU, b = a + TAU / 40;
    shape($('#sunRays'), 'path', { d: `M0 0L${Math.cos(a) * 900} ${Math.sin(a) * 900}L${Math.cos(b) * 900} ${Math.sin(b) * 900}z` });
  }
  [[40, 70, 9], [150, 36, 6], [330, 52, 8], [600, 60, 7], [700, 120, 10], [90, 190, 6], [20, 290, 8], [720, 210, 6], [160, 120, 7], [590, 130, 5], [285, 110, 5], [120, 330, 6], [60, 420, 8], [745, 40, 7], [390, 24, 5]].forEach(([x, y, r]) =>
    shape($('#stars'), 'path', { class: 'star', d: `M${x} ${y - r}l${r * .28} ${r * .72}L${x + r} ${y}l${-r * .72} ${r * .28}L${x} ${y + r}l${-r * .28} ${-r * .72}L${x - r} ${y}l${r * .72} ${-r * .28}z` }));
  let first = true;
  return {
    set(count, open) {
      goal = count * 98;
      if (first || calm) { at = goal; first = false; draw(); } else Ticker.add(move);
      $$('.star').forEach((s, i) => s.classList.toggle('out', i < count * 3));
      $('#sun').style.transform = `translate(205px,${open ? 230 : 300 + count * 46}px)`;
      $('#scene').classList.toggle('dawn', open);
    }
  };
})();
{
  const scene = $('#scene'), layers = $$('[data-depth]', scene);
  let tx = 0, ty = 0, x = 0, y = 0;
  const drift = dt => {
    const k = 1 - Math.exp(-dt * 5);
    x += (tx - x) * k;
    y += (ty - y) * k;
    const s = Math.min(scrollY, 1000);
    layers.forEach(l => l.setAttribute('transform', `translate(${(x * l.dataset.depth).toFixed(2)} ${(y * l.dataset.depth * .4 + s * l.dataset.depth * .0035).toFixed(2)})`));
  };
  if (!calm) {
    $('#roof').addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5) * -2; ty = (e.clientY / innerHeight - .5) * -2; });
    whenSeen(scene, () => { scene.classList.add('live'); Ticker.add(drift); }, () => { scene.classList.remove('live'); Ticker.remove(drift); });
  }
}

/* ---------- scenes between the floors, 1200 by 200, floor line at 172 ---------- */
const bg = (c, rest = '') => `<path fill="${c}" d="M-600 0h2400v200H-600z"/>${rest}`;
const every = (from, to, gap, f) => { let s = ''; for (let x = from, i = 0; x <= to; x += gap, i++) s += f(x, i); return s; };
const eyes = (a, b, y) => `<circle cx="${a}" cy="${y}" r="7.5" fill="#fff"/><circle cx="${b}" cy="${y}" r="7.5" fill="#fff"/><g class="pupil"><circle cx="${a}" cy="${y}" r="3.6" fill="${INK}"/><circle cx="${b}" cy="${y}" r="3.6" fill="${INK}"/></g>`;
const FACES = [
  `<path fill="${INK}" d="M8 108V84q32-18 64 0v24z"/><path fill="${PINK}" d="M22 34h36v34q-18 18-36 0z"/><path fill="${INK}" d="M18 40q0-26 22-26t22 26l-6-6H24z"/><path fill="${INK}" d="M20 64q10-10 20-3 10-7 20 3-12 8-20 2-8 6-20-2z"/>${eyes(32, 48, 47)}`,
  `<path fill="${RED}" d="M8 108V88q32-20 64 0v20z"/><circle cx="40" cy="16" r="11" fill="${INK}"/><path fill="${INK}" d="M16 78V44q0-24 24-24t24 24v34z"/><path fill="${PINK}" d="M24 42q16-12 32 0v24q-16 18-32 0z"/><path fill="${RED}" d="M33 69h14l-7 5z"/>${eyes(33, 47, 52)}`,
  `<path fill="${INK}" d="M14 108q-2-30 14-38l-8-46 16 12h10l14-12-6 46q16 8 14 38z"/><path stroke="${PINK}" stroke-width="2" d="M18 62l14 2M18 70l14-2M64 62l-14 2M64 70l-14-2"/><path fill="${RED}" d="M36 61h9l-4 5z"/>${eyes(32, 49, 50)}`,
  `<path fill="${INK2}" d="M10 108V86h60v22z"/><path fill="${INK}" d="M18 30h44v44H18zM38 18h4v12h-4zM28 74h24v12H28z"/><circle cx="40" cy="16" r="5" fill="${RED}"/><path fill="${SUN}" d="M28 62h24v5H28z"/>${eyes(31, 49, 47)}`,
  `<path fill="${INK2}" d="M6 108V84q34-18 68 0v24z"/><path fill="${SUN}" d="M8 84h18v6H8zM54 84h18v6H54z"/><path fill="${PINK}" d="M24 38h32v30q-16 18-32 0z"/><path fill="${INK}" d="M10 38q30-40 60 0-30-12-60 0z"/><path fill="${SUN}" d="M36 20h8v8h-8z"/><path fill="${PINK2}" d="M36 52h8v10h-8z"/>${eyes(32, 48, 47)}`
];
const flame = (x, w, h, c, i) => `<path class="flame f${i % 4}" fill="${c}" d="M${x - w} 204C${x - w * 1.2} ${200 - h * .4} ${x - w * .1} ${200 - h * .5} ${x - w * .15} ${200 - h}C${x + w * .3} ${200 - h * .75} ${x + w * 1.3} ${200 - h * .45} ${x + w} 204z"/>`;
const SLABS = {
  duct: {
    act: 'crawl', y: 166,
    art: bg(NIGHT, `<path fill="${INK2}" d="M-600 40h2400v148H-600z"/><path fill="${SUN}" d="M-600 58h2400v110H-600z"/><path fill="${SUND}" d="M-600 168h2400v8H-600z"/>`
      + every(-525, 1800, 150, x => `<path fill="${SUND}" d="M${x} 58h9v110h-9z"/><path fill="${INK}" d="M${x - 5} 40h19v18h-19zM${x - 5} 176h19v12h-19z"/>`)
      + `<circle cx="604" cy="112" r="50" fill="${INK}"/><g class="fan"><path fill="${RED}" d="M604 112q-8-40 22-42 14 16-22 42zM604 112q38-14 44 16-14 16-44-16zM604 112q12 38-18 44-18-12 18-44zM604 112q-38 10-44-18 14-18 44 18z"/></g><circle cx="604" cy="112" r="8" fill="${PINK}"/>`
      + every(80, 1200, 300, x => x === 680 ? '' : `<path fill="${INK}" d="M${x} 76h70v8h-70zM${x} 92h70v8h-70zM${x} 108h70v8h-70z"/>`)),
    extra: 'mouse'
  },
  hall: {
    act: 'sneak', y: 176,
    art: bg(RED, every(-600, 1800, 60, x => `<path fill="${REDD}" d="M${x} 0h22v140h-22z"/>`) + `<path fill="${INK}" d="M-600 138h2400v7H-600zM-600 176h2400v24H-600z"/><path fill="${REDD}" d="M-600 145h2400v31H-600z"/>`
      + every(-420, 1700, 204, (x, i) => `<g transform="translate(${x} 10)"><path fill="${NIGHT}" d="M8 8h98v122H8z"/><path fill="${SUN}" d="M0 0h98v122H0z"/><path fill="${i % 2 ? PINK2 : '#7a3a78'}" d="M9 9h80v104H9z"/><g transform="translate(9 5)">${FACES[i % 5]}</g></g>`))
  },
  lasers: {
    act: 'sneak', y: 178, zones: [[250, 440], [640, 900]],
    art: bg(PINK, every(-600, 1800, 80, (x, i) => `<path fill="${PINK2}" d="M${x} 0h40v178h-40z"/>`) + `<path fill="${INK}" d="M-600 178h2400v22H-600zM-600 0h2400v12H-600z"/>`
      + [[250, 440], [640, 900]].map(([a, b]) => `<path fill="${INK}" d="M${a - 14} 0h14v104h-14zM${b} 0h14v104h-14z"/><path class="beam" stroke="${RED}" stroke-width="5" d="M${a} 34H${b}M${a} 64H${b}M${a} 94H${b}"/>` + [34, 64, 94].map(y => `<circle cx="${a}" cy="${y}" r="7" fill="${SUN}"/><circle cx="${b}" cy="${y}" r="7" fill="${SUN}"/>`).join('')).join('')
      + `<path fill="${INK2}" d="M520 112h60v66h-60z"/><path fill="${INK}" d="M514 104h72v12h-72z"/><path fill="${SUN}" d="M538 104q-8-30 12-40 20 10 12 40z"/><path fill="${SUND}" d="M550 64q20 10 12 40h-12z"/>`)
  },
  firewall: {
    act: 'hang', y: 34,
    art: bg(SUN, `<path fill="${SUND}" d="M-600 0h2400v18H-600z"/>` + every(-560, 1800, 170, x => `<path fill="${INK}" d="M${x} 0h10v34h-10z"/>`)
      + `<path stroke="${INK}" stroke-width="7" d="M-600 34h2400"/><path stroke="${RED}" stroke-width="4" d="M-600 26h2400"/>`
      + every(-580, 1800, 62, (x, i) => flame(x, 44, 84 + i * 37 % 40, REDD, i)) + every(-560, 1800, 54, (x, i) => flame(x, 30, 56 + i * 23 % 30, RED, i + 1)) + every(-570, 1800, 66, (x, i) => flame(x, 17, 28 + i * 17 % 18, PINK, i + 2)))
  },
  lobby: {
    act: 'sneak', y: 178, extra: 'cat',
    art: bg(RED, every(-520, 1700, 250, (x, i) => `<path fill="${INK}" d="M${x - 8} 12h176v130H${x - 8}z"/><path fill="${PINK2}" d="M${x} 20h160v114H${x}z"/><path fill="${i % 2 ? '#ff8266' : SUN}" d="M${x} 134V84l36-26 34 22 40-34 50 40v48z"/><path fill="${INK}" d="M${x + 76} 20h8v114h-8z"/>`)
      + `<path fill="${INK}" d="M-600 178h2400v22H-600z"/><path fill="${REDD}" d="M-600 160h2400v18H-600z"/>`
      + every(-270, 1700, 500, x => `<path fill="${INK}" d="M${x - 20} 142h40l-7 36h-26z"/><path fill="${INK2}" d="M${x} 142q-50-20-44-70 30 14 44 70zM${x} 142q50-20 44-70-30 14-44 70z"/><path fill="${INK}" d="M${x} 142q-22-50 0-96 22 46 0 96z"/>`))
  },
  tunnel: {
    act: 'crawl', y: 168,
    art: bg(INK2, `<path fill="${INK}" d="M-600 0h2400v30q-300 22-600 4t-600 8-600-6-600 2z"/><path fill="${PINK}" d="M-600 108q75-14 150 0t150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0v62H-600z"/><path fill="${PINK2}" d="M-600 168h2400v10H-600z"/><path fill="${NIGHT}" d="M-600 178h2400v22H-600z"/>`
      + `<g fill="${SUN}"><path d="M84 36h52l6 6v50H84z"/><path fill="${REDD}" d="M96 36h30v17H96z"/><path fill="${SUN}" d="M116 39h6v11h-6z"/><path fill="${PINK}" d="M93 63h40v29H93z"/><path fill="${INK}" d="M98 70h30v3H98zM98 78h22v3H98z"/></g>`
      + `<path fill="none" stroke="${RED}" stroke-width="9" stroke-linecap="round" d="M440 60c-20-20 8-40 24-24s4 42-18 40-36-30-18-50 48-10 54 16"/>`
      + `<path fill="${PINK}" d="M700 46a9 9 0 1 1 12-10l50 14a9 9 0 1 1-4 16 9 9 0 1 1-10-8l-48-13a9 9 0 0 1 0 1z"/>`
      + `<path fill="${RED}" d="M960 22h76v54h-76z"/><path fill="${INK}" d="M968 30h60v38h-60z"/><path fill="none" stroke="${SUN}" stroke-width="4" d="M976 40l8 7-8 7M990 56h16"/>`
      + `<path fill="${PINK}" d="M262 36q0-18 20-18t20 18v10l-6 4v8h-28v-8l-6-4z"/><circle cx="275" cy="37" r="5" fill="${INK}"/><circle cx="290" cy="37" r="5" fill="${INK}"/>`)
  }
};
$$('.slab').forEach(box => {
  const def = SLABS[box.dataset.scene];
  box.innerHTML = `<svg viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice">${def.art}<g class="actors"></g></svg>`;
  const stage = $('.actors', box), pupils = $$('.pupil', box).map(p => ({ p, x: 0 }));
  const pet = def.extra === 'cat' ? cat(stage) : null;
  const mouse = def.extra === 'mouse' ? shape(stage, 'path', { fill: INK, d: 'M-15 0q0-13 14-13 2-7 8-4 0 4 3 6l9 8q0 3-6 3zM-14-3q-14 2-20-7 4 12 20 10z' }) : null;
  const who = burglar(stage);
  $$('.pupil', box).forEach((p, i) => { const b = p.getBBox(), m = p.parentNode.parentNode.transform?.baseVal.consolidate?.(); pupils[i].x = b.x + (m ? m.matrix.e : 0); });
  let x = null, petX = 0, face = 1;
  const range = () => { const half = box.clientWidth / box.clientHeight * 100; return [600 - half - 70, 600 + half + 70]; };
  const paint = () => {
    const duck = def.zones ? Math.max(...def.zones.map(([a, b]) => clamp(Math.min(x - a + 70, b - x + 60) / 55, 0, 1))) : 0;
    who[def.act](face * x, duck);
    who.place(x, def.y, face);
    pet?.walk(petX, def.y, face);
    mouse?.setAttribute('transform', `translate(${x + face * 130 + Math.sin(x / 40) * 22} ${def.y}) scale(${face} 1)`);
    pupils.forEach(o => { const d = x - o.x; o.p.setAttribute('transform', `translate(${clamp(d / 40, -3.6, 3.6).toFixed(1)} ${Math.abs(d) < 260 ? 2.4 : 0})`); });
  };
  const step = dt => {
    const r = box.getBoundingClientRect(), [a, b] = range();
    const goal = a + clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1) * (b - a);
    if (x === null) x = petX = goal;
    const v = (goal - x) * (1 - Math.exp(-dt * 6));
    if (Math.abs(v) > .25) face = Math.sign(v);
    x += v;
    petX += (x - face * 120 - petX) * (1 - Math.exp(-dt * 4));
    paint();
  };
  if (calm) { x = 600; petX = 470; paint(); return; }
  whenSeen(box, () => { box.classList.add('live'); Ticker.add(step); }, () => { box.classList.remove('live'); Ticker.remove(step); });
});

/* ---------- living posters ---------- */
{
  const alive = (id, tick, every = 0) => {
    const art = $(`${id} .art`);
    let timer = 0;
    if (calm) return;
    whenSeen(art, () => {
      art.classList.add('live');
      if (tick && !every) Ticker.add(tick);
      if (every && !timer) timer = setInterval(tick, every);
    }, () => {
      art.classList.remove('live');
      if (tick && !every) Ticker.remove(tick);
      clearInterval(timer);
      timer = 0;
    });
  };
  // Ultimacon: 25 tools feed one eye, and the eye watches you.
  for (let i = 0; i < 25; i++) {
    const a = i / 25 * TAU, at = r => `${(200 + Math.cos(a) * r).toFixed(1)} ${(200 + Math.sin(a) * r).toFixed(1)}`;
    shape($('#rays'), 'path', { d: `M${at(330)}L${at(60)}` });
    shape($('#pulses'), 'path', { d: `M${at(330)}L${at(60)}`, class: `p${i % 5}` });
  }
  const pupil = $('#pupil');
  let mx = 0, my = 0, ex = 0, ey = 0;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
  alive('#case-ultimacon', dt => {
    const r = pupil.ownerSVGElement.getBoundingClientRect(), dx = mx - r.left - r.width / 2, dy = my - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = 1 - Math.exp(-dt * 9);
    ex += (dx / d * Math.min(46, d / 8) - ex) * k;
    ey += (dy / d * Math.min(24, d / 12) - ey) * k;
    pupil.setAttribute('transform', `translate(${ex.toFixed(1)} ${ey.toFixed(1)})`);
  });
  alive('#case-arbiter');
  // Sartthi: a chariot wheel that rolls as you scroll.
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    shape($('#spokes'), 'path', { d: `M200 146L${200 + Math.cos(a) * 100} ${146 + Math.sin(a) * 100}` });
  }
  let spin = 0;
  alive('#case-sartthi', dt => { spin += (scrollY * .22 - spin) * (1 - Math.exp(-dt * 5)); $('#roller').setAttribute('transform', `rotate(${(spin % 360).toFixed(2)} 200 146)`); });
  alive('#case-botam');
  // Proxy rotator: every turn is a new face. Addresses are from the ranges reserved for examples.
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU;
    shape($('#masks'), 'circle', { cx: 200 + Math.cos(a) * 138, cy: 190 + Math.sin(a) * 138, r: 25, fill: i ? INK : SUN });
  }
  let turn = 0;
  const nets = ['203.0.113.', '198.51.100.', '192.0.2.'];
  alive('#case-ip', () => {
    turn++;
    $('#ring').style.transform = `rotate(${turn * 60}deg)`;
    $('#ipText').textContent = nets[turn % 3] + (7 + turn * 53 % 240);
    $('#mask').setAttribute('fill', [INK, RED, INK2][turn % 3]);
  }, 1700);
  // Port scanner: knock on thirty doors, three open.
  const PORTS = [21, 22, 23, 25, 53, 80, 110, 111, 135, 139, 143, 389, 443, 445, 465, 587, 993, 995, 1433, 1521, 2049, 3000, 3306, 3389, 5432, 5900, 6379, 8000, 8080, 9200];
  const doors = PORTS.map((n, i) => {
    const x = 14 + i % 6 * 64, y = 12 + Math.floor(i / 6) * 78, g = shape($('#doors'), 'g', { class: 'door' });
    shape(g, 'path', { class: 'lightbox', d: `M${x} ${y}h50v66h-50z` });
    const t = shape(g, 'text', { x: x + 27, y: y + 40, 'text-anchor': 'middle' });
    t.textContent = n;
    const leaf = shape(g, 'g', { class: 'leaf' });
    leaf.style.transformOrigin = `${x}px ${y}px`;
    shape(leaf, 'path', { d: `M${x} ${y}h50v66h-50z` });
    shape(leaf, 'circle', { cx: x + 41, cy: y + 35, r: 3.5 });
    return { g, open: [22, 80, 443].includes(n) };
  });
  let knock = 0;
  const scan = () => {
    doors.forEach((d, i) => d.g.classList.toggle('knock', i === knock));
    if (doors[knock]?.open) doors[knock].g.classList.add('open');
    if (++knock > doors.length + 12) { knock = 0; doors.forEach(d => d.g.classList.remove('open')); }
  };
  if (calm) doors.forEach(d => d.g.classList.toggle('open', d.open));
  alive('#case-port', scan, 120);
}

/* ---------- paper ---------- */
{
  // Print grain, drawn once into a small tile.
  const c = Object.assign(document.createElement('canvas'), { width: 180, height: 180 }), g = c.getContext('2d'), img = g.createImageData(180, 180);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random();
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v > .5 ? 255 : 20;
    img.data[i + 3] = Math.random() ** 3 * 62;
  }
  g.putImageData(img, 0, 0);
  document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);

  // Headings cut by hand: each letter sits a little off true. Screen readers get the whole phrase.
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
  $$('.pitch h1,.floor h2,.getaway h2').forEach(h => {
    h.setAttribute('aria-label', h.innerText.replace(/\s+/g, ' ').trim());
    let n = 0;
    [...h.childNodes].filter(t => t.nodeType === 3).forEach(t => {
      const out = document.createDocumentFragment();
      t.textContent.trim().split(/\s+/).forEach((w, i) => {
        if (i) out.append(' ');
        const word = Object.assign(document.createElement('span'), { className: 'word' });
        word.setAttribute('aria-hidden', 'true');
        [...w].forEach(ch => {
          const s = Object.assign(document.createElement('span'), { className: 'cut', textContent: ch });
          s.style.setProperty('--r', `${(rnd() * 7).toFixed(1)}deg`);
          s.style.setProperty('--y', `${(rnd() * .07).toFixed(3)}em`);
          s.style.setProperty('--d', `${n++ * 45}ms`);
          word.append(s);
        });
        out.append(word);
      });
      t.replaceWith(out);
    });
  });
}

/* Scraps of paper, for when a vault opens. */
function burst(el) {
  if (calm) return;
  const c = Object.assign(document.createElement('canvas'), { className: 'burst', width: innerWidth, height: innerHeight }), g = c.getContext('2d');
  const r = el.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2;
  const bits = Array.from({ length: 130 }, (_, i) => {
    const a = Math.random() * TAU, v = 200 + Math.random() * 620;
    return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 320, r: Math.random() * TAU, w: (Math.random() - .5) * 12, s: 7 + Math.random() * 17, c: [RED, PINK, SUN, INK2][i % 4], k: i % 3 };
  });
  document.body.append(c);
  let t = 0;
  const fall = dt => {
    t += dt;
    g.clearRect(0, 0, c.width, c.height);
    bits.forEach(b => {
      b.vy += 900 * dt;
      b.vx *= 1 - dt * .9;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r += b.w * dt;
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.r);
      g.scale(1, Math.cos(b.r * 1.7));
      g.fillStyle = b.c;
      g.beginPath();
      if (b.k === 0) g.rect(-b.s / 2, -b.s / 3, b.s, b.s * .66);
      else if (b.k === 1) { g.moveTo(0, -b.s * .6); g.lineTo(b.s * .6, b.s * .5); g.lineTo(-b.s * .6, b.s * .4); }
      else g.arc(0, 0, b.s * .4, 0, Math.PI);
      g.fill();
      g.restore();
    });
    if (t > 3) { Ticker.remove(fall); c.remove(); }
  };
  Ticker.add(fall);
}
