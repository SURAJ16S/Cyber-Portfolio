# The Bagul Job

Portfolio of Suraj Bagul, penetration tester and full-stack developer. It's a cut-paper heist poster: a building you descend floor by floor, with five small hacking challenges, a vault at the bottom, a getaway once you're done, and an arcade of six more games. All portfolio content is readable without playing.

## Run it

Open `Portfolio-Cyber.html`. There are no dependencies, and nothing to build unless you change the content (see The five worlds). Fonts load from Google Fonts, with system fallbacks.

## The five worlds

The strip at the top of every page switches between five versions of the portfolio. The heist is the main one. The other four hold the same projects, credentials and contact details, each with its own layout, fonts, colours, animation and games. Each one also has a list of things to find (bottom right), optional sound, a GitHub stop after the projects, and something sealed that nobody can open yet.

| Page | World | Game | What it teaches |
| --- | --- | --- | --- |
| `Portfolio-Cyber.html` | The heist | Five jobs, a vault, a getaway and an arcade | See below |
| `detective.html` | A black-and-white film, where red is the only colour | Name the thief from a server log. Put a forged letter under the glass. Piece a shredded note together. Find the window that keeps time | Log analysis, spotting phishing, data recovery, spotting beacons |
| `museum.html` | A gallery of broken things mended with gold | Break and mend every exhibit. Match each flaw to its repair. Throw, glaze and fire your own pot, then drop it. Restore a forgery until its hash matches | Remediation, file integrity |
| `lighthouse.html` | A carved print of a storm | Turn away the bad ships over three nights. Steer home through rocks only the lamp can show. Build a breakwater in a tank of real waves | Intrusion prevention, logging, rate limiting |
| `lab.html` | A cyber weapons laboratory in ultramarine, carbon black and safety orange | Take a captured weapon apart. Try six hacking gadgets on pretend targets. Break a honeycomb lock that turns. Run three weapons against a network you defend. Defuse a logic bomb. Hold a radar screen. Fight a core war. Use an Enigma, then break it. Shut in a worm. Write a signature | How common gadgets work and what stops them, password length, layered defence, segmentation, reading code, known-plaintext attacks, detection rules |

Facts live in one place. After changing projects, tools, credentials or contact details in `Portfolio-Cyber.html` or `site.js`, run this to rewrite the other four pages (needs Node):

```
node tools/build.js
```

Don't edit those four pages by hand. Each world has its layout and wording in `tools/worlds/`, and its look and motion in `assets/worlds/`. The switcher is `switch.css` and `switch.js`, and `shared.js` and `shared.css` hold what all four use: canvas helpers, sound, dragging and saved progress. A new project also needs a drawing in each file in `tools/worlds/`.

The lab's machines are 3D models. `solid.js` is the small engine that draws them, and `armoury.js` holds the models: one per project, plus the weapon at the top. The build also saves a still picture of each one in `assets/worlds/devices/`, for visitors without JavaScript. A new project needs a model there and an entry in `DEVICE` in `tools/worlds/lab.js`.

`lab.js` runs the top of the lab and its first games. `gadgets.js` loads after it and holds the honeycomb, the gadget belt, the hex lock, core war and the cipher machine. The lab's colours are at the top of `lab.css`, and again as `C` at the top of `lab.js` for everything drawn on a canvas.

The simulations keep their rules apart from the drawing, so they are easy to tune:

| Object | File | What to change |
| --- | --- | --- |
| `Blast` | `lab.js` | Weapons, defences, their cost and strength |
| `Dome` | `lab.js` | Attack types and the three waves |
| `Breach` | `gadgets.js` | The hex lock: size of the runs, spare picks, time |
| `DEMO` | `gadgets.js` | The six gadgets: wording, controls and what each one shows |
| `Mars` | `gadgets.js` | Core war: memory size, length of a fight, the four programs |
| `Enigma` | `gadgets.js` | Rotors and reflector. The messages are in `NOTES` |
| `Tank` | `lighthouse.js` | Storms, number of stones, how rough is too rough |
| `LETTERS` | `detective.js` | The forged letters, with the reason for each clue |

## Files

These belong to the heist.

