/* Everything that moves: the paper burglar, the scenes between floors, the living posters. */
'use strict';
const INK = '#2a0f2c', INK2 = '#43204a', NIGHT = '#190819', SUN = '#ffd23f', SUND = '#d9a91e',
  RED = '#f2472d', REDD = '#cf3019', PINK = '#fff0dc', PINK2 = '#ffd9b8',
  TEAL = '#0e6f6c', PETROL = '#0b4650', MINT = '#a9dfcb', INDIGO = '#33307f', SKY = '#8fcfe0', ROSE = '#ffb0b5', MAG = '#8a1c5c', EMBER = '#ff9a5c';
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
  shape($('#sunDots'), 'path', { d: dots, class: 'dots' });
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * TAU, b = a + TAU / 40;
    shape($('#sunRays'), 'path', { d: `M0 0L${Math.cos(a) * 374} ${Math.sin(a) * 374}L${Math.cos(b) * 374} ${Math.sin(b) * 374}z` });
  }
  [[40, 70, 9], [150, 36, 6], [330, 52, 8], [600, 60, 7], [700, 120, 10], [90, 190, 6], [20, 290, 8], [720, 210, 6], [160, 120, 7], [590, 130, 5], [285, 110, 5], [120, 330, 6], [60, 420, 8], [745, 40, 7], [390, 24, 5], [-90, 40, 7], [-210, 22, 5], [-330, 54, 9], [-470, 26, 6], [-600, 48, 7], [-740, 24, 5], [-880, 60, 8], [-1000, 200, 7], [-150, 74, 5], [-420, 78, 4], [-1100, 90, 6], [-690, 76, 4], [660, 24, 6], [250, 20, 4], [510, 96, 5]].forEach(([x, y, r]) =>
    shape($('#stars'), 'path', { class: 'star', d: `M${x} ${y - r}l${r * .28} ${r * .72}L${x + r} ${y}l${-r * .72} ${r * .28}L${x} ${y + r}l${-r * .28} ${-r * .72}L${x - r} ${y}l${r * .72} ${-r * .28}z` }));
  /* The city carries on behind the words. Two layers, overprinted on the sunset. */
  let seed = 11;
  const any = n => (seed = seed * 16807 % 2147483647) % n;
  const street = (host, lamps, low, high, wide) => {
    let d = '', lit = '';
    for (let x = -1700; x < -250;) {
      const w = wide + any(70), h = low + any(high), top = 1060 - h, kind = any(5);
      d += `M${x} 1060V${top}h${w}V1060z`;
      if (kind === 0) d += `M${x + w / 2 - 22} ${top}l22-34 22 34z`;
      if (kind === 1) d += `M${x + w - 34} ${top}v-26h-6l17-18 17 18h-6v26z`;
      if (kind === 2) d += `M${x + 18} ${top}v-54h4v54z`;
      if (lamps && x < -1160 + any(900) - 300) for (let k = 0; k < 3; k++) lit += `M${x + 14 + any(w - 34)} ${top + 24 + any(110)}h9v13h-9z`;
      x += w + (any(3) ? 0 : 16);
    }
    shape(host, 'path', { d });
    if (lamps) shape(lamps, 'path', { d: lit });
  };
  street($('#cityFar'), null, 470, 190, 74);
  street($('#cityNear'), $('#cityLamps'), 330, 130, 96);
  let first = true;
  return {
    set(count, open) {
      goal = count * 98;
      if (first || calm) { at = goal; first = false; draw(); } else Ticker.add(move);
      $$('.star').forEach((s, i) => s.classList.toggle('out', i * 7 % 30 < count * 6));
      $('#sun').style.transform = `translate(205px,${open ? 250 : 300 + count * 16}px)`;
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
    art: bg(NIGHT, `<path fill="${TEAL}" d="M-600 40h2400v148H-600z"/><path fill="${MINT}" d="M-600 58h2400v110H-600z"/><path fill="#c9eedd" d="M-600 58h2400v14H-600z"/><path fill="#7fc4ad" d="M-600 168h2400v8H-600z"/>`
      + every(-525, 1800, 150, x => `<path fill="#7fc4ad" d="M${x} 58h9v110h-9z"/><path fill="${INK}" d="M${x - 5} 40h19v18h-19zM${x - 5} 176h19v12h-19z"/>`)
      + `<circle cx="604" cy="112" r="50" fill="${TEAL}"/><circle cx="604" cy="112" r="43" fill="#5fb8a8"/><g class="fan"><path fill="${RED}" d="M604 112q-8-40 22-42 14 16-22 42zM604 112q38-14 44 16-14 16-44-16zM604 112q12 38-18 44-18-12 18-44zM604 112q-38 10-44-18 14-18 44 18z"/></g><circle cx="604" cy="112" r="8" fill="${PINK}"/>`
      + every(80, 1200, 300, x => x === 680 ? '' : `<path fill="${INK}" d="M${x} 76h70v8h-70zM${x} 92h70v8h-70zM${x} 108h70v8h-70z"/>`)),
    extra: 'mouse'
  },
  hall: {
    act: 'sneak', y: 176,
    art: bg(EMBER, every(-600, 1800, 60, (x, i) => `<path fill="#f97f43" d="M${x} 0h22v140h-22z"/><path fill="${PINK2}" d="M${x + 41} ${18 + i % 2 * 26}l5 9-5 9-5-9zM${x + 41} ${70 + i % 2 * 26}l5 9-5 9-5-9z"/>`) + `<path fill="${INK}" d="M-600 138h2400v7H-600zM-600 176h2400v24H-600z"/><path fill="${MAG}" d="M-600 145h2400v31H-600z"/>` + every(-600, 1800, 96, x => `<path fill="#a5316f" d="M${x} 151h80v19h-80z"/>`)
      + every(-420, 1700, 204, (x, i) => `<g transform="translate(${x} 10)"><path fill="${NIGHT}" d="M8 8h98v122H8z"/><path fill="${SUN}" d="M0 0h98v122H0z"/><path fill="${[MINT, SKY, ROSE, '#7fc4ad', '#c9a9d8'][i % 5]}" d="M9 9h80v104H9z"/><g transform="translate(9 5)">${FACES[i % 5]}</g></g>`))
  },
  lasers: {
    act: 'sneak', y: 178, zones: [[250, 440], [640, 900]],
    art: bg('#bfe6ee', every(-600, 1800, 80, x => `<path fill="#a3d8e5" d="M${x} 0h40v178h-40z"/>`) + `<path fill="${INK}" d="M-600 178h2400v22H-600zM-600 0h2400v12H-600z"/>`
      + [[250, 440], [640, 900]].map(([a, b]) => `<path fill="${INK}" d="M${a - 14} 0h14v104h-14zM${b} 0h14v104h-14z"/><path class="beam" stroke="${RED}" stroke-width="5" d="M${a} 34H${b}M${a} 64H${b}M${a} 94H${b}"/>` + [34, 64, 94].map(y => `<circle cx="${a}" cy="${y}" r="7" fill="${SUN}"/><circle cx="${b}" cy="${y}" r="7" fill="${SUN}"/>`).join('')).join('')
      + `<path fill="${INK2}" d="M520 112h60v66h-60z"/><path fill="${INK}" d="M514 104h72v12h-72z"/><path fill="${SUN}" d="M538 104q-8-30 12-40 20 10 12 40z"/><path fill="${SUND}" d="M550 64q20 10 12 40h-12z"/>`)
  },
  firewall: {
    act: 'hang', y: 34,
    art: bg(SUN, `<path fill="${SUND}" d="M-600 0h2400v18H-600z"/>` + every(-560, 1800, 170, x => `<path fill="${INK}" d="M${x} 0h10v34h-10z"/>`)
      + `<path stroke="${INK}" stroke-width="7" d="M-600 34h2400"/><path stroke="${RED}" stroke-width="4" d="M-600 26h2400"/>`
      + every(-580, 1800, 62, (x, i) => flame(x, 44, 84 + i * 37 % 40, REDD, i)) + every(-560, 1800, 54, (x, i) => flame(x, 30, 56 + i * 23 % 30, RED, i + 1)) + every(-570, 1800, 66, (x, i) => flame(x, 17, 28 + i * 17 % 18, PINK, i + 2)) + `<path fill="${PETROL}" d="M-600 186h2400v14H-600z"/>`)
  },
  lobby: {
    act: 'sneak', y: 178, extra: 'cat',
    art: bg('#5fb8a8', every(-520, 1700, 250, (x, i) => `<path fill="${INK}" d="M${x - 8} 12h176v130H${x - 8}z"/><path fill="${PINK2}" d="M${x} 20h160v114H${x}z"/><circle cx="${x + 50 + i % 3 * 26}" cy="58" r="26" fill="${i % 2 ? RED : ROSE}"/><path fill="${i % 2 ? INDIGO : MAG}" d="M${x} 134V84l36-26 34 22 40-34 50 40v48z"/><path fill="${INK}" d="M${x + 76} 20h8v114h-8z"/>`)
      + `<path fill="${INK}" d="M-600 178h2400v22H-600z"/><path fill="${TEAL}" d="M-600 160h2400v18H-600z"/>`
      + every(-270, 1700, 500, x => `<path fill="${RED}" d="M${x - 20} 142h40l-7 36h-26z"/><path fill="${PETROL}" d="M${x} 142q-50-20-44-70 30 14 44 70zM${x} 142q50-20 44-70-30 14-44 70z"/><path fill="${INK}" d="M${x} 142q-22-50 0-96 22 46 0 96z"/>`))
  },
  metro: {
    act: 'sneak', y: 180, extra: 'train',
    art: bg('#ffe2b0', every(-600, 1800, 50, (x, i) => every(6, 118, 28, (y, j) => `<path fill="${(i + j) % 7 ? '#ffd48c' : '#ffc21f'}" d="M${x + j % 2 * 25} ${y}h47v25h-47z"/>`)) + `<path fill="${TEAL}" d="M-600 0h2400v10H-600z"/>`),
    front: `<path fill="${INK}" d="M-600 180h2400v20H-600z"/><path fill="${SUN}" d="M-600 180h2400v5H-600z"/>`
  },
  tunnel: {
    act: 'crawl', y: 168,
    art: bg(INDIGO, `<path fill="#191645" d="M-600 0h2400v30q-300 22-600 4t-600 8-600-6-600 2z"/><path fill="${MAG}" d="M-600 62q150 26 300 6t300 4 300-10 300 12 300-6 300 8 300-10 300 4v80H-600z"/><path fill="${EMBER}" d="M-600 92q120-14 240 0t240-4 240 6 240-6 240 6 240-4 240 4 240-6 240 6 240-2v70H-600z"/><path fill="${PINK}" d="M-600 108q75-14 150 0t150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0v62H-600z"/><path fill="${PINK2}" d="M-600 168h2400v10H-600z"/><path fill="${NIGHT}" d="M-600 178h2400v22H-600z"/>`
      + `<g fill="${SUN}"><path d="M84 36h52l6 6v50H84z"/><path fill="${REDD}" d="M96 36h30v17H96z"/><path fill="${SUN}" d="M116 39h6v11h-6z"/><path fill="${PINK}" d="M93 63h40v29H93z"/><path fill="${INK}" d="M98 70h30v3H98zM98 78h22v3H98z"/></g>`
      + `<path fill="none" stroke="${RED}" stroke-width="9" stroke-linecap="round" d="M440 60c-20-20 8-40 24-24s4 42-18 40-36-30-18-50 48-10 54 16"/>`
      + `<path fill="${PINK}" d="M700 46a9 9 0 1 1 12-10l50 14a9 9 0 1 1-4 16 9 9 0 1 1-10-8l-48-13a9 9 0 0 1 0 1z"/>`
      + `<path fill="${RED}" d="M960 22h76v54h-76z"/><path fill="${INK}" d="M968 30h60v38h-60z"/><path fill="none" stroke="${SUN}" stroke-width="4" d="M976 40l8 7-8 7M990 56h16"/>`
      + `<path fill="${PINK}" d="M262 36q0-18 20-18t20 18v10l-6 4v8h-28v-8l-6-4z"/><circle cx="275" cy="37" r="5" fill="${INK}"/><circle cx="290" cy="37" r="5" fill="${INK}"/>`)
  }
};
$$('.slab').forEach(box => {
  const def = SLABS[box.dataset.scene];
  box.innerHTML = `<svg viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice">${def.art}<g class="actors"></g>${def.front || ''}</svg>`;
  const stage = $('.actors', box), pupils = $$('.pupil', box).map(p => ({ p, x: 0 }));
  const pet = def.extra === 'cat' ? cat(stage) : null;
  const train = def.extra === 'train' ? shape(stage, 'g', {}) : null;
  if (train) train.innerHTML = every(-1500, 1500, 500, (x, i) => `<path fill="${INK}" d="M${x + 30} 172h440v10h-440z"/><path fill="${[RED, '#5fb8a8', EMBER][Math.abs(i) % 3]}" d="M${x} 48q0-14 14-14h466q14 0 14 14v126H${x}z"/><path fill="${SUN}" d="M${x} 132h494v12H${x}z"/>` + [24, 146, 268, 390].map((w, k) => `<path fill="${SKY}" d="M${x + w} 54h82v62h-82z"/><path fill="${INK}" d="${k === (i + 4) % 4 ? '' : `M${x + w + 16} 116v-12q6-12 16-13a11 11 0 1 1 12 0q12 2 16 13v12z`}"/>`).join('') + `<path fill="${INK}" d="M${x + 494} 60h6v100h-6z"/>`);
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
    train?.setAttribute('transform', `translate(${((600 - x) * 1.5).toFixed(1)} 0)`);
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
  // Ultimacon: every source feeds one eye, and the eye watches you.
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
  ['ids', 'jwt', 'ctrlio', 'scrawlly', 'rabbit'].forEach(n => alive(`#case-${n}`));
  // Arcanum: a leaning lattice, and a message with two minutes to live.
  const node = (i, j) => [i * 58 + j * 22 - 80, j * 52 - 6];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
    const [x, y] = node(i, j), [rx, ry] = node(i + 1, j), [dx, dy] = node(i, j + 1);
    shape($('#lattice'), 'path', { d: `M${dx} ${dy}L${x} ${y}L${rx} ${ry}`, fill: 'none' });
    shape($('#lattice'), 'circle', { cx: x, cy: y, r: 7, stroke: 'none' });
  }
  let left = 120;
  alive('#case-arcanum', () => { left = left ? left - 1 : 120; $('#fuse').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; }, 1000);
  // Open Neo: rings of dots that breathe like a voice.
  const rings = [0, 1, 2, 3, 4, 5, 6].map(k => {
    const g = shape($('#orb'), 'g', { fill: [PINK, SUN, SUN, EMBER, RED, MAG, TEAL][k] }), n = k ? k * 7 : 1;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + k * .3; shape(g, 'circle', { cx: (Math.cos(a) * k * 16).toFixed(1), cy: (Math.sin(a) * k * 16).toFixed(1), r: 7.4 - k * .55 }); }
    return g;
  });
  let voice = 0;
  const speak = dt => {
    voice += dt;
    const loud = .5 + .5 * Math.sin(voice * 1.1);
    rings.forEach((g, k) => g.setAttribute('transform', `translate(200 158) rotate(${(voice * (k % 2 ? 9 : -7)).toFixed(1)}) scale(${(1 + Math.sin(voice * 6 - k * .8) * .07 * loud).toFixed(3)})`));
  };
  speak(0);
  alive('#case-neo', speak);
  // Scrawlly: threads and rings, a little uneven, the way spiders do it.
  const spokes = Array.from({ length: 12 }, (_, i) => i / 12 * TAU + (i % 3 - 1) * .07), at = (a, r) => `${(150 + Math.cos(a) * r).toFixed(1)} ${(150 + Math.sin(a) * r).toFixed(1)}`;
  shape($('#web'), 'path', { d: spokes.map(a => `M150 150L${at(a, 320)}`).join('') });
  for (let r = 30; r < 330; r += 32) shape($('#web'), 'path', { d: spokes.map((a, i) => { const b = spokes[(i + 1) % 12] + (i === 11 ? TAU : 0); return `M${at(a, r)}Q${at((a + b) / 2, r * .84)} ${at(b, r)}`; }).join('') });
  // Proxy rotator: every turn is a new face. Addresses are from the ranges reserved for examples.
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU;
    shape($('#masks'), 'circle', { cx: 200 + Math.cos(a) * 138, cy: 190 + Math.sin(a) * 138, r: 25, fill: i ? INK : RED });
  }
  let turn = 0;
  const nets = ['203.0.113.', '198.51.100.', '192.0.2.'];
  alive('#case-ip', () => {
    turn++;
    $('#ring').style.transform = `rotate(${turn * 60}deg)`;
    $('#ipText').textContent = nets[turn % 3] + (7 + turn * 53 % 240);
    $('#mask').setAttribute('fill', [INK, MAG, INDIGO][turn % 3]);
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

/* ---------- props beside the floor names, and edges cut with scissors ---------- */
const PROPS = {
  board: `<path fill="${INK}" d="M10 14h240v168H10z"/><path fill="${EMBER}" d="M20 24h220v148H20z"/><path fill="${PINK}" d="M36 40l62-5 5 62-62 5z"/><path fill="${INK2}" d="M46 50l42-3 2 28-42 3z"/><path fill="${MINT}" d="M160 34h58v44h-58z"/><path fill="${INK}" d="M168 44h40v5h-40zM168 55h28v5h-28z"/><path fill="${SUN}" d="M118 108l54 4-3 44-54-4z"/><circle cx="143" cy="130" r="12" fill="${RED}"/><path fill="${SKY}" d="M196 100h34v52h-34z"/><path fill="none" stroke="${RED}" stroke-width="4" d="M68 38L188 36 146 110 68 38M146 110l68-8"/><g fill="${INK}"><circle cx="68" cy="38" r="6"/><circle cx="188" cy="36" r="6"/><circle cx="146" cy="110" r="6"/><circle cx="214" cy="102" r="6"/></g>`,
  bench: `<path fill="${INK}" d="M0 132h260v16H0zM18 148h16v46H18zM226 148h16v46h-16z"/><path fill="${RED}" d="M20 78h108v54H20z"/><path fill="${REDD}" d="M20 78h108v14H20z"/><path fill="none" stroke="${INK}" stroke-width="9" d="M52 78V62h44v16"/><path fill="${SUN}" d="M64 86h20v16H64z"/><path fill="${INDIGO}" d="M190 132q-4-22 0-34h12q4 12 0 34z"/><path fill="none" stroke="${INK}" stroke-width="7" d="M196 98L168 60l44-26"/><path fill="${SUN}" d="M204 14l34 30-44 14z"/><path fill="${SUN}" opacity=".5" d="M196 58l42-14 20 88h-84z"/><path fill="${INK}" d="M176 132q6-14 22-14t22 14z"/>`,
  cabinet: `<path fill="${RED}" d="M34 40h100v150H34z"/><path fill="${REDD}" d="M134 40l22 14v136h-22z"/><path fill="${INK}" d="M44 50h80v38H44zM44 96h80v38H44z"/><path fill="${ROSE}" d="M46 52h76v34H46zM46 98h76v34H46z"/><path fill="${SUN}" d="M26 144h100v44H26z"/><path fill="${PINK}" d="M36 126h26v22H36zM68 120h22v28H68zM96 128h18v20H96z"/><path fill="${INK}" d="M70 66h28v7H70zM70 112h28v7H70zM60 164h28v7H60z"/><path fill="${INK}" d="M60 40q-6-34 18-38l-2-14 11 7h8l9-7q8 22-4 28 14 6 12 24z"/><path fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" d="M112 34q30 4 26 34"/><path fill="${SUN}" d="M84 1h4v4h-4zM95 1h4v4h-4z"/><path fill="${SKY}" d="M190 100h50v90h-50z"/><path fill="${INDIGO}" d="M200 112h30v10h-30zM200 132h30v10h-30zM200 152h30v10h-30z"/>`,
  plug: `<path fill="${PETROL}" d="M20 24h96v96H20z"/><path fill="${MINT}" d="M30 34h76v76H30z"/><circle cx="68" cy="72" r="28" fill="${PETROL}"/><path fill="${MINT}" d="M56 62h7v20h-7zM73 62h7v20h-7z"/><path fill="none" stroke="${INK}" stroke-width="10" d="M190 78q56 0 40 44t-90 30-140 34"/><path fill="${RED}" d="M142 50h48v56h-48z"/><path fill="${REDD}" d="M142 92h48v14h-48z"/><path fill="${INK}" d="M122 60h20v8h-20zM122 86h20v8h-20z"/><path class="zap" fill="${RED}" d="M118 20l8-18 3 12 13-4-14 20-3-11zM126 134l14 14-12 2 6 14-20-16 11-3z"/>`,
  bell: `<path fill="${INK}" d="M0 160h260v14H0z"/><path fill="${TEAL}" d="M14 174h232v20H14z"/><path class="ding" fill="${RED}" d="M60 138q2-62 62-64v-12h16v12q60 2 62 64z"/><path fill="${EMBER}" d="M78 132q4-38 36-46-14 20-14 46z"/><path fill="${INK}" d="M50 138h160v22H50z"/><path fill="${INK}" d="M114 48h32v14h-32z"/><path fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" d="M40 76L18 62M54 46L40 24M220 76l22-14M206 46l14-22"/>`,
  token: `<g class="flip"><path fill="${RED}" d="M130 6l18 18 25-7 7 25 25 7-7 25 18 18-18 18 7 25-25 7-7 25-25-7-18 18-18-18-25 7-7-25-25-7 7-25-18-18 18-18-7-25 25-7 7-25 25 7z"/><circle cx="130" cy="92" r="52" fill="${SUN}"/><circle cx="130" cy="92" r="41" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="3 7"/><path fill="${INK}" d="M130 60a17 17 0 0 1 9 31l8 32h-34l8-32a17 17 0 0 1 9-31z"/></g>`
};
$$('[data-prop]').forEach(f => { const d = document.createElement('div'); d.className = `prop ${f.dataset.prop}`; d.setAttribute('aria-hidden', 'true'); d.innerHTML = `<svg viewBox="-4 -16 268 216">${PROPS[f.dataset.prop]}</svg>`; f.append(d); });
{
  let n = 5;
  const any = () => (n = n * 16807 % 2147483647) / 2147483647;
  $$('section .band').forEach(b => {
    if (!b.previousElementSibling) return;
    const pts = [];
    for (let x = 0; x < 100; x += 7 + any() * 9) pts.push(`${x.toFixed(1)}% ${(any() * 15).toFixed(1)}px`);
    b.classList.add('snip');
    b.style.clipPath = `polygon(${pts.join(',')},100% ${(any() * 15).toFixed(1)}px,100% 100%,0 100%)`;
  });
}

/* Scraps of paper, for when a vault opens. */
function burst(el) {
  if (calm) return;
  const c = Object.assign(document.createElement('canvas'), { className: 'burst', width: innerWidth, height: innerHeight }), g = c.getContext('2d');
  const r = el.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2;
  const bits = Array.from({ length: 130 }, (_, i) => {
    const a = Math.random() * TAU, v = 200 + Math.random() * 620;
    return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 320, r: Math.random() * TAU, w: (Math.random() - .5) * 12, s: 7 + Math.random() * 17, c: [RED, PINK, SUN, '#5fb8a8', ROSE, SKY][i % 6], k: i % 3 };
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
