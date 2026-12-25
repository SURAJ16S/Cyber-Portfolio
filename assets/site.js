/* Shared state, the building, the lift, the radio. Puzzles live in jobs.js. */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Rooms from the top floor down. The digits spell the vault code. */
const ROOMS = [
  { id: '4', digit: '4', name: 'Broken object level authorisation', place: 'Case room' },
  { id: '3', digit: '4', name: 'Pin tumbler, standard pins', place: 'Workshop' },
  { id: '2', digit: '3', name: 'Fast, unsalted password hash', place: 'Records room' },
  { id: '1', digit: '8', name: 'Credentials sent in cleartext', place: 'Switch room' },
  { id: '0', digit: '0', name: 'SQL injection', place: 'Front desk' }
];
const STASH = ['flag{view_source_is_recon}', 'flag{console_is_a_backdoor}', 'flag{always_bring_a_torch}', 'flag{root_shell_granted}'];

const MACHINES = ['keypad', 'painting', 'mail', 'wall', 'stack', 'cipher'];

const Job = {
  key: 'bagul-job',
  s: { solved: {}, stash: [], start: 0, time: 0, open: false, hints: 0, slips: 0, out: -1, arcade: {} },
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(this.key));
      if (!d || typeof d !== 'object') return;
      ROOMS.forEach(r => { if (['cracked', 'favour'].includes(d.solved?.[r.id])) this.s.solved[r.id] = d.solved[r.id]; });
      this.s.stash = STASH.filter(f => Array.isArray(d.stash) && d.stash.includes(f));
      this.s.start = Number(d.start) || 0;
      this.s.time = Number(d.time) || 0;
      this.s.open = d.open === true;
      this.s.hints = Number(d.hints) || 0;
      this.s.slips = Number(d.slips) || 0;
      this.s.out = Number.isInteger(d.out) ? d.out : -1;
      MACHINES.forEach(m => { const v = d.arcade?.[m]; if (Number.isFinite(v)) this.s.arcade[m] = v; });
    } catch { /* private mode or damaged save: start fresh */ }
  },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.s)); } catch { /* storage blocked */ } },
  count() { return Object.keys(this.s.solved).length; },
  cracked() { return Object.values(this.s.solved).filter(v => v === 'cracked').length; },
  beaten() { return Object.keys(this.s.arcade).length; },
  /* Rank, and the one thing that would raise it. */
  rank() {
    const n = this.cracked(), { hints, out } = this.s;
    if (n === 5 && !hints && out === 0) return this.beaten() === MACHINES.length ? ['Phantom', 'Even the cat has no idea you were here.'] : ['Ghost', 'Beat all six arcade machines to become a Phantom.'];
    if (n === 5 && !hints) return ['Master thief', out < 0 ? 'Finish the getaway unseen to become a Ghost.' : 'Get away without being spotted to become a Ghost.'];
    if (n === 5) return ['Cat burglar', 'Crack all five without hints to rank higher.'];
    if (n >= 3) return ['Safe cracker', `Crack ${5 - n} more yourself to rank higher.`];
    if (n >= 1) return ['Lookout', 'Crack three rooms yourself to rank higher.'];
    return ['Getaway driver', 'Somebody has to wait in the van. Crack a room to rank higher.'];
  },
  begin() { if (!this.s.start) { this.s.start = Date.now(); this.save(); } },
  solve(id, how = 'cracked') {
    if (this.s.solved[id]) return;
    this.begin();
    this.s.solved[id] = how;
    this.save();
    this.draw();
    beep('win');
    const left = 5 - this.count();
    toast(left ? `Digit found: ${ROOMS.find(r => r.id === id).digit}. ${left} to go.` : 'All five digits. Get to the vault.');
  },
  draw() {
    $$('#slots i').forEach((el, i) => {
      const got = this.s.solved[ROOMS[i].id];
      el.textContent = got ? ROOMS[i].digit : '?';
      el.classList.toggle('got', !!got);
    });
    $('#codeText').textContent = `${this.count()} of 5 digits found`;
    ROOMS.forEach((r, i) => {
      const got = !!this.s.solved[r.id];
      $$(`.win[data-f="${r.id}"]`).forEach(w => w.classList.toggle('lit', got));
      $$('#lift a')[i + 1].classList.toggle('done', got);
      const job = $(`#job${r.id}`);
      $('.finding', job).hidden = !got;
      $('.help', job).hidden = got;
    });
    $('#lift a[href="#arcade"]').classList.toggle('done', this.beaten() === MACHINES.length);
    $('#lift a[href="#vault"]').classList.toggle('done', this.s.open);
    Hero.set(this.count(), this.s.open);
    $('#stashCount').textContent = `Hidden stashes: ${this.s.stash.length} of ${STASH.length}`;
    if (!this.s.open) $('#vaultSay').textContent = `You have ${this.count()} of 5 digits.`;
  },
  stash(flag) {
    if (!STASH.includes(flag)) return 'bad';
    if (this.s.stash.includes(flag)) return 'old';
    this.s.stash.push(flag);
    this.save();
    this.draw();
    beep('win');
    return 'new';
  }
};

