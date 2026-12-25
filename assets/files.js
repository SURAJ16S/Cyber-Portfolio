/* The sealed files: small working copies of three private projects.
   The rules (Engine, Matcher, Wrap) don't touch the page. The demos below them do. */
'use strict';

/* NextGen IDS/IPS. Same scoring steps and settings as the engine's proxy/ips_policy.go:
   severity x confidence x category, less for repeats, more for mixing, halving every two minutes. */
const Engine = {
  CUT: 40, BLOCK: 100, HALF: 120, WINDOW: 10, CORROBORATE: 60,
  KINDS: {
    page: { say: 'An ordinary page. Let through.' },
    sqli: { name: 'SQL injection', base: 25, weight: 1.2, cuts: true },
    xss: { name: 'Cross-site scripting', base: 25, weight: 1.2, cuts: true },
    path: { name: 'Path traversal', base: 25, weight: 1.2 },
    odd: { name: 'Odd request', base: 12, weight: 1, sure: .95, ml: true },
    bad: { name: 'Known bad address', points: 50, blocks: true }
  },
  fresh: () => ({ score: 0, at: 0, hits: {}, rule: -Infinity, blocked: false }),
  score: (s, now) => s.score * 2 ** (-(now - s.at) / Engine.HALF),
  send(s, kind, now) {
    if (s.blocked) return { act: 'blocked', points: 0 };
    const k = Engine.KINDS[kind];
    if (!k.name) return { act: 'pass', points: 0 };
    s.score = Engine.score(s, now);
    s.at = now;
    for (const c in s.hits) if (!(s.hits[c] = s.hits[c].filter(t => t > now - Engine.WINDOW)).length) delete s.hits[c];
    const again = s.hits[kind]?.length || 0;
    (s.hits[kind] ||= []).push(now);
    const mix = 1 + (Object.keys(s.hits).length - 1) * .2;
    let points = (k.points ?? k.base * k.weight * (k.sure || 1)) * ([1, .5, .25][again] || 0) * mix;
    if (k.ml) points *= .5; else s.rule = now;
    const alone = k.ml && now - s.rule > Engine.CORROBORATE;
    s.score += points;
    if (Object.values(s.hits).flat().length >= 10) s.score += 50;
    const act = alone ? 'watch' : k.blocks || s.score >= Engine.BLOCK ? 'block' : k.ml || k.cuts || s.score >= Engine.CUT ? 'cut' : 'watch';
    s.blocked = act === 'block';
    return { act, points, again, alone };
  }
};

/* White Rabbit. Same matching as voice_commands.py: clean up, exact start, then closest start at 70% or better. */
const Matcher = {
  COMMANDS: ['add goal', 'read screen', "what's on screen", 'what is on screen', 'status', 'help', 'stop listening', 'start listening', 'minimize', 'hide', 'mute', 'unmute', 'clear goals', 'list goals'],
  clean: t => t.toLowerCase().trim().replace(/\b(um|uh|like|okay|so|well|please|could you|can you)\b/g, '').replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim(),
  /* Python's difflib ratio: twice the matching letters over the total. */
  ratio(a, b) {
    const same = (a0, a1, b0, b1) => {
      let best = 0, x = 0, y = 0;
      for (let i = a0; i < a1; i++) for (let j = b0; j < b1; j++) {
        let n = 0;
        while (i + n < a1 && j + n < b1 && a[i + n] === b[j + n]) n++;
        if (n > best) [best, x, y] = [n, i, j];
      }
      return best && best + same(a0, x, b0, y) + same(x + best, a1, y + best, b1);
    };
    return a.length + b.length ? 2 * same(0, a.length, 0, b.length) / (a.length + b.length) : 1;
  },
  parse(text) {
    const words = Matcher.clean(text).split(' ').filter(Boolean);
    const cut = c => { const n = c.split(' ').length; return [words.slice(0, n).join(' '), words.slice(n).join(' '), n]; };
    const exact = Matcher.COMMANDS.find(c => cut(c)[0] === c);
    if (exact) return { command: exact, args: cut(exact)[1], like: 1 };
    let best = { command: null, like: 0 };
    for (const c of Matcher.COMMANDS) {
      const [head, args, n] = cut(c);
      if (n > words.length) continue;
      const like = Matcher.ratio(head, c);
      if (like > best.like) best = { command: c, args, like };
    }
    return best.like >= .7 ? best : { command: null, near: best.command, like: best.like };
  }
};

