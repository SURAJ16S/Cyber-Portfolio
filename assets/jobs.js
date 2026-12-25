/* Five small targets and a vault. Everything runs in the visitor's browser. */
'use strict';

/* ---------- hints and favours ---------- */
const HINTS = {
  4: ['The number in the request is yours to change.', 'Your own record says who issued your badge.', 'Ask for staff 1001.'],
  3: ['Tap each pin once. The one that binds says so.', 'Let go as the split reaches the dashed line. Going past it drops the pin.', 'The order is 3, 1, 5, 2, 4.'],
  2: ['The poster tells you what everybody does to a word.', 'A capital first, a number after it, a symbol last.', 'Use Capitalise, Add 2019 and Add !'],
  1: ['TLS is encrypted, so skip it. Look at plain HTTP.', 'The printer sends an Authorization header.', 'Open packet 7 and decode it. The password comes after the colon.'],
  0: ["Type a single quote as the username and watch the query.", 'Close the quote, then comment out the rest with two dashes.', "Username: admin' --"]
};
ROOMS.forEach(({ id }) => {
  const job = $(`#job${id}`), list = $('.hints', job), help = $('.help', job);
  let given = 0;
  const hint = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Give me a hint' });
  const favour = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Just hand me the digit' });
  hint.addEventListener('click', () => {
    list.append(Object.assign(document.createElement('li'), { textContent: HINTS[id][given++] }));
    if (!Job.s.open) { Job.s.hints++; Job.save(); }
    hint.textContent = 'Another hint';
    hint.hidden = given === HINTS[id].length;
    if (hint.hidden) favour.focus();
  });
  favour.addEventListener('click', () => { Job.solve(id, 'favour'); say(job, 'A friend on the inside passed you the digit.', 'good'); });
  help.append(hint, favour);
});

/* ---------- 4: object level authorisation ---------- */
{
  const job = $('#job4'), out = $('#idorOut');
  const STAFF = {
    1001: { badge: 1001, name: 'M. Okafor', role: 'building_admin', issued_by: null, vault_digit: 4, note: 'Remove this field before go-live!!' },
    1017: { badge: 1017, name: 'K. Night', role: 'night_guard', issued_by: 1001, note: 'Asleep since 01:40' },
    1041: { badge: 1041, name: 'T. Lind', role: 'cleaner', issued_by: 1001, note: 'Feeds the cat' },
    1042: { badge: 1042, name: 'You', role: 'visitor', issued_by: 1001, note: 'Floors 1 to 4 only' },
    1043: { badge: 1043, name: 'Biscuit', role: 'cat', issued_by: 1017, note: 'No floor restrictions' }
  };
  const get = id => {
    const hit = Object.hasOwn(STAFF, id) ? STAFF[id] : null;
    out.textContent = `HTTP/1.1 ${hit ? '200 OK' : '404 Not Found'}\ncontent-type: application/json\n\n${JSON.stringify(hit || { error: 'no such badge' }, null, 2)}`;
    return hit;
  };
  get('1042');
  $('#idor').addEventListener('submit', e => {
    e.preventDefault();
    Job.begin();
    const hit = get($('#fileId').value.trim());
    if (hit?.badge === 1001) { say(job, "The admin's own record, served to a visitor.", 'good'); Job.solve('4'); }
    else if (hit && hit.badge !== 1042) { say(job, "That isn't your record, and it still answered. Keep going."); beep('set'); }
    else { say(job, hit ? 'Your own record. Nothing wrong with that.' : 'No such badge.', hit ? '' : 'bad'); beep(hit ? 'tick' : 'no'); }
  });
}