/* ---------- small feedback ---------- */
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('up');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('up'), 3800);
}
/* Wrong moves go on the record, until the vault is open. */
function say(job, msg, mood = '') {
  if (mood === 'bad' && !Job.s.open && job.dataset.room) { Job.s.slips++; Job.save(); }
  const el = $('.say', job);
  el.textContent = msg;
  el.className = 'say ' + mood;
}
let audio = null, soundOn = false;
const NOTES = { tick: [[900, 0, .03]], set: [[320, 0, .06], [640, .05, .09]], no: [[140, 0, .16]], win: [[392, 0, .12], [523, .1, .12], [784, .2, .26]] };
function beep(kind) {
  if (!soundOn || !audio) return;
  for (const [f, at, len] of NOTES[kind]) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(.16, t);
    g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + len);
  }
}
$('#soundBtn').addEventListener('click', e => {
  soundOn = !soundOn;
  if (soundOn) { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume().then(() => { if (soundOn) Music.start(); }); } else Music.stop();
  e.currentTarget.setAttribute('aria-pressed', soundOn);
});

/* ---------- drawn parts that are easier to count than to type ---------- */
const NS = 'http://www.w3.org/2000/svg';
function shape(parent, tag, attrs) {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  parent.append(el);
  return el;
}
for (let i = 0; i < 12; i++) {
  const a = i / 12 * Math.PI * 2;
  shape($('#bolts'), 'circle', { cx: 260 + Math.cos(a) * 179, cy: 260 + Math.sin(a) * 179, r: 10 });
}

/* The tool wall: name, job, drawing on a 100 unit peg. P plum, R red, K pink. */
const P = '#2a0f2c', R = '#f2472d', K = '#fff0dc';
const TOOLS = [
  ['Burp Suite', 'Intercepts web traffic', `<path fill="${P}" d="M42 8h16v84H42z"/><path fill="${R}" d="M2 24h30V12l20 20-20 20V40H2zM98 60H68V48L48 68l20 20V76h30z"/>`],
  ['Nmap', 'Maps hosts and ports', `<path fill="${P}" d="M2 50q48-54 96 0-48 54-96 0z"/><circle cx="50" cy="50" r="20" fill="${K}"/><circle cx="50" cy="50" r="10" fill="${R}"/>`],
  ['Wireshark', 'Reads packets off the wire', `<path fill="${P}" d="M14 72C20 34 48 8 84 6 68 28 70 52 82 72z"/><path fill="${R}" d="M0 72q12-12 25 0t25 0 25 0 25 0v20H0z"/>`],
  ['Nessus', 'Scans for known flaws', `<path fill="${P}" d="M60 64l12-12 26 30-12 14z"/><circle cx="42" cy="40" r="36" fill="${P}"/><circle cx="42" cy="40" r="26" fill="${K}"/><path fill="${R}" d="M36 24h12v10h10v12H48v10H36V46H26V34h10z"/>`],
  ['Metasploit', 'Runs and manages exploits', `<path fill="none" stroke="${P}" stroke-width="14" d="M70 98V34C70 2 28 2 24 34"/><path fill="${R}" d="M12 30h24l-6 22-6-9-9 8zM60 62h20v36H60z"/>`],
  ['OWASP ZAP', 'Tests running web apps', `<circle cx="50" cy="50" r="46" fill="${P}"/><path fill="${R}" d="M58 6L22 56h24l-8 38 42-52H54z"/>`],
  ['John the Ripper', 'Cracks password hashes', `<path fill="${K}" stroke="${P}" stroke-width="5" d="M40 4q30 18 24 58H40z"/><path fill="${P}" d="M30 60h40v9H30z"/><path fill="${R}" d="M40 69h20v28H40z"/>`],
  ['Nikto', 'Checks web server setup', `<path fill="${P}" d="M8 8h84v22H8zM8 38h84v22H8zM8 68h84v22H8z"/><circle cx="20" cy="19" r="5" fill="${K}"/><circle cx="20" cy="79" r="5" fill="${K}"/><path fill="${R}" d="M50 26l26 48H24z"/><path fill="${K}" d="M47 44h6v14h-6zM47 62h6v6h-6z"/>`],
  ['Hydra', 'Tries logins in parallel', `<path fill="none" stroke="${P}" stroke-width="13" d="M50 98V62M50 70C50 44 16 62 16 28M50 70c0-26 34-8 34-42M50 64V20"/><path fill="${R}" d="M2 28L16 8l14 20zM36 20L50 0l14 20zM70 28L84 8l14 20z"/>`],
  ['ffuf', 'Finds hidden paths', `<path stroke="${P}" stroke-width="7" d="M50 2v96M2 50h96M16 16l68 68M84 16L16 84M31 5l38 90M69 5L31 95M5 31l90 38M95 31L5 69"/><circle cx="50" cy="50" r="29" fill="${R}"/><path fill="${P}" d="M36 42h9v10h-9zM55 42h9v10h-9z"/>`],
  ['Hashcat', 'Cracks hashes on the GPU', `<path fill="${P}" d="M10 4l24 20h32L90 4v54q-6 36-40 38Q16 94 10 58z"/><path fill="${R}" d="M24 46l20 6-16 10zM76 46l-20 6 16 10z"/><path stroke="${K}" stroke-width="4" d="M44 70h14M42 79h14M47 65l-3 19M55 65l-3 19"/>`],
  ['Empty peg', 'For whatever I learn next', `<path fill="none" stroke="${P}" stroke-width="4" stroke-dasharray="9 7" d="M30 34a20 20 0 1 1 40 0c0 18-20 16-20 34M50 82v6"/>`]
];
$('#wall').innerHTML = TOOLS.map(([n, d, art]) => `<div class="tool"><svg viewBox="0 0 100 100" aria-hidden="true">${art}</svg><strong>${n}</strong><span>${d}</span></div>`).join('');

