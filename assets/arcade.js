/* The arcade: six machines, each built around one real technique.
   Rules that can be tested on their own (Wall, Stack, Wheel, Forgery) are kept apart from the drawing. */
'use strict';

/* ---------- rules ---------- */
/* Hold the firewall: three waves, each adding a rule. */
const Wall = {
  LANES: 3, GATE: 390, LIVES: 5, SIZE: 14,
  WAVES: [
    { rule: 'Let web traffic in: ports 80 and 443. Burn everything else.', speed: 78, gap: 1.15 },
    { rule: 'SSH is allowed too, but only from inside: 10.x to port 22.', speed: 98, gap: .95 },
    { rule: '203.0.113.x is attacking. Burn all of it. The old rules still count.', speed: 118, gap: .8 }
  ],
  allowed(ip, port, wave) {
    if (wave >= 2 && ip.startsWith('203.0.113.')) return false;
    if (port === 80 || port === 443) return true;
    return wave >= 1 && port === 22 && ip.startsWith('10.');
  },
  create: () => ({ wave: 0, sent: 0, wait: 0, rest: 2.4, lives: Wall.LIVES, right: 0, id: 0, packets: [], over: '', events: [] }),
  packet(s, rnd = Math.random) {
    const pick = a => a[Math.floor(rnd() * a.length)], host = 2 + Math.floor(rnd() * 250);
    const good = rnd() < .52;
    for (;;) {
      const ip = pick(['10.0.1.', '198.51.100.', '192.0.2.', ...(s.wave > 1 ? ['203.0.113.', '203.0.113.'] : [])]) + host;
      const port = pick([80, 443, 443, 22, 22, 23, 21, 445, 3389]);
      if (this.allowed(ip, port, s.wave) === good) return { ip, port, good };
    }
  },
  step(s, dt, rnd = Math.random) {
    s.events = [];
    if (s.over) return;
    const w = this.WAVES[s.wave];
    s.packets.forEach(p => { p.burn !== undefined ? p.burn += dt : p.y += w.speed * dt; });
    s.packets.filter(p => p.burn === undefined && p.y >= this.GATE).forEach(p => {
      p.gone = true;
      if (p.good) { s.right++; s.events.push({ kind: 'in', p }); } else this.slip(s, p, 'through');
    });
    s.packets = s.packets.filter(p => !p.gone && !(p.burn > .5));
    if (s.over) return;
    if (s.rest > 0) { s.rest -= dt; return; }
    s.wait -= dt;
    if (s.sent < this.SIZE && s.wait <= 0) {
      let lane = Math.floor(rnd() * this.LANES);
      if (lane === s.last) lane = (lane + 1) % this.LANES;
      s.last = lane;
      s.packets.push({ id: ++s.id, lane, y: -50, tint: Math.floor(rnd() * 4), ...this.packet(s, rnd) });
      s.sent++;
      s.wait = w.gap;
    }
    if (s.sent === this.SIZE && !s.packets.length) {
      if (s.wave === this.WAVES.length - 1) { s.over = 'won'; return; }
      s.wave++;
      s.sent = 0;
      s.rest = 2.6;
      s.events.push({ kind: 'wave' });
    }
  },
  slip(s, p, kind) { s.events.push({ kind, p }); if (--s.lives <= 0) s.over = 'lost'; },
  burn(s, p) {
    if (!p || p.burn !== undefined || s.over) return;
    s.events = [];
    p.burn = 0;
    if (p.good) this.slip(s, p, 'wrong'); else { s.right++; s.events.push({ kind: 'burnt', p }); }
  },
  lowest: (s, lane) => s.packets.filter(p => p.lane === lane && p.burn === undefined).sort((a, b) => b.y - a.y)[0]
};

/* Overfill the buffer: sixteen bytes of stack and a strcpy that never checks the length. */
const Stack = {
  SIZE: 16, HOME: 0x0040104a,
  FRAME: [0x70, 0xff, 0x19, 0x00],
  word: b => (b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) >>> 0,
  bytes: n => [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255],
  hex: n => '0x' + n.toString(16).padStart(8, '0'),
  /* strcpy: copies up to and including the first zero byte. */
  copy(input) {
    const mem = [...Array(8).fill(0), ...this.FRAME, ...this.bytes(this.HOME)], from = Array(this.SIZE).fill('own');
    const stop = input.indexOf(0), used = stop < 0 ? input : input.slice(0, stop);
    [...used, 0].forEach((b, i) => { if (i < this.SIZE) { mem[i] = b; from[i] = i < used.length ? 'you' : 'nul'; } });
    return { mem, from, ret: this.word(mem.slice(12)) };
  }
};

/* Cipher wheels. One wheel is a Caesar shift, three in a row are a Vigenère key. */
const Wheel = {
  turn: (text, keys, way = 1) => {
    let i = 0;
    return [...text].map(c => { if (!/[A-Z]/.test(c)) return c; const k = keys[i++ % keys.length]; return String.fromCharCode(65 + (((c.charCodeAt(0) - 65 + way * k) % 26) + 26) % 26); }).join('');
  }
};