/* ---------- 3: pin tumbler ---------- */
{
  const job = $('#job3'), art = $('#pinArt'), box = $('#pins'), SHEAR = 160, MAX = 76, SLACK = 7;
  const order = [2, 0, 4, 1, 3];
  const pins = [44, 30, 56, 38, 50].map((gap, i) => {
    const x = 92 + i * 100;
    const p = { gap, lift: 0, set: false, x, i };
    shape(art, 'path', { d: `M${x - 25} 22h50v${258 - 22}h-50z`, fill: '#190819' });
    p.spring = shape(art, 'path', { fill: 'none', stroke: '#d9b3c4', 'stroke-width': 4 });
    p.driver = shape(art, 'rect', { x: x - 20, width: 40, height: 52, fill: '#f2472d' });
    p.key = shape(art, 'path', { fill: '#ffd23f' });
    p.btn = Object.assign(document.createElement('button'), { type: 'button', textContent: i + 1 });
    p.btn.setAttribute('aria-label', `Pin ${i + 1}: hold to lift`);
    box.append(p.btn);
    return p;
  });
  let held = null, since = 0, next = 0;
  const draw = p => {
    if (held === p && p.i === binding() && !calm) { const j = `translate(${(Math.random() * 2 - 1).toFixed(1)} 0)`; p.key.setAttribute('transform', j); p.driver.setAttribute('transform', j); }
    const split = SHEAR + p.gap - p.lift, base = 262 - p.lift;
    const top = p.set ? SHEAR : split;
    const keyTop = p.set ? SHEAR + p.gap : split, keyBase = p.set ? 262 : base;
    p.driver.setAttribute('y', top - 52);
    p.key.setAttribute('d', `M${p.x - 20} ${keyTop}h40V${keyBase - 14}l-20 14-20-14z`);
    const h = top - 52 - 24;
    let d = `M${p.x - 14} 24`;
    for (let k = 1; k <= 6; k++) d += `L${p.x + (k % 2 ? 14 : -14)} ${(24 + h * k / 6).toFixed(1)}`;
    p.spring.setAttribute('d', d);
    if (held === p) $('#pick').setAttribute('transform', `translate(${p.x - 92} ${-p.lift})`);
  };
  const binding = () => order[next];
  // Lift follows the clock, not the frame count, so slow devices play the same.
  // The binding pin is stiff and climbs slower than the springy ones.
  const raise = p => { p.lift = Math.min(MAX, (performance.now() - since) * (p.i === binding() ? .038 : .075)); };
  const frame = () => {
    if (!held) return;
    raise(held);
    draw(held);
    requestAnimationFrame(frame);
  };
  const press = p => {
    if (held || p.set) return;
    Job.begin();
    held = p;
    p.btn.classList.add('down');
    since = performance.now();
    say(job, p.i === binding() ? `Pin ${p.i + 1} is stiff. It's binding.` : `Pin ${p.i + 1} is springy. Nothing holding it.`);
    beep('tick');
    requestAnimationFrame(frame);
  };
  const release = () => {
    if (!held) return;
    const p = held;
    raise(p);
    const off = p.lift - p.gap;
    held = null;
    p.btn.classList.remove('down');
    if (p.i === binding() && Math.abs(off) <= SLACK) {
      p.set = true;
      p.btn.classList.add('set');
      p.btn.disabled = true;
      next++;
      beep('set');
      if (next === 5) { say(job, 'Five clicks and the plug turns. Open.', 'good'); Job.solve('3'); }
      else say(job, `Click. Pin ${p.i + 1} is set. Find the next one that binds.`, 'good');
    } else if (p.i === binding()) {
      say(job, off > 0 ? 'Too high. It dropped back.' : 'Not high enough. Hold it longer.', 'bad');
      beep('no');
    }
    p.lift = 0;
    draw(p);
    $('#pick').setAttribute('transform', `translate(${p.x - 92} 0)`);
  };
  pins.forEach(p => {
    draw(p);
    p.btn.addEventListener('pointerdown', e => { if (e.button === 0) press(p); });
    p.btn.addEventListener('contextmenu', e => e.preventDefault());
    p.btn.addEventListener('keydown', e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) press(p); } });
    p.btn.addEventListener('keyup', e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); release(); } });
    p.btn.addEventListener('blur', () => { if (held === p) release(); });
  });
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('blur', release);
}