/* ---------- torch ---------- */
{
  const scene = $('#scene'), svg = $('svg', scene), lights = [$('#beamC'), $('#glow'), $('#beamR')];
  let held = false, seen = true, raf = 0;
  const aim = (x, y) => lights.forEach(c => { c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); });
  const wander = t => {
    raf = 0;
    if (held || !seen) return;
    aim(380 + Math.sin(t / 2300) * 110, 520 + Math.cos(t / 3700) * 250);
    raf = requestAnimationFrame(wander);
  };
  const go = () => { if (!calm && !raf) raf = requestAnimationFrame(wander); };
  const point = e => {
    held = true;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    aim(p.x, p.y);
  };
  scene.addEventListener('pointermove', point);
  scene.addEventListener('pointerdown', point);
  scene.addEventListener('pointerleave', () => { held = false; go(); });
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
  watch.observe(scene);
}

/* ---------- lift ---------- */
{
  const floors = $$('[data-floor]'), links = $$('#lift a');
  let queued = false;
  const ride = () => {
    queued = false;
    const mid = innerHeight * .45;
    let at = 0;
    floors.forEach((f, i) => { if (f.getBoundingClientRect().top <= mid) at = i; });
    $('#lift').style.setProperty('--i', at);
    links.forEach((a, i) => i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(ride); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  ride();
}

/* ---------- contact ---------- */
const MAIL = 'surajbagul240305@gmail.com';
$('#contact').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#cfName').value.trim(), email = $('#cfEmail').value.trim(), msg = $('#cfMsg').value.trim();
  location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Portfolio contact from ' + name)}&body=${encodeURIComponent(`${msg}\n\n${name}\n${email}`)}`;
  $('#cfNote').textContent = `Your mail app should be open now. If it isn't, write to ${MAIL}.`;
});

