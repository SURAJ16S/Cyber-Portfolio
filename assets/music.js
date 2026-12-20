/* A small jazz trio made of oscillators. It improvises, and it grows as digits are found:
   bass and finger snaps, then ride cymbal, then vibraphone, then a muted horn. */
'use strict';
const Music = (() => {
  // Eight bars in D minor. Each chord: root (MIDI) and its notes.
  const BARS = [[38, [0, 3, 7, 10]], [38, [0, 3, 7, 10]], [43, [0, 3, 7, 10]], [38, [0, 3, 7, 10]], [34, [0, 4, 7, 10]], [33, [0, 4, 7, 10]], [38, [0, 3, 7, 10]], [33, [0, 4, 7, 10]]];
  const SCALE = [62, 65, 67, 68, 69, 72, 74, 77];
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let out = null, noise = null, timer = 0, at = 0, step = 0, tense = false, solo = 3;

  function wire() {
    out = audio.createGain();
    out.gain.value = 0;
    const squash = audio.createDynamicsCompressor();
    out.connect(squash).connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(type, f, t, len, vol, cut, bend = 0) {
    const o = audio.createOscillator(), g = audio.createGain(), lp = audio.createBiquadFilter();
    o.type = type;
    o.frequency.setValueAtTime(f * (1 + bend), t);
    o.frequency.exponentialRampToValueAtTime(f, t + .05);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cut, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(80, cut * .35), t + len);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(lp).connect(g).connect(out);
    o.start(t);
    o.stop(t + len + .02);
  }
  function hiss(t, len, vol, type, f, q = 1) {
    const s = audio.createBufferSource(), g = audio.createGain(), b = audio.createBiquadFilter();
    s.buffer = noise;
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(b).connect(g).connect(out);
    s.start(t, Math.random() * .8, len + .02);
  }
  function play(s, t, beat) {
    const bar = Math.floor(s / 8) % 8, inBar = s % 8, q = inBar >> 1, off = inBar % 2, level = Job.count();
    const [root, chord] = BARS[bar], next = BARS[(bar + 1) % 8][0];
    if (!off) {
      // Walk: root, a chord note, the fifth or octave, then a semitone from where we're going.
      const n = [root, root + pick(chord.slice(1)), root + pick([7, 12, 10]), next + pick([-1, 1])][q];
      tone('triangle', hz(n), t, beat * .95, .5, 620, -.03);
      tone('sine', hz(n), t, beat * .7, .3, 400);
      if (q % 2) { hiss(t, .055, .34, 'bandpass', 2300, 2.2); hiss(t + .012, .04, .18, 'bandpass', 1500, 2); }
    } else if (q === 3 && Math.random() < .3) tone('triangle', hz(root + 7), t, beat * .3, .28, 500);
    if (level >= 1 && (!off || q % 2)) hiss(t, off ? .05 : .1, off ? .05 : .075, 'highpass', 7200);
    if (level >= 2 && ((off && Math.random() < .28) || (inBar === 3 && bar % 2)))
      chord.slice(1).forEach((c, i) => tone('sine', hz(root + 24 + c + (c < 5 ? 12 : 0)), t + i * .008, 1.3, .085, 3200));
    if (level >= 4) {
      if (inBar === 0) solo = Math.random() < .55 ? Math.floor(Math.random() * SCALE.length) : -1;
      if (solo >= 0 && Math.random() < .55) {
        solo = Math.max(0, Math.min(SCALE.length - 1, solo + pick([-2, -1, -1, 1, 1, 2])));
        tone('sawtooth', hz(SCALE[solo]), t, beat * pick([.4, .6, 1.1]), .05, 1500, -.04);
      }
    }
  }
  function schedule() {
    const beat = 60 / (tense ? 138 : 104);
    while (at < audio.currentTime + .14) {
      play(step, at, beat);
      at += step % 2 ? beat * .36 : beat * .64; // swing
      step++;
    }
  }
  return {
    start() {
      if (!out) wire();
      at = Math.max(at, audio.currentTime + .08);
      clearInterval(timer);
      timer = setInterval(schedule, 40);
      out.gain.cancelScheduledValues(audio.currentTime);
      out.gain.setTargetAtTime(.42, audio.currentTime, .4);
    },
    stop() {
      clearInterval(timer);
      out?.gain.cancelScheduledValues(audio.currentTime);
      out?.gain.setTargetAtTime(0, audio.currentTime, .08);
    },
    tense(on) { tense = on; }
  };
})();
document.addEventListener('visibilitychange', () => {
  if (!audio || !soundOn) return;
  if (document.hidden) { Music.stop(); audio.suspend(); } else audio.resume().then(() => { if (soundOn) Music.start(); });
});