/* Arcanum. Same two wraps as Layer2Mac.ts and Layer4Crypto.ts, using the browser's own cryptography.
   The secret is random here. In Arcanum it is meant to come from the key exchange. */
const Wrap = {
  MACS: ['02:00:5E:10:00:01', '02:00:5E:10:00:02'],
  async key(tail, turns, secret) {
    const pair = Wrap.MACS.map(m => m.replace(/\W/g, '')).sort().join('_');
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(`${pair}_${tail}`), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: secret, iterations: turns, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async seal(text) {
    const secret = crypto.getRandomValues(new Uint8Array(32));
    const keys = [await Wrap.key('SECURE_ENTROPY_SEED_V1_ARCANUM_SALT', 10000, secret), await Wrap.key('ARCANUM_L4_SALT', 5000, secret)];
    const ivs = keys.map(() => crypto.getRandomValues(new Uint8Array(12)));
    const one = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: ivs[0] }, keys[0], new TextEncoder().encode(text)));
    const two = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: ivs[1] }, keys[1], one));
    return { keys, ivs, one, two };
  },
  async open({ keys, ivs, two }) {
    const one = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivs[1] }, keys[1], two);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivs[0] }, keys[0], one));
  }
};

if (typeof module !== 'undefined') module.exports = { Engine, Matcher, Wrap };
else {
  const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
  const tell = (el, text, mood = '') => { el.textContent = text; el.className = `say ${mood}`; };

  /* A link to a file opens it, wherever the link is. */
  const unseal = () => { const f = /^#file-\w+$/.test(location.hash) && $(location.hash); if (f) { f.open = true; f.scrollIntoView(); } };
  $$('a[href^="#file-"]').forEach(a => a.addEventListener('click', () => { $(a.hash).open = true; }));
  addEventListener('hashchange', unseal);
  unseal();

  /* Get yourself blocked */
  {
    const say = $('#ipsSay'), fill = $('#ipsFill'), num = $('#ipsScore'), again = $('#ipsNew'), log = $('#ipsLog'), sends = $$('#ips [data-send]');
    const clock = () => performance.now() / 1000;
    let s = Engine.fresh(), tick = 0;
    const draw = () => {
      const v = Engine.score(s, clock());
      num.textContent = Math.round(v);
      fill.setAttribute('width', Math.min(300, v * 2.4));
      fill.setAttribute('class', v >= Engine.BLOCK || s.blocked ? 'hot' : v >= Engine.CUT ? 'warm' : '');
      if (v < .5) { clearInterval(tick); tick = 0; }
    };
    sends.forEach(b => b.addEventListener('click', () => {
      const kind = b.dataset.send, k = Engine.KINDS[kind], r = Engine.send(s, kind, clock());
      const worth = r.again ? ` Same trick again, so only ${Math.round(r.points)} points.` : ` ${Math.round(r.points)} points.`;
      const text = {
        pass: k.say,
        watch: r.alone ? `Only a model thinks this is odd. It gets written down, because models can't cut anyone off on their own.` : `${k.name} spotted and logged.${worth}`,
        cut: k.ml ? 'A model finds this odd, and a rule caught you a moment ago. Connection cut.' : `${k.name}. Connection cut.${worth}`,
        block: k.blocks ? 'This address is on a public threat list. Blocked for an hour.' : `${k.name}, on top of the rest. Address blocked for five minutes.`
      }[r.act];
      tell(say, text, { cut: 'bad', block: 'bad', pass: 'good' }[r.act]);
      log.prepend(make('li', { className: r.act, textContent: `${k.name || 'Page'}: ${{ pass: 'let through', watch: 'logged', cut: 'cut', block: 'blocked' }[r.act]}` }));
      while (log.children.length > 5) log.lastChild.remove();
      if (r.act === 'block') { again.hidden = false; again.focus({ preventScroll: true }); sends.forEach(x => { x.disabled = true; }); }
      draw();
      if (!tick) tick = setInterval(draw, 1000);
    }));
    again.addEventListener('click', () => {
      s = Engine.fresh(); log.replaceChildren(); again.hidden = true;
      sends.forEach(x => { x.disabled = false; });
      sends[0].focus({ preventScroll: true });
      tell(say, 'New address, clean record. Send something.');
      draw();
    });
  }

  /* Wrap a message */
  {
    const form = $('#wrap'), inp = $('#wrapText'), say = $('#wrapSay'), flip = $('#wrapFlip'), open = $('#wrapOpen'), one = $('#wrapOne'), two = $('#wrapTwo');
    const show = b => btoa(String.fromCharCode(...b));
    let box = null, bent = false;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const text = inp.value.trim();
      if (!text) return tell(say, 'Type a message first.', 'bad');
      if (!globalThis.crypto?.subtle) return tell(say, 'This browser only allows encryption on a secure page (https).', 'bad');
      box = await Wrap.seal(text); bent = false;
      one.textContent = show(box.one); two.textContent = show(box.two);
      flip.disabled = open.disabled = false;
      tell(say, 'Wrapped twice. Only the second wrap would leave your device.');
    });
    flip.addEventListener('click', () => {
      box.two[0] ^= 1; bent = !bent;
      two.textContent = show(box.two);
      tell(say, bent ? 'One bit changed in transit. Now try to open it.' : 'You changed the bit back.');
    });
    open.addEventListener('click', async () => {
      try { tell(say, `Opened: ${await Wrap.open(box)}`, 'good'); }
      catch { tell(say, 'Refused. AES-GCM noticed the change, so nothing gets shown.', 'bad'); }
    });
  }

  /* Talk to the rabbit */
  {
    const form = $('#talk'), inp = $('#talkText'), say = $('#talkSay'), heard = $('#talkHeard'), list = $('#goals');
    const add = text => { const id = `goal${list.children.length}${Date.now()}`; list.append(make('li', {}, make('input', { type: 'checkbox', id }), make('label', { htmlFor: id, textContent: text }))); };
    const goals = () => $$('li', list).map(li => ({ li, text: li.textContent, done: $('input', li).checked }));
    const REPLY = {
      'add goal': a => { if (!a) return 'What goal would you like to add?'; if (list.children.length > 5) return 'This little copy holds six goals. Tick some and say "clear goals".'; add(a); return `Goal added: ${a}`; },
      'read screen': () => `Screen text: ${document.title}`,
      status: () => `Active window: ${document.title}.`,
      help: () => 'Say "add goal" to add a new goal to the tracker. Say "read screen" to read the current screen text aloud. And more.',
      'stop listening': () => 'Voice recognition paused. Say start listening or press Control Shift V to resume.',
      'start listening': () => 'Voice recognition resumed.',
      minimize: () => 'Minimizing White Rabbit.',
      mute: () => 'Microphone muted.',
      unmute: () => 'Microphone unmuted.',
      'clear goals': () => { goals().forEach(g => g.done && g.li.remove()); return 'Completed goals cleared.'; },
      'list goals': () => { const g = goals(); return g.length ? `${g.filter(x => x.done).length} of ${g.length} goals completed. ${g.map(x => `${x.text}: ${x.done ? 'done' : 'pending'}`).join('. ')}` : 'No goals set.'; }
    };
    REPLY["what's on screen"] = REPLY['what is on screen'] = REPLY['read screen'];
    REPLY.hide = REPLY.minimize;
    const hear = text => {
      if (!Matcher.clean(text)) return tell(say, 'Silence. Type what the microphone heard.', 'bad');
      const m = Matcher.parse(text), pct = Math.floor(m.like * 100);
      heard.textContent = m.command ? (m.like === 1 ? `Exact match: "${m.command}"` : `Closest command: "${m.command}", ${pct}% alike`) : m.near ? `Closest command: "${m.near}", only ${pct}% alike` : 'Nothing close';
      tell(say, m.command ? REPLY[m.command](m.args) : 'It needs 70% to act, so it stays quiet.', m.command ? 'good' : '');
    };
    form.addEventListener('submit', e => { e.preventDefault(); hear(inp.value); });
    $$('[data-say]').forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.say; hear(inp.value); }));
    add('enumerate subdomains');
  }
}
