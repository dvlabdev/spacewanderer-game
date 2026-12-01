'use strict';
// =====================================================================
//  SPACE WANDERER engine - core: canvas, math, random, audio, registries
//  Everything in src/engine is shared by all planets. Planet files in
//  src/planets only *describe* a planet (data + small story scripts).
// =====================================================================

// Registries that engine and planet files fill in.
const SW = window.SW = {
  planets: [],   // SW.planet({...}) adds one; order = episode order
  art: {},       // scenery / prop painters:  SW.art.tree = { draw(d), k: collider factor }
  looks: {},     // character painters:       SW.looks.blib = (ent, x, y, sc, opts) => {}
  acc: {},       // accessories for blibs:    SW.acc.elder = (b, w) => {}  (b = bounce, w = wobble)
  gadgets: {},   // gadgets that carry over between planets (see gadgets.js)
  planet(def) { SW.planets.push(def); return def; },
};

// ---------------------------------------------------------------- canvas
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let VW = 0, VH = 0, DPR = 1, ZOOM = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = innerWidth; VH = innerHeight;
  cv.width = VW * DPR; cv.height = VH * DPR;
  ZOOM = Math.max(0.6, Math.min(1.3, Math.min(VW, VH) / 720));
}
addEventListener('resize', resize); resize();

const OL = '#2b2340', TAU = Math.PI * 2;
const FONT = "'Trebuchet MS','Segoe UI',Verdana,sans-serif";
const font = (s, w = 'bold') => (ctx.font = `${w} ${s}px ${FONT}`);

// ---------------------------------------------------------------- math & random
// rnd() is seeded while a world is generated (same planet = same layout), Math.random otherwise.
let rnd = Math.random;
function seedRng(seed) {
  let s = seed | 0;
  rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const R = (a, b) => a + rnd() * (b - a);
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pick = a => a[Math.random() * a.length | 0];
const spick = a => a[rnd() * a.length | 0];
const listify = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function shade(hex, k) { // k>0 lighter, k<0 darker
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const f = c => Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

// ---------------------------------------------------------------- audio (all synthesized)
let AC = null, muted = false;
function initAudio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
function tone(f, d, type = 'sine', v = .15, f2 = 0, delay = 0) {
  if (!AC || muted) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
function noise(d, v = .3, lp = 800) {
  if (!AC || muted) return;
  const n = AC.sampleRate * d | 0, buf = AC.createBuffer(1, n, AC.sampleRate), a = buf.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(); s.buffer = buf;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp;
  const g = AC.createGain(); g.gain.value = v;
  s.connect(f).connect(g).connect(AC.destination); s.start();
}
const SFX = {
  blip: () => tone(520 + Math.random() * 140, .05, 'square', .025),
  pick: () => { tone(660, .08, 'triangle', .15); tone(990, .12, 'triangle', .15, 0, .07); },
  coin: () => { tone(880, .07, 'square', .05); tone(1320, .15, 'square', .05, 0, .06); },
  quest: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'triangle', .14, 0, i * .09)),
  boom: () => { noise(1, .7, 450); tone(140, .7, 'sine', .4, 40); },
  launch: () => { noise(3.5, .35, 1100); tone(70, 3.5, 'sawtooth', .07, 500); },
  squeak: () => tone(900, .12, 'sine', .12, 1500),
  nope: () => tone(220, .15, 'square', .05, 160),
  zap: () => { tone(220, .15, 'square', .05, 160); noise(.4, .4, 2500); },
  hop: () => tone(300, .25, 'sine', .15, 900),
  land: () => tone(160, .1, 'sine', .15),
  melt: () => { noise(.6, .25, 3000); tone(600, .4, 'sine', .08, 1200); },
  crack: () => { noise(.12, .35, 4000); tone(1400, .05, 'square', .03, 700); },
  splash: () => { noise(.8, .5, 900); tone(500, .3, 'sine', .12, 120); },
};
const snd = k => SFX[k] && SFX[k]();