| File | What it holds |
| --- | --- |
| `Portfolio-Cyber.html` | All content and most of the illustrations |
| `assets/style.css` | Colours (top of file), layout, motion |
| `assets/site.js` | Saved progress, ranks, torch, lift, tool wall, contact form, radio |
| `assets/scene.js` | The burglar, the scenes between floors, moving posters, the hero, confetti |
| `assets/music.js` | The jazz trio, composed live in the browser (no audio files) |
| `assets/jobs.js` | The five challenges and the vault |
| `assets/getaway.js` | The getaway: level map, guard routes, rules, drawing |
| `assets/arcade.js` | The six arcade machines |
| `assets/files.js` | The three sealed files: link opening and the working copies inside them |
| `assets/next.js` | The covered crate after the projects |
| `archive/` | The previous version of the site |

The scripts share names with each other, so keep them in the order the page loads them.

## Challenges (spoilers are in `HINTS` in `jobs.js`)

| Floor | Weakness | Reference |
| --- | --- | --- |
| 4 | Broken object level authorisation | API1:2023, CWE-639 |
| 3 | Pin tumbler lock | |
| 2 | Fast, unsalted password hash, drawn as a pattern | CWE-916 |
| 1 | Cleartext credentials | CWE-319 |
| G | SQL injection, run by a small real parser that draws the query as a tree | CWE-89 |

## The arcade

Optional, and separate from the vault. Each machine is one real technique, and beating it shows the finding and the fix.

| Machine | Technique | Reference |
| --- | --- | --- |
| The slow keypad | Timing attack | CWE-208 |
| The forged painting | Hiding data in an image's lowest bits | T1027.003 |
| The mail slot | Spotting phishing | T1566 |
| Hold the firewall | Firewall rules, and why their order matters | |
| Overfill the buffer | Stack buffer overflow | CWE-121 |
| The cipher wheel | Caesar and Vigenère ciphers | CWE-327 |

To add a machine, add an entry to `GAMES` in `arcade.js` and its name to `MACHINES` in `site.js`. The rules (`Wall`, `Stack`, `Wheel`, `Forgery`) don't touch the page, so `require('./assets/arcade.js')` works in Node.

## The sealed files

NextGen IDS/IPS, Arcanum and White Rabbit are private repositories, so the page carries a case file for each (`#file-ids`, `#file-arcanum`, `#file-rabbit`). They are plain `<details>` elements and can be read without JavaScript. Each has a small working copy in `files.js`:

| File | What runs in the browser | Follows |
| --- | --- | --- |
| NextGen IDS/IPS | Risk scoring, cutting and blocking | `Security/proxy/ips_policy.go` |
| Arcanum | Two AES-256-GCM wraps, with a random secret in place of layer 1 | `Layer2Mac.ts`, `Layer4Crypto.ts` |
| White Rabbit | Fuzzy command matching at 70% | `voice_commands.py` |

If the rules change in those projects, change them here too. `require('./assets/files.js')` works in Node. The benchmark figures come from `Security/reports/GoTestWAF-2026-12-09.md` in the IDS/IPS repository.

## The getaway

Collect the three pages of a finding (proof, impact, fix) and reach the way out. Move with the arrow keys or WASD, or hold the mouse or a finger where you want to walk. Escape pauses.

To change the level, edit `MAP`, `ROUTES` and `CAMERAS` at the top of `getaway.js`. The rules don't touch the page, so `require('./assets/getaway.js')` works in Node for testing a new layout.

## Ranks

Getaway driver, Lookout, Safe cracker, Cat burglar, Master thief, Ghost, Phantom. Ghost means all five cracked without hints and a getaway nobody saw. Phantom is a Ghost who has also beaten all six machines. The rules are in `Job.rank()` in `site.js`.

## TryHackMe badge

The badge on floor 2 is a frame from TryHackMe, so its rank and streak update themselves. Their embed code is a script that only inserts this frame, so the page uses the frame directly and still runs no outside scripts. TryHackMe refuses to load it on a page opened from a file, so there you see a paper card instead; `site.js` adds the live badge once the site is hosted. The `frame-src` rule in the page policy allows that address and nothing else. "Top 1%" in the hero and on floor 2 is plain text, so change it by hand if your rank moves.

## Colour

The building is one night. Each floor has its own palette, set by the band classes in the HTML (`magb`, `mintb`, `indigob` and so on) and defined with the inks at the top of `style.css`. The hero is the sunset, and it turns to dawn once the vault is open.

## Good to know

Every target is simulated in the visitor's browser. The page has a strict Content Security Policy with no inline scripts or styles, so keep new code in `assets/`. Visitors who ask their system for reduced motion get still scenes. Sound is off until someone presses the button.
