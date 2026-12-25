/* Writes the four other worlds from the content in Portfolio-Cyber.html.
   Run after changing that page:  node tools/build.js
   Each world's page layout lives in tools/worlds/, its look and motion in assets/worlds/. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const page = read('Portfolio-Cyber.html'), site = read('assets/site.js');

const one = (re, from = page) => { const m = from.match(re); if (!m) throw Error(`Content not found: ${re}`); return m[1].trim(); };
const all = (re, from = page) => [...from.matchAll(re)].map(m => m.slice(1));
const items = html => all(/<li><span>(.*?)<\/span><\/li>|<li>(.*?)<\/li>/g, html).map(m => m[0] || m[1]);

const data = {
  lead: one(/<p class="line1">(.*?)<\/p>/), more: one(/<p class="line2">(.*?)<\/p>/),
  proof: all(/<span>(.*?)<\/span>/g, one(/<div class="proof">(.*?)<\/div>/)).flat(),
  projects: all(/<article class="case \w+" id="case-(\w+)"[\s\S]*?<h3>(.*?)<\/h3><p class="kind">(.*?)<\/p><p>(.*?)<\/p><div class="links">(.*?)<\/div>/g)
    .map(([id, name, kind, text, links]) => ({ id, name, kind, text, links: links.replace('href="#file-', 'href="Portfolio-Cyber.html#file-') })),
  tools: all(/^\s+\['([^']+)', '([^']+)', `/gm, site).filter(t => t[0] !== 'Empty peg'),
  uses: all(/<span>(.*?)<\/span>/g, one(/<p class="trade">(.*?)<\/p>/)).flat(),
  rank: one(/<div class="big"><b>(.*?)<\/b>/), rankText: one(/<div class="big"><b>.*?<\/b>([\s\S]*?)\n/),
  feats: all(/<div><b>(.*?)<\/b>(.*?)<\/div>/g, one(/<div class="feats">([\s\S]*?)<h3 class="sub">/)),
  courses: items(one(/<ul class="drawers">(.*?)<\/ul>/)),
  stack: all(/<div class="panel"><h3>(.*?)<\/h3><ul>(.*?)<\/ul><\/div>/g).map(([name, list]) => ({ name, list: items(list) })),
  ways: one(/<ul class="ways">(.*?)<\/ul>/), github: one(/href="(https:\/\/github\.com\/[^"\/]+)"/)
};
if (data.projects.length !== 10 || data.tools.length !== 11 || data.stack.length !== 3 || data.feats.length !== 4) throw Error('The heist page changed shape. Check the patterns in tools/build.js.');

const WORLDS = [
  ['Portfolio-Cyber', 'Heist', '<path d="M3 9c3-3 6-2 9 0 3-2 6-3 9 0 0 6-6 8-9 4-3 4-9 2-9-4z"/><path d="M7 10h2M15 10h2"/>'],
  ['detective', 'Detective', '<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/>'],
  ['museum', 'Museum', '<path d="M9 3h6M10 3c0 4-5 5-5 11 0 4 3 7 7 7s7-3 7-7c0-6-5-7-5-11M12 9l-2 4 4 3-2 4"/>'],
  ['lighthouse', 'Lighthouse', '<path d="M9 21l1-13h4l1 13zM9 8h6V4H9zM6 21h12M4 4l3 1M4 8l3-1M20 4l-3 1M20 8l-3-1"/>'],
  ['lab', 'Weapons lab', '<path d="M12 2c3 3 4 6 4 9v6H8v-6c0-3 1-6 4-9zM8 13l-4 5v3l4-3M16 13l4 5v3l-4-3M10 21h4"/>']
];
const nav = here => `<nav class="worlds" aria-label="Choose a world"><b>World</b>${WORLDS.map(([file, name, icon]) =>
  `<a href="${file}.html"${file === here ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${name}</span></a>`).join('')}</nav>`;

const kit = {
  links: p => `<p class="links">${p.links}</p>`,
  list: (a, cls = '') => `<ul${cls && ` class="${cls}"`}>${a.map(x => `<li>${x}</li>`).join('')}</ul>`,
  ways: `<ul class="ways">${data.ways}</ul>`
};

for (const [file, name] of WORLDS.slice(1)) {
  const from = path.join(__dirname, 'worlds', `${file}.js`);
  if (!fs.existsSync(from)) { console.log('no layout yet:', file); continue; }
  const w = require(from);
  fs.writeFileSync(path.join(ROOT, `${file}.html`), `<!DOCTYPE html>
<!-- Written by tools/build.js. Edit Portfolio-Cyber.html or tools/worlds/${file}.js, not this file. -->
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>Suraj Bagul, penetration tester: ${w.title}</title>
<meta name="description" content="Suraj Bagul is a penetration tester and full-stack developer. ${w.about}">
<meta property="og:title" content="Suraj Bagul: ${w.title}">
<meta property="og:description" content="${w.about}">
<meta property="og:type" content="website">
<meta name="theme-color" content="${w.color}">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="${w.color}" d="M0 0h32v32H0z"/><g transform="translate(4 4)" fill="none" stroke="${w.mark}" stroke-width="2.4">${WORLDS.find(x => x[0] === file)[2]}</g></svg>`).replace(/'/g, '%27')}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${w.fonts}&amp;display=swap">
<link rel="stylesheet" href="assets/worlds/switch.css">
<link rel="stylesheet" href="assets/worlds/shared.css">
<link rel="stylesheet" href="assets/worlds/${file}.css">
</head>
<body class="${file}">
<a class="skip" href="#work">Skip to my work</a>
${nav(file)}
${w.body(data, kit).trim()}
<script src="assets/worlds/switch.js"></script>
<script src="assets/worlds/shared.js"></script>
${(w.scripts || []).map(x => `<script src="assets/worlds/${x}.js"></script>\n`).join('')}<script src="assets/worlds/${file}.js"></script>${(w.after || []).map(x => `\n<script src="assets/worlds/${x}.js"></script>`).join('')}
</body>
</html>
`);
  console.log('wrote', `${file}.html`);
}

/* The heist page only carries the switcher, between two markers. */
const raw = fs.readFileSync(path.join(ROOT, 'Portfolio-Cyber.html'), 'utf8'), marked = /<!-- worlds -->[\s\S]*?<!-- \/worlds -->/;
if (marked.test(raw)) { const next = raw.replace(marked, `<!-- worlds -->${nav('Portfolio-Cyber')}<!-- /worlds -->`); if (next !== raw) fs.writeFileSync(path.join(ROOT, 'Portfolio-Cyber.html'), next); }