/* A painting made of arithmetic, with a word in the lowest bit of its blue channel. */
const Forgery = {
  W: 192, H: 120,
  GLYPHS: {
    A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31],
    G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17],
    N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17], T: [31, 4, 4, 4, 4, 4, 4], V: [17, 17, 17, 17, 17, 10, 4], Y: [17, 17, 10, 4, 4, 4, 4]
  },
  WORDS: ['MAGPIE', 'VELVET', 'LANTERN', 'COBALT', 'ORCHID'],
  inked(word, x, y) {
    const size = 4, wide = word.length * 24 - 4, cx = x - ((this.W - wide) >> 1), cy = y - 46;
    if (cx < 0 || cy < 0 || cx >= wide || cy >= 7 * size || cx % 24 >= 20) return 0;
    return (this.GLYPHS[word[Math.floor(cx / 24)]]?.[Math.floor(cy / size)] >> (4 - Math.floor(cx % 24 / size))) & 1;
  },
  colour(x, y) {
    const d = Math.hypot(x - 128, y - 52), reed = Math.sin(x * 1.7) * 6;
    if (y > 96 + x * .3 + reed && x < 80) return [34, 16, 44];
    if (y > 82) { const glint = Math.abs(x - 128) < 26 - (y - 82) * .3 && Math.sin(y * 1.9 + x * .05) > 0; return glint ? [255, 204, 92] : y % 9 < 2 ? [24, 112, 122] : [16, 84, 98]; }
    if (y > 70 - Math.sin(x / 17) * 9 - Math.sin(x / 7) * 2) return [66, 32, 92];
    if (y > 60 - Math.sin(x / 26 + 2) * 13) return [142, 38, 98];
    if (d < 25) return [255, 226, 146];
    return d < 38 ? [255, 168, 66] : d < 54 ? [246, 112, 62] : d < 74 ? [222, 62, 78] : d < 98 ? [160, 40, 104] : [92, 34, 108];
  },
  make(word, rnd = Math.random) {
    const px = [];
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const c = this.colour(x, y).map(v => Math.max(0, Math.min(255, Math.round(v + (rnd() - .5) * 14))));
      const put = (i, w) => { c[i] = c[i] & ~1 | (rnd() < .06 ? 1 : 0) ^ this.inked(w, x, y); };
      put(1, 'NOT HERE');
      put(2, word);
      px.push(c);
    }
    return px;
  }
};

if (typeof module !== 'undefined') module.exports = { Wall, Stack, Wheel, Forgery };