/* ---------- radio ---------- */
{
  const radio = $('#radio'), btn = $('#radioBtn'), log = $('#log'), cmd = $('#cmd');
  const past = [];
  let at = 0;
  const out = (text, cls = '') => {
    const d = document.createElement('div');
    d.textContent = text;
    d.className = cls;
    log.append(d);
    log.scrollTop = log.scrollHeight;
  };
  const show = on => {
    radio.hidden = !on;
    btn.setAttribute('aria-expanded', on);
    (on ? cmd : btn).focus({ preventScroll: true });
  };
  const goTo = id => $(id).scrollIntoView();
  const FLOORS = { r: '#roof', roof: '#roof', 4: '#work', 3: '#tools', 2: '#records', 1: '#stack', g: '#desk', a: '#arcade', arcade: '#arcade', b: '#vault', vault: '#vault' };
  const COMMANDS = {
    help: () => out('whoami      who I am\nabout       what I want\nskills      what I can do\ncerts       what I have passed\nls          list projects\nopen NAME   jump to a project\ngo FLOOR    r 4 3 2 1 g a b\narcade      list the machines\nplay NAME   start a machine\ncode        digits so far\nrank        your standing\nstash       hidden flags\nsubmit FLAG hand one in\nresume      ask for my resume\nclear       wipe the log'),
    whoami: () => out('You: an intruder with good taste.\nMe: Suraj Bagul, penetration tester and full-stack developer, B.Tech CE 2027.'),
    about: () => out('I want a penetration testing role, finding holes and hardening systems before someone finds them the hard way.'),
    skills: () => out('Pentesting and recon, security tooling, MERN, Python, Bash, SQL, C, C++, Java, Linux, networking, DBMS, Power BI.'),
    certs: () => out('CNSP, CAPIE, Offensive Security Junior, Wireshark In-Depth, Jenkins Hacking Handbook, XSS Survival Guide, CompTIA ITF, IP Addressing and Subnetting, TryHackMe paths.'),
    ls: () => out($$('[data-names]').map(e => e.dataset.names.split(' ')[0]).join('\n')),
    open: arg => {
      const want = arg.toLowerCase();
      const hit = want && $$('[data-names]').find(e => e.dataset.names.split(' ').some(n => n.startsWith(want)));
      if (!hit) return out(want ? `No project called "${arg}". Try ls.` : 'Open what? Try: open ultimacon', 'no');
      hit.scrollIntoView({ block: 'center' });
      hit.classList.remove('hit');
      requestAnimationFrame(() => hit.classList.add('hit'));
      out(`Found ${$('h3,strong', hit).textContent}.`);
    },
    go: arg => FLOORS[arg.toLowerCase()] ? goTo(FLOORS[arg.toLowerCase()]) : out('Floors: r 4 3 2 1 g a b', 'no'),
    code: () => out(ROOMS.map(r => Job.s.solved[r.id] ? r.digit : '?').join(' ')),
    rank: () => out(Job.rank().join('. ')),
    arcade: () => out(MACHINES.map(m => `${m.padEnd(10)}${m in Job.s.arcade ? 'beaten' : 'not beaten yet'}`).join('\n')),
    play: arg => { const m = arg && MACHINES.find(x => x.startsWith(arg.toLowerCase())); if (m) { out(`Coin in. Starting ${m}.`); Arcade.open(m); } else out(`Machines: ${MACHINES.join(', ')}`, 'no'); },
    stash: () => out(`${Job.s.stash.length} of ${STASH.length} found.\n1. Read the page source.\n2. Check the browser console.\n3. Shine the torch on floor 1.\n4. An old arcade cheat code.`),
    submit: arg => {
      const r = Job.stash(arg.trim());
      out({ bad: 'Not one of mine.', old: 'You already handed that in.', new: `Good find. ${Job.s.stash.length} of ${STASH.length}.` }[r], r === 'bad' ? 'no' : '');
    },
    resume: () => out(`Write to ${MAIL} and I'll send the full version.`),
    sudo: () => out('Permission denied. Logged, dated and laughed at.', 'no'),
    clear: () => log.replaceChildren()
  };
  COMMANDS.flags = COMMANDS.stash;
  $('#radioForm').addEventListener('submit', e => {
    e.preventDefault();
    const line = cmd.value.trim();
    cmd.value = '';
    if (!line) return;
    past.push(line);
    at = past.length;
    out('> ' + line, 'you');
    const [head, ...rest] = line.split(/\s+/);
    const name = head.toLowerCase();
    if (Object.hasOwn(COMMANDS, name)) COMMANDS[name](rest.join(' '));
    else out(`Didn't catch "${head}". Try help.`, 'no');
  });
  cmd.addEventListener('keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
    cmd.value = past[at] || '';
  });
  btn.addEventListener('click', () => show(radio.hidden));
  $('#radioX').addEventListener('click', () => show(false));

  const CHEAT = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let step = 0;
  addEventListener('keydown', e => {
    const typing = e.target.closest?.('input,textarea');
    if (e.key === 'Escape' && !radio.hidden) return show(false);
    if (typing) return;
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return show(true); }
    step = e.key === CHEAT[step] ? step + 1 : e.key === CHEAT[0] ? 1 : 0;
    if (step === CHEAT.length) { step = 0; toast(Job.stash(STASH[3]) === 'new' ? `Cheat code accepted. ${STASH[3]}` : 'You already used that one.'); }
  });
  out('You made it onto the roof. Type help, or ask for a floor: go 4');
}
/* TryHackMe's live badge covers the paper one. They refuse to load it on a page opened from a file. */
if (location.protocol.startsWith('http')) {
  const box = $('.thm'), f = document.createElement('iframe');
  f.title = 'Live TryHackMe badge for 6u9spl017';
  f.loading = 'lazy';
  f.referrerPolicy = 'no-referrer';
  f.setAttribute('scrolling', 'no');
  f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
  f.src = box.dataset.badge;
  box.append(f);
}
console.log('%cYou checked the console. Of course you did.', 'font:700 18px sans-serif;color:#f2472d');
console.log(`Stash 2 of 4: ${STASH[1]}\nOpen the radio (press /) and type: submit ${STASH[1]}`);