/* ---------- 2: hash cracking ---------- */
/* Small synchronous SHA-256, so this works even where crypto.subtle is unavailable. */
function sha256(text) {
  const primes = [], frac = x => ((x - Math.floor(x)) * 2 ** 32) | 0;
  for (let n = 2; primes.length < 64; n++) if (primes.every(p => n % p)) primes.push(n);
  const K = primes.map(p => frac(Math.cbrt(p))), H = primes.slice(0, 8).map(p => frac(Math.sqrt(p)));
  const src = new TextEncoder().encode(text), size = ((src.length + 8) >> 6) + 1 << 6;
  const bytes = new Uint8Array(size), view = new DataView(bytes.buffer);
  bytes.set(src);
  bytes[src.length] = 128;
  view.setUint32(size - 4, src.length * 8);
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < size; o += 64) {
    const w = [];
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = view.getInt32(o + i * 4);
      else {
        const x = w[i - 15], y = w[i - 2];
        w[i] = (w[i - 16] + (rot(x, 7) ^ rot(x, 18) ^ (x >>> 3)) + w[i - 7] + (rot(y, 17) ^ rot(y, 19) ^ (y >>> 10))) | 0;
      }
      const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [h, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0];
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
{
  const job = $('#job2'), run = $('#crack');
  const WORDS = ['password', 'dragon', 'letmein', 'cricket', 'monday', 'coffee', 'biscuit', 'security', 'welcome', 'midnight'];
  const TARGET = '578c70ae4ce53dab7b3e8a2eac0f82b70a0f7035a0afe8d77aec6ef989dbc260';
  /* Draw a hash as an 8 by 8 quilt: each hex digit picks a shape and its colours. */
  const CLOTH = ['#f2472d', '#ffd23f', '#fff0dc', '#0e6f6c'];
  const quilt = (svg, hex) => {
    svg.replaceChildren();
    [...hex].forEach((h, i) => {
      const n = parseInt(h, 16), x = i % 8 * 20, y = (i >> 3) * 20, g = shape(svg, 'g', { transform: `translate(${x} ${y}) rotate(${i * 90 % 360} 10 10)` });
      shape(g, 'path', { fill: CLOTH[n & 3], d: 'M0 0h20.4v20.4H0z' });
      shape(g, 'path', { fill: CLOTH[(n + 1 + (n >> 2) % 3) & 3] === CLOTH[n & 3] ? '#2a0f2c' : CLOTH[(n + 1 + (n >> 2) % 3) & 3], d: ['M0 0A20 20 0 0 1 20 20H0z', 'M0 0L20 20H0z', 'M10 2a8 8 0 1 0 .1 0z', 'M0 3h20v6H0zM0 13h20v5H0z'][n >> 2] });
    });
  };
  $('#target').textContent = TARGET;
  quilt($('#q1'), TARGET);
  quilt($('#q2'), sha256(''));
  $('#tryHash').textContent = sha256('');
  $('#words').textContent = WORDS.join(', ');
  const on = new Set();
  $$('#rules button').forEach(b => b.addEventListener('click', () => {
    const r = b.dataset.r;
    on.has(r) ? on.delete(r) : on.add(r);
    b.setAttribute('aria-pressed', on.has(r));
    beep('tick');
    say(job, `"coffee" becomes "${dress('coffee')}".`);
  }));
  function dress(w) {
    if (on.has('rev')) w = [...w].reverse().join('');
    if (on.has('leet')) w = w.replace(/a/g, '4').replace(/e/g, '3');
    if (on.has('cap')) w = w[0].toUpperCase() + w.slice(1);
    return w + (on.has('year') ? '2019' : '') + (on.has('bang') ? '!' : '');
  }
  run.addEventListener('click', () => {
    Job.begin();
    const list = WORDS.map(dress);
    let i = 0;
    run.disabled = true;
    $$('#rules button').forEach(b => { b.disabled = true; });
    const done = () => { run.disabled = false; $$('#rules button').forEach(b => { b.disabled = false; }); };
    say(job, 'Running ten candidates.');
    const step = () => {
      const guess = list[i++], h = sha256(guess);
      $('#tryWord').textContent = guess;
      $('#tryHash').textContent = h;
      quilt($('#q2'), h);
      beep('tick');
      if (h === TARGET) { done(); say(job, `Match. The password is ${guess}`, 'good'); Job.solve('2'); return; }
      if (i === list.length) { done(); say(job, 'No match. People follow the policy in a predictable way. Change the rules.', 'bad'); beep('no'); return; }
      setTimeout(step, calm ? 0 : 210);
    };
    step();
  });
}

/* ---------- 1: packet capture ---------- */
{
  const job = $('#job1'), list = $('#caps'), view = $('#pktView'), dec = $('#decode');
  const secret = 'printer:rooftop-garden';
  const PKTS = [
    ['ARP', 'Who has 10.0.1.1? Tell 10.0.1.42'],
    ['DNS', 'Query A mail.bagul.test', 'mail.bagul.test -> 10.0.1.5'],
    ['TLS', 'Client Hello, mail.bagul.test', 'Encrypted from here on. Nothing to read.'],
    ['TLS', 'Application Data, 1380 bytes', '8f 1c d4 07 a9 33 e0 5b 72 ...\nEncrypted. Someone did their job.'],
    ['HTTP', 'GET /menu.html', 'GET /menu.html HTTP/1.1\nHost: canteen.bagul.test\n\nThursday is dosa day.'],
    ['DNS', 'Query A printer.bagul.test', 'printer.bagul.test -> 10.0.1.77'],
    ['HTTP', 'POST /admin/status', `POST /admin/status HTTP/1.1\nHost: printer.bagul.test\nAuthorization: Basic ${btoa(secret)}\n\ntoner=low`, btoa(secret)],
    ['HTTP', 'GET /logo.png', 'GET /logo.png HTTP/1.1\nHost: canteen.bagul.test\nCookie: theme=ZGFyaw==', 'ZGFyaw=='],
    ['TLS', 'Application Data, 512 bytes', '3e 90 bb 41 6d f2 18 ca ...\nEncrypted.'],
    ['ICMP', 'Echo request, 10.0.1.42', 'ping. Somebody is checking you are still there.']
  ];
  let cur = null;
  PKTS.forEach((p, i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button' });
    b.setAttribute('aria-pressed', 'false');
    [i + 1, p[0], p[1]].forEach(t => b.append(Object.assign(document.createElement('span'), { textContent: t })));
    b.addEventListener('click', () => {
      Job.begin();
      cur = p;
      $$('button', list).forEach(x => x.setAttribute('aria-pressed', x === b));
      view.textContent = p[2] || p[1];
      dec.disabled = !p[3];
      beep('tick');
    });
    list.append(b);
  });
  dec.addEventListener('click', () => {
    view.textContent = `${cur[2]}\n\ndecoded: ${atob(cur[3])}`;
    dec.disabled = true;
    view.scrollIntoView({ block: 'nearest' });
  });
  $('#wire').addEventListener('submit', e => {
    e.preventDefault();
    Job.begin();
    const v = $('#wirePass').value.trim();
    if (v === secret.split(':')[1]) { say(job, "The printer's password, straight off the wire.", 'good'); Job.solve('1'); }
    else { say(job, v === secret ? 'Close. That includes the username. Send only the password.' : 'That opens nothing.', 'bad'); beep('no'); }
  });
}

/* ---------- 0: SQL injection ---------- */
/* A real, tiny WHERE parser, so any working injection works. Nothing is matched against a list of answers. */
const TinySQL = {
  lex(src) {
    const t = [];
    let i = 0, cut = src.length;
    while (i < src.length) {
      const c = src[i], at = i;
      if (/\s/.test(c)) { i++; continue; }
      if (c === '#' || src.startsWith('--', i)) { cut = i; break; }
      if (src.startsWith('/*', i)) { const end = src.indexOf('*/', i + 2); if (end < 0) { cut = i; break; } i = end + 2; continue; }
      if (c === "'") {
        let v = '';
        for (i++; ; i++) {
          if (i >= src.length) throw Error('unterminated quoted string');
          if (src[i] === "'") { if (src[i + 1] === "'") i++; else break; }
          v += src[i];
        }
        i++;
        t.push({ k: 'val', v, at });
        continue;
      }
      const m = /^(\d+(\.\d+)?|[a-z_]\w*|<>|!=|<=|>=|\|\||&&|[=<>();])/i.exec(src.slice(i));
      if (!m) throw Error(`syntax error near "${c}"`);
      i += m[0].length;
      const w = m[0];
      if (w === ';') { cut = at; break; }
      if (/^\d/.test(w)) t.push({ k: 'val', v: +w, at });
      else if (/^(or|and|not|like)$/i.test(w)) t.push({ k: w.toLowerCase(), at });
      else if (w === '||') t.push({ k: 'or', at });
      else if (w === '&&') t.push({ k: 'and', at });
      else if (/^(true|false)$/i.test(w)) t.push({ k: 'val', v: +/^true$/i.test(w), at });
      else if (/^\w/.test(w)) t.push({ k: 'col', v: w.toLowerCase(), at });
      else t.push({ k: w, at });
    }
    return { t, cut };
  },
  /* Returns the query as a tree, plus the point where a comment cut it short. */
  parse(src, cols) {
    const { t, cut } = this.lex(src);
    let i = 0;
    const near = () => Error(`syntax error near "${t[i] ? t[i].v ?? t[i].k : 'end of input'}"`);
    const atom = () => {
      const x = t[i];
      if (!x) throw near();
      if (x.k === '(') { i++; const e = or(); if (t[i]?.k !== ')') throw near(); i++; return e; }
      if (x.k === 'col' && !cols.includes(x.v)) throw Error(`no such column: ${x.v}`);
      if (x.k !== 'val' && x.k !== 'col') throw near();
      i++;
      return { ...x, kids: [] };
    };
    const cmp = () => { const a = atom(), op = t[i]; if (!op || !Object.hasOwn(this.ops, op.k)) return a; i++; return { ...op, kids: [a, atom()] }; };
    const not = () => { const op = t[i]; if (op?.k !== 'not') return cmp(); i++; return { ...op, kids: [not()] }; };
    const chain = (k, part) => () => { let a = part(); while (t[i]?.k === k) { const op = t[i++]; a = { ...op, kids: [a, part()] }; } return a; };
    const and = chain('and', not), or = chain('or', and);
    const tree = or();
    if (i < t.length) throw near();
    return { tree, cut };
  },
  same: (a, b) => typeof a === typeof b ? a === b : parseFloat(a) === parseFloat(b),
  ops: {
    '=': (a, b) => TinySQL.same(a, b), '<>': (a, b) => !TinySQL.same(a, b), '!=': (a, b) => !TinySQL.same(a, b),
    '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b,
    like: (a, b) => {
      // Iterative wildcard match: no regex built from input, so no ReDoS.
      a = String(a).toLowerCase(); b = String(b).toLowerCase();
      let s = 0, p = 0, star = -1, mark = 0;
      while (s < a.length) {
        if (b[p] === '%') { star = p++; mark = s; }
        else if (b[p] === '_' || b[p] === a[s]) { s++; p++; }
        else if (star >= 0) { p = star + 1; s = ++mark; }
        else return false;
      }
      while (b[p] === '%') p++;
      return p === b.length;
    }
  },
  run(n, row) {
    const yes = x => { const v = this.run(x, row); return typeof v === 'string' ? parseFloat(v) > 0 : !!v; };
    if (n.k === 'val') return n.v;
    if (n.k === 'col') return row[n.v];
    if (n.k === 'not') return !yes(n.kids[0]);
    if (n.k === 'and') return yes(n.kids[0]) && yes(n.kids[1]);
    if (n.k === 'or') return yes(n.kids[0]) || yes(n.kids[1]);
    return this.ops[n.k](this.run(n.kids[0], row), this.run(n.kids[1], row));
  },
  where(src, rows) {
    const { tree } = this.parse(src, Object.keys(rows[0]));
    return rows.filter(r => { const v = this.run(tree, r); return typeof v === 'string' ? parseFloat(v) > 0 : !!v; });
  }
};
{
  const job = $('#job0'), u = $('#sqlU'), p = $('#sqlP'), view = $('#sqlView');
  const USERS = [{ username: 'night_guard', password: 'Biscuit2019!' }, { username: 'admin', password: 'correct-horse-battery-staple' }];
  const A = "username = '", B = "' AND password = '";
  const query = () => A + u.value + B + p.value + "'";
  /* Which part of the query came from the visitor, and is it still just data? */
  const mine = at => [[A.length, u.value.length], [A.length + u.value.length + B.length, p.value.length]].reduce((r, [from, len]) => at === from - 1 ? 'data' : at >= from && at < from + len ? 'code' : r, 'site');
  const draw = () => {
    const src = query();
    let tree = null, cut = src.length, wrong = '';
    try { ({ tree, cut } = TinySQL.parse(src, ['username', 'password'])); } catch (err) { wrong = err.message; }
    view.replaceChildren('SELECT * FROM doors_login WHERE\n');
    let run = '', kind = '';
    const flush = () => { if (run) view.append(kind ? Object.assign(document.createElement('span'), { className: kind, textContent: run }) : run); run = ''; };
    [...src].forEach((c, i) => {
      const k = [mine(i) === 'code' ? 'mine' : '', i >= cut ? 'dead' : ''].filter(Boolean).join(' ');
      if (k !== kind) { flush(); kind = k; }
      run += c;
    });
    flush();
    plant(tree, wrong);
  };
  /* The same query as the database sees it. Injection changes the shape, and you can watch it happen. */
  const plant = (tree, wrong) => {
    const box = $('#treeBox'), W = 104, H = 60;
    box.replaceChildren();
    if (wrong) { box.append(Object.assign(document.createElement('p'), { className: 'broken', textContent: `The query broke: ${wrong}` })); return; }
    let leaf = 0, deep = 0;
    const put = (n, d) => { deep = Math.max(deep, d); n.kids.forEach(k => put(k, d + 1)); n.y = d * H + 26; n.x = n.kids.length ? n.kids.reduce((s, k) => s + k.x, 0) / n.kids.length : leaf++ * W + W / 2; };
    put(tree, 0);
    const w = Math.max(leaf, 3) * W, pad = (w - leaf * W) / 2;
    const svg = shape(box, 'svg', { viewBox: `${-pad} 0 ${w} ${deep * H + 52}`, role: 'img', 'aria-label': 'The query as a tree of conditions' });
    svg.style.minWidth = `${Math.min(w, leaf * 74)}px`;
    svg.style.maxWidth = `${w * 1.12}px`;
    const links = shape(svg, 'g', { stroke: '#d9b3c4', 'stroke-width': 4 });
    const walk = n => {
      n.kids.forEach(k => { shape(links, 'path', { d: `M${n.x} ${n.y}L${k.x} ${k.y}` }); walk(k); });
      const who = mine(n.at), raw = n.k === 'col' ? n.v : n.k === 'val' ? (typeof n.v === 'string' ? `'${n.v}'` : String(n.v)) : n.k.toUpperCase();
      const text = raw.length > 11 ? raw.slice(0, 10) + '…' : raw, half = Math.max(22, text.length * 4.3 + 10);
      const g = shape(svg, 'g', { class: `node ${who}` });
      shape(g, 'path', { d: `M${n.x - half} ${n.y - 16}l${half * 2} -3 2 35-${half * 2 + 3} 2z` });
      shape(g, 'text', { x: n.x, y: n.y + 5, 'text-anchor': 'middle' }).textContent = text;
    };
    walk(tree);
  };
  u.addEventListener('input', draw);
  p.addEventListener('input', draw);
  draw();
  $('#sqli').addEventListener('submit', e => {
    e.preventDefault();
    Job.begin();
    let rows;
    try { rows = TinySQL.where(query(), USERS); }
    catch (err) { say(job, `Database error: ${err.message}. It shouldn't have told you that.`, 'bad'); beep('no'); return; }
    if (!rows.length) { say(job, 'Wrong username or password.', 'bad'); beep('no'); return; }
    const honest = rows.length === 1 && rows[0].username === u.value;
    say(job, honest ? `Welcome, ${rows[0].username}. You reused a cracked password, and that counts.` : `Welcome, ${rows[0].username}. The door didn't check your password at all.`, 'good');
    Job.solve('0');
  });
}

/* ---------- vault ---------- */
{
  const box = $('#vaultBox'), dials = $('#dials'), deb = $('#debrief'), msg = $('#vaultSay');
  const CODE = ROOMS.map(r => r.digit).join('');
  const inputs = ROOMS.map((r, i) => {
    const d = document.createElement('div');
    const inp = Object.assign(document.createElement('input'), { id: `dial${i}`, inputMode: 'numeric', maxLength: 1, value: '0', autocomplete: 'off' });
    inp.setAttribute('aria-label', `Digit ${i + 1}`);
    const turn = by => { inp.value = String(((+inp.value || 0) + by + 10) % 10); beep('tick'); };
    const arrow = (by, label, path) => {
      const b = Object.assign(document.createElement('button'), { type: 'button' });
      b.setAttribute('aria-label', `${label} digit ${i + 1}`);
      const s = shape(b, 'svg', { viewBox: '0 0 20 12', width: 20, height: 12 });
      s.style.margin = 'auto';
      shape(s, 'path', { d: path, fill: 'currentColor' });
      b.addEventListener('click', () => turn(by));
      return b;
    };
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); if (inp.value) inputs[i + 1]?.focus(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); turn(e.key === 'ArrowUp' ? 1 : -1); }
      if (e.key === 'Backspace' && !inp.value) inputs[i - 1]?.focus();
    });
    d.append(arrow(1, 'Raise', 'M10 0l10 12H0z'), inp, arrow(-1, 'Lower', 'M10 12L0 0h20z'));
    dials.append(d);
    return inp;
  });
  const clock = ms => { const s = Math.max(1, Math.round(ms / 1000)), m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : m ? `${m}m ${s % 60}s` : `${s}s`; };
  const reveal = () => {
    box.classList.add('open');
    deb.hidden = false;
    inputs.forEach((x, i) => { x.value = CODE[i]; });
    msg.textContent = '443 and 80. The two doors every web app leaves open.';
    const n = Job.cracked(), [rank, next] = Job.rank(), many = (k, w) => `${k || 'no'} ${w}${k === 1 ? '' : 's'}`;
    $('#rank').textContent = rank;
    $('#rankNext').textContent = next;
    $('#debriefText').textContent = `You opened the vault in ${clock(Job.s.time)} and cracked ${n} of 5 rooms yourself, with ${many(Job.s.hints, 'hint')} and ${many(Job.s.slips, 'wrong move')}. This is how I like to work: find it, prove it, then say exactly how to fix it.${Job.beaten() ? ` You also beat ${Job.beaten()} of ${MACHINES.length} arcade machines.` : ''}`;
    $('#findings').replaceChildren(...ROOMS.map(r => {
      const tr = document.createElement('tr');
      const how = { cracked: 'You cracked it', favour: 'Called in a favour' }[Job.s.solved[r.id]] || 'You walked past it';
      [r.name, r.place, how].forEach((t, i) => tr.append(Object.assign(document.createElement(i ? 'td' : 'th'), { textContent: t })));
      return tr;
    }));
    $('#tellMe').href = `mailto:${MAIL}?subject=${encodeURIComponent('I opened the vault')}&body=${encodeURIComponent(`Hi Suraj,\n\nI opened the vault in ${clock(Job.s.time)} and cracked ${n} of 5 rooms. Rank: ${rank}.\n\n`)}`;
  };
  $('#vaultForm').addEventListener('submit', e => {
    e.preventDefault();
    if (Job.s.open) return deb.focus();
    Job.begin();
    if (inputs.map(x => x.value).join('') !== CODE) { msg.textContent = `It doesn't budge. You have ${Job.count()} of 5 digits.`; beep('no'); return; }
    Job.s.open = true;
    Job.s.time = Date.now() - Job.s.start;
    Job.save();
    Job.draw();
    reveal();
    beep('win');
    setTimeout(() => burst($('svg', box)), calm ? 0 : 1300);
    setTimeout(() => { deb.focus({ preventScroll: true }); deb.scrollIntoView({ block: 'start' }); }, calm ? 0 : 2400);
  });

  $('#passBtn').addEventListener('click', async () => {
    const name = $('#alias').value.trim() || 'Anonymous';
    const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 }), g = c.getContext('2d');
    try { await document.fonts.load('80px "Dela Gothic One"'); } catch { /* fall back to a system face */ }
    const fill = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
    const disc = (col, x, y, r) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const box = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    box('#2e1250', 0, 0, 1200, 630);
    [['#47175a', 900], ['#641a5e', 720], ['#8a1c5c', 590], ['#b8224f', 480], ['#e8412f', 390], ['#f97b2f', 320], ['#ffb03a', 262], ['#ffe9a8', 210]].forEach(([c, r]) => disc(c, 930, 300, r));
    box('#33307f', 830, 120, 220, 510);
    fill('#191645', [[1050, 120], [1110, 146], [1110, 630], [1050, 630]]);
    box('#2a0f2c', 818, 106, 244, 18);
    ROOMS.forEach((r, f) => { for (let k = 0; k < 4; k++) box(Job.s.solved[r.id] ? '#ffd23f' : '#14123a', 850 + k * 48, 150 + f * 92, 34, 54); });
    box('#1c0b30', 0, 560, 780, 70);
    g.fillStyle = '#fff0dc';
    g.font = '600 32px "Familjen Grotesk", sans-serif';
    g.fillText('The Midnight Vault', 64, 92);
    g.save(); g.translate(64, 470); g.rotate(-.04); g.fillStyle = '#ffd23f'; g.font = '40px "Dela Gothic One", sans-serif';
    const rw = g.measureText(Job.rank()[0]).width; g.fillRect(0, -44, rw + 44, 66); g.fillStyle = '#2a0f2c'; g.fillText(Job.rank()[0], 22, 3); g.restore();
    g.fillStyle = '#fff0dc';
    let size = 104;
    do { g.font = `${size}px "Dela Gothic One", "Arial Black", sans-serif`; size -= 4; } while (g.measureText(name).width > 640 && size > 30);
    g.fillText(name, 60, 270);
    g.font = '600 38px "Familjen Grotesk", sans-serif';
    g.fillText(`Vault open in ${clock(Job.s.time)}`, 64, 340);
    g.fillText(`${Job.cracked()} of 5 rooms, ${Job.beaten()} of ${MACHINES.length} machines`, 64, 388);
    g.fillStyle = '#ffd23f';
    g.font = '600 28px "Familjen Grotesk", sans-serif';
    g.fillText('Issued by Suraj Bagul, penetration tester', 64, 605);
    c.toBlob(b => {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'midnight-vault-pass.png' });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  });

  let sure = 0;
  $('#reset').addEventListener('click', e => {
    if (Date.now() - sure > 4000) { sure = Date.now(); e.currentTarget.textContent = 'Press again to erase your progress'; return; }
    try { localStorage.removeItem(Job.key); } catch { /* storage blocked */ }
    location.hash = '';
    location.reload();
  });

  Job.report = reveal;
  Job.load();
  Job.draw();
  if (Job.s.open) reveal();
}