if (typeof document !== 'undefined') {
const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
const button = (text, on, cls = '') => { const b = make('button', { type: 'button', textContent: text, className: cls }); b.addEventListener('click', on); return b; };
const any = a => a[Math.floor(Math.random() * a.length)];
const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

/* ---------- machines ---------- */
const GAMES = {
  keypad: {
    name: 'The slow keypad', line: 'Guess the code by how long it takes to say no', tint: 'rose',
    art: `<path fill="#ffb0b5" d="M0 0h240v180H0z"/><path fill="#8a1c5c" d="M0 130h240v50H0z"/><path fill="${INK}" d="M34 18h92v148H34z"/><path fill="${MINT}" d="M44 28h72v26H44z"/><path fill="${INK}" d="M50 36h10v10H50zM66 36h10v10H66z"/>${[0, 1, 2].map(r => [0, 1, 2].map(c => `<path fill="${r === 1 && c === 2 ? RED : PINK}" d="M${44 + c * 26} ${64 + r * 32}h20v24h-20z"/>`).join('')).join('')}<circle cx="178" cy="88" r="42" fill="${INK}"/><circle cx="178" cy="88" r="32" fill="${SUN}"/><path fill="${INK}" d="M170 34h16v14h-16z"/><path stroke="${INK}" stroke-width="6" stroke-linecap="round" d="M178 88V66M178 88l14 10"/>`,
    brief: ['Four digits, each from 1 to 6. The lock checks them left to right and gives up at the first wrong one.', 'So a better guess takes longer to reject. Press digits and watch the clock.'],
    hints: ['Change one column at a time. Start with the first.', 'When a bar jumps by about 110 ms, that digit is right. Move to the next column.'],
    finding: ['Observable timing discrepancy', 'CWE-208. The answer was always no, but how quickly it said no gave away each digit.', 'compare secrets in constant time, and lock out after a few tries.'],
    build(rig, api) {
      const code = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 6)), pick = [0, 0, 0, 0];
      let tries = 0, best = 0, over = false;
      const pad = make('div', { className: 'pad' }), log = make('ol', { className: 'times' });
      const cols = pick.map((_, c) => {
        const col = make('div', { className: 'col' });
        col.setAttribute('role', 'group');
        col.setAttribute('aria-label', `Digit ${c + 1}`);
        for (let n = 1; n <= 6; n++) {
          const b = button(n, () => { if (over) return; pick[c] = n; [...col.children].forEach(x => x.setAttribute('aria-pressed', x === b)); test(); });
          b.setAttribute('aria-pressed', 'false');
          col.append(b);
        }
        pad.append(col);
        return col;
      });
      log.setAttribute('aria-label', 'Response times, newest first');
      const test = () => {
        tries++;
        let ok = 0;
        while (ok < 4 && pick[ok] === code[ok]) ok++;
        const ms = 42 + ok * 110 + Math.round((Math.random() - .5) * 26);
        const bar = make('span', { className: 'bar' }), li = make('li', {}, make('code', { textContent: pick.map(v => v || '·').join(' ') }), bar, make('b', { textContent: `${ms} ms` }));
        if (ms > best + 60) { li.classList.add('jump'); }
        log.prepend(li);
        while (log.children.length > 7) log.lastChild.remove();
        bar.style.setProperty('--w', ms / 500);
        if (ok === 4) {
          over = true;
          cols.forEach(c => [...c.children].forEach(b => { b.disabled = true; }));
          api.win(`Open, in ${tries} tries. Guessing blind takes about 650.`, tries);
        } else if (ms > best + 60) { best = ms; api.say(`${ms} ms. That one took longer.`, 'good'); beep('set'); } else { api.say(`${ms} ms. Wrong.`); beep('tick'); }
      };
      const axis = make('p', { className: 'axis' }, ...['0 ms', '250', '500'].map(t => make('span', { textContent: t })));
      rig.append(make('div', { className: 'padrow' }, pad, make('div', { className: 'chart' }, axis, log)));
      api.say('Pick any digit in the first column.');
    }
  },

  painting: {
    name: 'The forged painting', line: 'Peel an image apart until it talks', tint: 'sun',
    art: `<path fill="${SUN}" d="M0 0h240v180H0z"/><path fill="${INK}" d="M26 20h142v112H26z"/><path fill="${MAG}" d="M36 30h122v92H36z"/><circle cx="112" cy="78" r="34" fill="${RED}"/><circle cx="112" cy="78" r="22" fill="${EMBER}"/><path fill="${TEAL}" d="M36 88q30-16 60 0t62-4v38H36z"/><path fill="${INDIGO}" d="M36 104q40-10 122 2v16H36z"/><g transform="rotate(18 180 110)"><path fill="${INK}" d="M172 128h16v48h-16z"/><circle cx="180" cy="100" r="36" fill="${INK}"/><circle cx="180" cy="100" r="27" fill="${PINK}"/><path fill="${INK}" d="M164 90h6v6h-6zM176 90h12v6h-12zM164 102h14v6h-14zM184 102h8v6h-8zM170 112h20v6h-20z"/></g>`,
    brief: ['Every pixel is three numbers: red, green and blue. Each number is eight bits, and nobody sees the smallest one change.', 'Look at one bit at a time until you find the word somebody hid. Then type it.'],
    hints: ['The high bits hold the picture. Slide down to the low ones.', 'Two colours are hiding words at bit 0. Only one is honest.'],
    finding: ['Least significant bit steganography', 'ATT&CK T1027.003. The picture still looks normal, and it carries a message out of the building.', 're-encode images that people upload, and watch what leaves as well as what arrives.'],
    build(rig, api) {
      const word = any(Forgery.WORDS), px = Forgery.make(word), { W, H } = Forgery;
      const cv = make('canvas', { width: W, height: H, className: 'canvas' }), g = cv.getContext('2d');
      cv.setAttribute('role', 'img');
      const name = make('b', { className: 'layer' }), range = make('input', { type: 'range', min: 0, max: 7, step: 1, value: 7, id: 'bit' });
      let ch = -1;
      const INKS = [[[255, 240, 220], [207, 48, 25]], [[255, 240, 220], [14, 111, 108]], [[255, 240, 220], [51, 48, 127]]];
      const draw = () => {
        const img = g.createImageData(W, H), bit = +range.value;
        px.forEach((c, i) => { const o = ch < 0 ? c : INKS[ch][c[ch] >> bit & 1]; img.data.set([...o, 255], i * 4); });
        g.putImageData(img, 0, 0);
        name.textContent = ch < 0 ? 'The whole painting' : `${['Red', 'Green', 'Blue'][ch]}, bit ${bit}`;
        range.disabled = ch < 0;
        cv.setAttribute('aria-label', ch < 0 ? 'A sunset over a lake' : !bit && ch ? `Static, with letters showing through: ${ch === 1 ? 'NOT HERE' : word}` : `${name.textContent}: ${bit > 3 ? 'parts of the painting in two colours' : 'mostly static'}`);
      };
      const row = make('div', { className: 'chips' });
      ['Painting', 'Red', 'Green', 'Blue'].forEach((t, i) => {
        const b = button(t, () => { ch = i - 1; [...row.children].forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); beep('tick'); });
        b.setAttribute('aria-pressed', !i);
        row.append(b);
      });
      range.addEventListener('input', () => { draw(); beep('tick'); });
      const box = make('input', { id: 'hidden', autocomplete: 'off', spellcheck: false, maxLength: 12, placeholder: 'Hidden word' });
      box.setAttribute('aria-label', 'Hidden word');
      const form = make('form', { className: 'row' }, box, make('button', { className: 'btn', textContent: 'Try it' }));
      form.addEventListener('submit', e => {
        e.preventDefault();
        const v = box.value.trim().toUpperCase();
        if (v === word) api.win(`${word}. It was in the blue channel, one bit per pixel.`, 1);
        else { api.say(v === 'NOT HERE' ? "It's telling the truth. Try another colour." : v ? 'That word is not in here.' : 'Type the word you found.', 'bad'); beep('no'); }
      });
      const slide = make('label', { className: 'slide', htmlFor: 'bit' }, make('span', { textContent: 'Smallest bit' }), range, make('span', { textContent: 'Biggest' }));
      rig.append(make('div', { className: 'easel' }, cv, name), row, slide, form);
      draw();
      api.say('Pick a colour, then slide through its bits.');
    }
  },

  mail: {
    name: 'The mail slot', line: 'Eight letters. Some of them bite', tint: 'mint',
    art: `<path fill="${MINT}" d="M0 0h240v180H0z"/><path fill="${TEAL}" d="M0 118h240v62H0z"/><g transform="rotate(-9 90 90)"><path fill="${PINK}" d="M24 46h132v88H24z"/><path fill="${PINK2}" d="M24 46l66 52 66-52z"/><path fill="none" stroke="${INK}" stroke-width="5" d="M24 46h132v88H24zM24 46l66 52 66-52"/><circle cx="90" cy="98" r="14" fill="${RED}"/></g><path fill="none" stroke="${INK}" stroke-width="5" d="M196 0v58"/><path fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" d="M196 58v46c0 34-48 34-48 2"/><path fill="${INK}" d="M136 112l10-26 14 22z"/><circle cx="196" cy="58" r="10" fill="none" stroke="${INK}" stroke-width="6"/>`,
    brief: ["You're sorting post for bagul.test. Deliver the honest letters and shred the traps.", 'Drag a letter left or right, use the arrow keys, or press the buttons. Peel a link to see where it really goes. Get seven of eight.'],
    hints: ['Read an address from the right. The last two parts are who really owns it.', 'Being loud is not a crime. Being loud and asking for money, a code or a login is.'],
    finding: ['Phishing', 'ATT&CK T1566. It gets past every firewall by asking nicely.', 'sign-in that a fake page cannot reuse, such as passkeys, and one easy button to report a letter.'],
    build(rig, api) {
      const POST = [
        ['IT Support', 'help@bagu1.test', 'Your password expires today', 'Sign in within the hour or lose your mailbox.', ['Keep my mailbox', 'https://bagu1.test/keep'], 1, 'The sender was bagu1.test, with a one instead of an L.'],
        ['IT Support', 'help@bagul.test', 'Your password expires in ten days', 'Change it from your account page when it suits you. We never send links for this.', null, 0, 'Right address, no link, no rush. That was real.'],
        ['Parcel Desk', 'track@parcel.example', 'We missed you', 'Pay a small fee to book a new delivery.', ['parcel.example/redeliver', 'https://parcel.example.redeliver-now.test/pay'], 1, 'Read it from the right: that link belongs to redeliver-now.test.'],
        ['Parcel Desk', 'track@parcel.example', 'Arriving Tuesday', 'Your parcel is on its way. Nothing to do.', ['parcel.example/track', 'https://parcel.example/track'], 0, 'The link goes exactly where it says. That was real.'],
        ['The Director', 'director.bagul@freemail.example', 'Quick favour, keep it quiet', "I'm in a meeting. Buy five gift cards and send me the codes.", null, 1, 'A free mailbox, secrecy and gift cards. Nobody real asks for that.'],
        ['Payroll', 'payroll@bagul.test', 'New bank details form', 'Reply with your account number so we can pay you on Friday.\nReply-To: payroll@bagul-hr.test', null, 1, 'The reply went to bagul-hr.test, which is a different company.'],
        ['Payroll', 'payroll@bagul.test', 'Payslip ready', 'Sign in the usual way to read it.', null, 0, 'Right address and no shortcut offered. That was real.'],
        ['Accounts', 'billing@supplier.example', 'Overdue invoice', 'See the attached invoice.\nAttachment: invoice.pdf.html', null, 1, 'invoice.pdf.html is a web page dressed as a PDF.'],
        ['Canteen', 'canteen@bagul.test', 'URGENT!!! NO DOSA ON THURSDAY', 'We are as upset as you are.', ['See the menu', 'https://canteen.bagul.test/menu'], 0, 'Loud, but honest. The link stays inside bagul.test.'],
        ['Security Team', 'alerts@bagul.test.mail-guard.example', 'Scan to keep your account', 'Point your phone at the code below to confirm it is you.', ['QR code', 'https://mail-guard.example/confirm'], 1, 'A QR code moves you to your phone, away from the mail filter. And it came from mail-guard.example.'],
        ['Code Host', 'noreply@code.example', 'New sign-in on your laptop', 'If this was you, there is nothing to do. If not, open settings from your bookmarks.', null, 0, 'It sent you to your own bookmark, not to a link. That was real.'],
        ['Code Host', 'noreply@code.example', 'A repository was shared with you', 'Accept the invitation to see it.', ['c\u043ede.example/invite', 'https://xn--cde-sed.example/invite'], 1, 'xn-- means letters from another alphabet. One of those o\'s was Cyrillic.']
      ];
      const bad = mix(POST.filter(l => l[5])).slice(0, 5), good = mix(POST.filter(l => !l[5])).slice(0, 3), deck = mix([...bad, ...good]);
      let at = 0, right = 0;
      const tray = make('div', { className: 'tray' }), count = make('span', { className: 'count' });
      const shred = button('Shred it', () => judge(1), 'btn'), send = button('Deliver it', () => judge(0), 'btn');
      const deal = () => {
        const [who, from, subject, body, link] = deck[at];
        const card = make('div', { className: 'letter', tabIndex: 0 }, make('p', { className: 'from' }, make('b', { textContent: who }), make('span', { textContent: `<${from}>` })), make('h4', { textContent: subject }), make('p', { className: 'body', textContent: body }));
        card.setAttribute('aria-label', `Letter ${at + 1} of 8`);
        card.setAttribute('role', 'group');
        if (link) {
          const url = make('span', { className: 'url', textContent: link[1], hidden: true });
          const peel = button(link[0], () => { url.hidden = false; beep('tick'); }, 'peel');
          peel.setAttribute('aria-label', `Peel the link that says ${link[0]}`);
          card.append(make('div', { className: 'link' }, peel, url));
        }
        tray.replaceChildren(card);
        count.textContent = `Letter ${at + 1} of 8`;
        let x0 = null, dx = 0;
        card.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x0 = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.classList.add('held'); });
        card.addEventListener('pointermove', e => { if (x0 === null) return; dx = e.clientX - x0; card.style.transform = `translateX(${dx}px) rotate(${clamp(dx / 18, -14, 14)}deg)`; card.dataset.way = dx < -60 ? 'shred' : dx > 60 ? 'send' : ''; });
        const drop = () => { if (x0 === null) return; x0 = null; card.classList.remove('held'); card.style.transform = ''; card.dataset.way = ''; if (Math.abs(dx) > 90) judge(dx < 0 ? 1 : 0); };
        card.addEventListener('pointerup', drop);
        card.addEventListener('pointercancel', () => { dx = 0; drop(); });
        card.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); judge(1); } if (e.key === 'ArrowRight') { e.preventDefault(); judge(0); } });
      };
      const judge = call => {
        if (at >= deck.length) return;
        const [, , , , , trap, tell] = deck[at], hit = call === trap, had = tray.contains(document.activeElement);
        right += hit;
        at++;
        const line = `${hit ? 'Right.' : 'Wrong.'} ${tell}`;
        if (at < deck.length) { api.say(line, hit ? 'good' : 'bad'); beep(hit ? 'set' : 'no'); deal(); if (had) tray.firstChild.focus({ preventScroll: true }); return; }
        shred.disabled = send.disabled = true;
        tray.replaceChildren(make('p', { className: 'score', textContent: `${right} of 8` }));
        if (right >= 7) api.win(`${line} You sorted ${right} of 8.`, right);
        else { api.say(`${line} ${right} of 8. You need seven.`, 'bad'); beep('no'); api.again(); }
      };
      rig.append(tray, make('div', { className: 'row two' }, shred, count, send));
      deal();
      api.say('Read the address before the words.');
    }
  },

  wall: {
    name: 'Hold the firewall', line: 'Three waves of packets, one torch', tint: 'red',
    art: `<path fill="${RED}" d="M0 0h240v180H0z"/><path fill="${EMBER}" d="M0 112h240v68H0z"/>${[0, 1, 2].map(r => [0, 1, 2, 3, 4].map(c => `<path fill="${INK}" d="M${c * 54 - (r % 2) * 27} ${118 + r * 21}h50v17h-50z"/>`).join('')).join('')}<path fill="${SUN}" d="M96 118c-22-34 12-44 6-78 30 14 26 34 38 44 2-8 0-12 0-18 22 24 16 44 4 52z"/><path fill="${PINK}" d="M110 118c-10-18 8-24 8-40 14 12 20 28 12 40z"/><g fill="${PINK}" stroke="${INK}" stroke-width="4"><path d="M20 20h50v32H20zM172 48h50v32h-50z"/><path fill="none" d="M20 20l25 18 25-18M172 48l25 18 25-18"/></g>`,
    brief: ['Packets fall towards the server. Press one to burn it, or leave it alone to let it in.', 'On a keyboard, 1, 2 and 3 burn the lowest packet in each lane. Five mistakes and the server is gone.'],
    hints: ['Read the port first. If it is not on the list, burn it without thinking.', 'In wave three the address matters more than the port.'],
    finding: ['Rules are read in order', 'The third wave worked because the block for 203.0.113.x came before the rule that lets web traffic in. Swap them and it does nothing.', 'deny by default, then allow only what you can name.'],
    build(rig, api) {
      const cv = make('canvas', { className: 'canvas wallcv', tabIndex: 0 }), g = cv.getContext('2d'), rule = make('p', { className: 'rule' }), hearts = make('span', { className: 'hearts' });
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', 'Falling packets in three lanes. Keys 1, 2 and 3 burn the lowest packet in each lane.');
      let s = Wall.create(), on = false, flash = 0, W = 720, k = 1;
      const H = 460, TINT = [PINK, SKY, ROSE, MINT];
      const lane = i => W / 3 * (i + .5);
      const fit = () => { if (!cv.clientWidth) return; const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth < 560 ? 390 : 720; cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.width * H / W); k = cv.width / W; draw(); };
      const draw = () => {
        g.setTransform(k, 0, 0, k, 0, 0);
        g.fillStyle = '#2b1050';
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#3a1766' : '#341460'; g.fillRect(W / 3 * i, 0, W / 3, H); }
        g.fillStyle = MAG;
        for (let y = -((s.id * 9) % 60); y < Wall.GATE; y += 60) for (let i = 1; i < 3; i++) g.fillRect(W / 3 * i - 2, y, 4, 30);
        // the wall itself, brick by brick
        g.fillStyle = flash > 0 ? RED : INK;
        g.fillRect(0, Wall.GATE + 24, W, H);
        for (let r = 0; r < 3; r++) for (let x = -30 + r % 2 * 30; x < W; x += 60) { g.fillStyle = flash > 0 ? SUN : r ? '#c93a21' : RED; g.fillRect(x + 2, Wall.GATE + 26 + r * 16, 56, 13); }
        for (let i = 0; i < 3; i++) { g.fillStyle = '#071c26'; g.fillRect(lane(i) - 40, Wall.GATE + 24, 80, 60); g.fillStyle = MINT; g.fillRect(lane(i) - 30, Wall.GATE + 34, 60, 5); g.fillRect(lane(i) - 30, Wall.GATE + 46, 60, 5); }
        const w = W < 500 ? 118 : 158;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        s.packets.forEach(p => {
          const x = lane(p.lane), f = p.burn === undefined ? 0 : p.burn / .5;
          g.save();
          g.translate(x, p.y);
          if (f) { g.scale(1 - f * .7, 1 - f); g.rotate(f * .5); }
          g.fillStyle = '#1c0b30'; g.fillRect(-w / 2 + 6, -24, w, 58);
          g.fillStyle = f ? EMBER : TINT[p.tint]; g.fillRect(-w / 2, -30, w, 58);
          g.strokeStyle = INK; g.lineWidth = 3;
          g.beginPath(); g.moveTo(-w / 2, -30); g.lineTo(0, -14); g.lineTo(w / 2, -30); g.stroke();
          g.fillStyle = INK;
          g.font = `22px "Dela Gothic One",sans-serif`; g.fillText(p.port, 0, 1);
          g.font = `600 ${W < 500 ? 11.5 : 13}px "Martian Mono",monospace`; g.fillText(p.ip, 0, 19);
          g.restore();
          if (f) for (let i = 0; i < 7; i++) { const a = i * .9; g.fillStyle = i % 2 ? SUN : RED; g.beginPath(); g.arc(x + Math.cos(a) * 70 * f, p.y - 60 * f + Math.sin(a) * 26, 13 * (1 - f), 0, TAU); g.fill(); }
        });
        if (!on || s.rest > 0) {
          g.save(); g.translate(W / 2, 190); g.rotate(-.05);
          g.fillStyle = SUN; g.fillRect(-W, -40, W * 2, 80);
          g.fillStyle = INK; g.font = `${W < 500 ? 32 : 46}px "Dela Gothic One",sans-serif`;
          g.fillText(s.over === 'won' ? 'Still standing' : s.over ? 'Burnt down' : on || s.id ? `Wave ${s.wave + 1}` : 'Press to start', 0, 2);
          g.restore();
        }
      };
      const show = () => { rule.textContent = Wall.WAVES[s.wave].rule; hearts.textContent = `${s.lives} ${s.lives === 1 ? 'mistake' : 'mistakes'} left`; };
      const react = () => s.events.forEach(e => {
        if (e.kind === 'burnt') beep('tick');
        if (e.kind === 'wave') { show(); api.say(`Wave ${s.wave + 1}. New rule.`, 'good'); beep('set'); }
        if (e.kind === 'wrong' || e.kind === 'through') { flash = .25; show(); beep('no'); api.say(e.kind === 'wrong' ? `That was allowed: ${e.p.ip} to port ${e.p.port}.` : `You let in ${e.p.ip} to port ${e.p.port}.`, 'bad'); }
      });
      const tick = dt => {
        const r = cv.getBoundingClientRect();
        if (r.bottom < 60 || r.top > innerHeight) { pause(); api.say('Paused. Press the machine to carry on.'); return; }
        Wall.step(s, dt);
        flash = Math.max(0, flash - dt);
        react();
        if (s.over) {
          pause();
          if (s.over === 'won') api.win(`The server is still up. ${s.right} of ${Wall.SIZE * 3} packets judged right.`, s.right);
          else { api.say('Too many mistakes. The server is down.', 'bad'); api.again(); }
        }
        draw();
      };
      const pause = () => { on = false; Ticker.remove(tick); Music.tense(false); draw(); };
      const play = () => { if (s.over || on) return; on = true; Music.tense(true); api.say('Burn what the rule does not allow.'); Ticker.add(tick); };
      const hit = p => { Wall.burn(s, p); react(); };
      cv.addEventListener('pointerdown', e => {
        if (!on) return;
        const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, i = Math.floor(x / (W / 3));
        hit(s.packets.filter(p => p.lane === i && p.burn === undefined && Math.abs(p.y - y) < 48).sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y))[0]);
      });
      cv.addEventListener('click', () => { if (!on) play(); });
      cv.addEventListener('keydown', e => {
        if (!on && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); play(); }
        if (on && '123'.includes(e.key)) hit(Wall.lowest(s, +e.key - 1));
        if (on && e.key === 'Escape') { pause(); api.say('Paused. Press the machine to carry on.'); }
      });
      rig.append(make('div', { className: 'rulebar' }, rule, hearts), cv);
      show();
      addEventListener('resize', fit);
      document.fonts?.ready.then(fit);
      requestAnimationFrame(fit);
      api.say('Press the machine to start.');
      return () => { if (on) { on = false; Ticker.remove(tick); Music.tense(false); } removeEventListener('resize', fit); };
    }
  },

  stack: {
    name: 'Overfill the buffer', line: 'Type too much, in exactly the right way', tint: 'indigo',
    art: `<path fill="${INDIGO}" d="M0 0h240v180H0z"/><path fill="${SKY}" d="M0 150h240v30H0z"/><path fill="${INK}" d="M46 52h112v110H46z"/><path fill="${PINK}" d="M56 52h92v100H56z"/><path fill="${RED}" d="M56 70q23-14 46 0t46 0v82H56z"/><path fill="${RED}" d="M148 74q34-6 34 34v50h26v14H164v-60q0-16-16-14z"/><g fill="${SUN}">${[0, 1, 2, 3].map(i => `<path d="M${64 + i * 21} ${16 + i % 2 * 12}h16v22h-16z"/>`).join('')}</g><path fill="${INK}" d="M69 24h6v7h-6zM111 24h6v7h-6z"/><circle cx="200" cy="54" r="22" fill="${SUN}"/><path fill="${INK}" d="M197 40h6v18h-6zM197 62h6v6h-6z"/>`,
    brief: ['This program copies your name into eight boxes and never checks how long it is. Past the eighth box you start writing over its memory.', 'The last four boxes hold the address it goes back to. Make it go to open_door() instead.'],
    hints: ['Eight boxes for the name, four for the saved frame. Fill those twelve with anything.', 'This machine stores addresses smallest byte first, so write the address backwards.'],
    finding: ['Stack buffer overflow', 'CWE-121. One missing length check, and a name became an instruction.', 'bounded copies, stack canaries and address randomisation. Better still, a memory-safe language.'],
    build(rig, api) {
      const lo = 0x21 + Math.floor(Math.random() * 31), hi = 0x12 + Math.floor(Math.random() * 12), goal = 0x00400000 | hi << 8 | lo;
      const input = [];
      let runs = 0, over = false;
      const h2 = n => n.toString(16).padStart(2, '0');
      const cells = make('ol', { className: 'cells' }), doors = make('ul', { className: 'exits' });
      cells.setAttribute('aria-label', 'Sixteen bytes of stack memory');
      const box = Array.from({ length: 16 }, () => { const li = make('li'); cells.append(li); return li; });
      const places = [['back to main()', Stack.HOME], ['open_door()', goal], ['nowhere', null]].map(([t, a]) => { const li = make('li', {}, make('b', { textContent: t }), make('span', { textContent: a ? Stack.hex(a) : 'crash' })); doors.append(li); return { li, a }; });
      const draw = () => {
        const { mem, from, ret } = Stack.copy(input);
        box.forEach((li, i) => { li.textContent = from[i] === 'you' && mem[i] === 65 ? 'A' : h2(mem[i]); li.className = `${from[i]} ${i < 8 ? 'name' : i < 12 ? 'frame' : 'ret'}`; });
        const hit = places.find(p => p.a === ret) || places[2];
        places.forEach(p => p.li.classList.toggle('to', p === hit));
        places[2].li.lastChild.textContent = hit === places[2] ? Stack.hex(ret) : 'crash';
        keys.forEach(b => { b.disabled = over || input.length >= 16; });
        undo.disabled = clear.disabled = over || !input.length;
      };
      const add = (...b) => { input.push(...b.slice(0, 16 - input.length)); beep('tick'); draw(); };
      const keys = [button('A', () => add(65)), button('AAAA', () => add(65, 65, 65, 65)), ...mix([lo, hi, 0x40, 0]).map(b => button(h2(b), () => add(b)))];
      const undo = button('Undo', () => { input.pop(); draw(); }), clear = button('Clear', () => { input.length = 0; draw(); });
      const go = button('Run it', () => {
        if (over) return;
        runs++;
        const { ret } = Stack.copy(input), used = input.indexOf(0) < 0 ? input.length : input.indexOf(0);
        if (ret === goal) { over = true; draw(); api.win(`It returned to ${Stack.hex(ret)}. The door opens and nobody typed a password.`, runs); return; }
        if (ret === Stack.HOME) { api.say(used < 8 ? `Hello${used ? ', ' + 'A'.repeat(used) : ''}. It fitted, so nothing happened.` : 'It came home, but the saved frame is scrambled. You are writing past the end now.', used < 8 ? '' : 'good'); beep('tick'); return; }
        const tail = input.slice(12);
        api.say(tail[0] === 0 ? 'Crash. strcpy stops at the first 00, so the rest of your address never arrived.' : tail[0] === 0x40 && tail[1] === hi && tail[2] === lo ? `Crash at ${Stack.hex(ret)}. That is the right address, backwards.` : `Crash. It tried to run whatever is at ${Stack.hex(ret)}.`, 'bad');
        beep('no');
      }, 'btn');
      rig.append(make('pre', { className: 'code', textContent: 'char name[8];\nstrcpy(name, input);  // never checks the length\nreturn;' }),
        make('div', { className: 'mem' }, make('div', { className: 'legend' }, make('span', { textContent: 'name[8]' }), make('span', { textContent: 'saved frame' }), make('span', { textContent: 'return address' })), cells, doors),
        make('div', { className: 'chips keys' }, ...keys, undo, clear), make('div', { className: 'row' }, go));
      draw();
      api.say(`open_door() lives at ${Stack.hex(goal)}.`);
    }
  },

  cipher: {
    name: 'The cipher wheel', line: 'Turn the disc until the noise turns into words', tint: 'teal',
    art: `<path fill="${TEAL}" d="M0 0h240v180H0z"/><path fill="${PETROL}" d="M0 0h240v46H0z"/><circle cx="120" cy="92" r="80" fill="${INK}"/><circle cx="120" cy="92" r="72" fill="${SUN}"/>${Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU; return `<path stroke="${INK}" stroke-width="4" d="M${(120 + Math.cos(a) * 54).toFixed(1)} ${(92 + Math.sin(a) * 54).toFixed(1)}L${(120 + Math.cos(a) * 70).toFixed(1)} ${(92 + Math.sin(a) * 70).toFixed(1)}"/>`; }).join('')}<circle cx="120" cy="92" r="50" fill="${RED}"/><circle cx="120" cy="92" r="34" fill="${PINK}"/><path fill="${INK}" d="M112 34h16l-8 18zM120 76a12 12 0 0 1 6 22l5 18h-22l5-18a12 12 0 0 1 6-22z"/>`,
    brief: ['Two letters were left in the machine. The first uses one wheel, the second uses three in turn.', 'Drag the inner disc, or use the arrow keys. The first message tells you how to read the second.'],
    hints: ['There are only 26 positions. Try them all.', "The animal on the front desk also follows the burglar through the lobby. It isn't a dog.", 'Set the wheels to C, A and T.'],
    finding: ['Homemade encryption', 'CWE-327. A shift has 26 keys, and a repeated word falls to anybody who can guess it.', "use a well-tested library with authenticated encryption, such as AES-GCM. Don't invent your own."],
    build(rig, api) {
      const FIRST = 'THE KEY IS THE ANIMAL THAT SLEEPS ON THE FRONT DESK', SECOND = 'EVERY OLD CIPHER FELL TO SOMEBODY PATIENT';
      let round = 0, keys = [0], secret = [3 + Math.floor(Math.random() * 20)], at = 0, text = Wheel.turn(FIRST, secret), over = false;
      const letters = (r, size, fill) => Array.from({ length: 26 }, (_, i) => `<text transform="rotate(${(i * 360 / 26).toFixed(2)}) translate(0 ${-r})" text-anchor="middle" font-size="${size}" fill="${fill}">${String.fromCharCode(65 + i)}</text>`).join('');
      const disc = make('div', { className: 'disc', tabIndex: 0 });
      disc.innerHTML = `<svg viewBox="-160 -160 320 320" aria-hidden="true"><circle r="156" fill="${INK}"/><circle r="148" fill="${SUN}"/><g class="ring">${letters(125, 19, INK)}</g><g class="inner"><circle r="112" fill="${RED}"/><g class="ring">${letters(88, 17, PINK)}</g><path fill="${PINK}" d="M-9-82h18L0-64z"/><circle r="58" fill="${MAG}"/><path fill="${SUN}" d="M0-34a18 18 0 0 1 9 33l8 34h-34l8-34a18 18 0 0 1 9-33z"/></g><path fill="${INK}" d="M-12-158h24L0-140z"/></svg>`;
      disc.setAttribute('role', 'slider');
      disc.setAttribute('aria-label', 'Cipher wheel');
      disc.setAttribute('aria-valuemin', 0);
      disc.setAttribute('aria-valuemax', 25);
      const inner = $('.inner', disc), coded = make('p', { className: 'coded' }), plain = make('p', { className: 'plain' }), tabs = make('div', { className: 'chips' });
      plain.setAttribute('aria-live', 'polite');
      const L = n => String.fromCharCode(65 + n);
      const paint = (el, t) => { let i = 0; el.replaceChildren(...t.split(' ').flatMap((w, n) => { const s = make('span', { className: 'w' }); [...w].forEach(c => s.append(make('i', { textContent: c, className: keys.length > 1 && i++ % 3 === at ? 'mine' : '' }))); return n ? [' ', s] : [s]; })); };
      const draw = () => {
        inner.style.transform = `rotate(${keys[at] * 360 / 26}deg)`;
        disc.setAttribute('aria-valuenow', keys[at]);
        disc.setAttribute('aria-valuetext', `Pointing at ${L(keys[at])}`);
        paint(coded, text);
        const out = Wheel.turn(text, keys, -1);
        paint(plain, out);
        [...tabs.children].forEach((b, i) => { b.textContent = `Wheel ${i + 1}: ${L(keys[i])}`; b.setAttribute('aria-pressed', i === at); });
        if (over) return;
        if (!round && out === FIRST) {
          over = true;
          api.say("That's a sentence. On to the second letter.", 'good');
          beep('set');
          rig.querySelector('.row').hidden = false;
        }
        if (round && out === SECOND) { over = true; api.win('The key was CAT. You read it, and so could anyone.', 1); }
      };
      const set = v => { if (over) return; const n = (v % 26 + 26) % 26; if (n === keys[at]) return; keys[at] = n; beep('tick'); draw(); };
      let grab = null;
      const angle = e => { const r = disc.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
      disc.addEventListener('pointerdown', e => { grab = { a: angle(e), k: keys[at] }; disc.setPointerCapture(e.pointerId); });
      disc.addEventListener('pointermove', e => { if (!grab) return; let d = angle(e) - grab.a; d = Math.atan2(Math.sin(d), Math.cos(d)); set(grab.k + Math.round(d / TAU * 26)); if (Math.abs(d) > 1.5) grab = { a: angle(e), k: keys[at] }; });
      ['pointerup', 'pointercancel'].forEach(n => disc.addEventListener(n, () => { grab = null; }));
      disc.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (by) { e.preventDefault(); set(keys[at] + by); } });
      const next = button('Read the second letter', () => {
        round = 1; over = false; at = 0; keys = [0, 0, 0];
        text = Wheel.turn(SECOND, [2, 0, 19]);
        next.parentNode.hidden = true;
        tabs.append(...[0, 1, 2].map(i => button('', () => { at = i; draw(); })));
        api.say('Three wheels, three letters. Each wheel turns every third letter.');
        draw();
        disc.focus({ preventScroll: true });
      }, 'btn');
      const row = make('div', { className: 'row', hidden: true }, next);
      rig.append(make('div', { className: 'wheelrow' }, disc, make('div', { className: 'words' }, coded, plain)), tabs, row);
      draw();
      api.say('Turn the disc. Watch the lower line.');
    }
  }
};

/* ---------- the room ---------- */
const Arcade = (() => {
  const cabs = $('#cabs'), stage = $('#stage');
  let stop = null, now = '';
  const buttons = {};
  MACHINES.forEach(id => {
    const m = GAMES[id], b = make('button', { type: 'button', className: `cab ${m.tint}` });
    b.innerHTML = `<span class="marquee"></span><svg viewBox="0 0 240 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${m.art}</svg><span class="deck" aria-hidden="true"><i></i><i></i><i></i></span><span class="blurb"></span><span class="won">Beaten</span>`;
    $('.marquee', b).textContent = m.name;
    $('.blurb', b).textContent = m.line;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => open(id));
    cabs.append(b);
    buttons[id] = b;
  });
  const marks = () => MACHINES.forEach(id => { const won = id in Job.s.arcade; buttons[id].classList.toggle('beaten', won); $('.won', buttons[id]).hidden = !won; });
  function open(id, stay) {
    stop?.();
    stop = null;
    now = id;
    const m = GAMES[id], rig = make('div', { className: 'rig' }), body = make('div', { className: 'machine' }), say = make('p', { className: 'say' });
    say.setAttribute('role', 'status');
    rig.append(body, say);
    const list = make('ul', { className: 'hints' }), help = make('div', { className: 'help' });
    let given = 0;
    const hint = button('Give me a hint', () => { list.append(make('li', { textContent: m.hints[given++] })); hint.textContent = 'Another hint'; hint.hidden = given === m.hints.length; });
    const again = button('Start again', () => open(id, true));
    help.append(hint, again);
    const [title, text, fix] = m.finding, card = make('div', { className: 'finding', hidden: true }), next = make('p', { className: 'onward', hidden: true });
    card.innerHTML = `<svg class="digit" viewBox="0 0 70 70" aria-hidden="true"><circle cx="35" cy="35" r="33" fill="${INK}"/><circle cx="35" cy="35" r="26" fill="${RED}"/><path fill="${PINK}" d="M30 46L18 34l6-6 6 6 16-16 6 6z"/></svg>`;
    card.append(make('h4', { textContent: title }), make('p', { textContent: text }), make('p', {}, make('b', { textContent: 'Fix: ' }), fix));
    stage.replaceChildren(make('div', { className: 'brief' }, make('h3', { textContent: m.name }), ...m.brief.map(t => make('p', { textContent: t })), list, help, card, next), rig);
    stage.hidden = false;
    stage.className = `job stage ${m.tint}`;
    Object.entries(buttons).forEach(([k, b]) => b.setAttribute('aria-pressed', k === id));
    const api = {
      say: (t, mood) => say_(stage, t, mood),
      again: () => { again.textContent = 'Try again'; again.focus({ preventScroll: true }); },
      win(t, score) {
        const first = !(id in Job.s.arcade), old = Job.s.arcade[id];
        Job.s.arcade[id] = first ? score : ['keypad', 'stack'].includes(id) ? Math.min(old, score) : Math.max(old, score);
        Job.save();
        Job.draw();
        if (Job.s.open) Job.report();
        marks();
        api.say(t, 'good');
        beep('win');
        burst(rig);
        card.hidden = false;
        hint.hidden = true;
        again.textContent = 'Play it again';
        const left = MACHINES.filter(x => !(x in Job.s.arcade));
        next.hidden = false;
        next.replaceChildren(left.length ? button(`Next: ${GAMES[left[0]].name}`, () => open(left[0]), 'btn') : make('b', { textContent: 'All six beaten. The arcade is yours.' }));
        if (first) toast(left.length ? `Machine beaten. ${left.length} to go.` : 'All six machines beaten.');
      }
    };
    stop = m.build(body, api) || null;
    beep('set');
    if (!stay) { stage.focus({ preventScroll: true }); stage.scrollIntoView({ block: 'start' }); }
  }
  const say_ = (box, t, mood) => say(box, t, mood);
  marks();
  return { open, get now() { return now; } };
})();
window.Arcade = Arcade;
}
