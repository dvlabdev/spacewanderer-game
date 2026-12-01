'use strict';
// =====================================================================
//  DEV MODE: a testing panel, cheats and a hidden sandbox map.
//  OFF by default. Turn it on with ?dev in the URL (index.html?dev or
//  dev.html?dev), or set DEV_MODE = true below while working.
//  When off, nothing here runs and nothing shows: only SW.dev = { on: false }.
//
//  ` (backquote) or the DEV badge   open / close the panel
//  Alt + click on the world          teleport there
//  Everything else is a button in the panel. Scripts can use SW.dev too:
//    SW.dev.tp('village') · give('glims', 50) · gadget('hopboots') · flag('beaconOff', true)
//    preset(3) · sandbox() · skipIntro() · ship('engine', 0)
//
//  Chapter presets: a planet can add SW.devPresets.<planetId> = [{ title, inv, f, gadgets,
//  companion, rival, at }]. Jumping to preset N applies presets 1..N in order.
//  Ship systems come from SW.shipSystems (src/engine/ship.js) when it is loaded.
// =====================================================================
const DEV_MODE = false; // true = always on (never commit it switched on)
SW.devPresets = SW.devPresets || {};
SW.dev = { on: DEV_MODE || /[?&#]dev\b/i.test(location.search + location.hash) };

// Verdalis: jump to the start of each chapter (chapter 1 is a fresh start).
SW.devPresets.verdalis = [
  { title: 'Ch.2 Friends of Verdalis', inv: { scrap: 3, claw: 1, glims: 10 }, f: { introDone: true, claw: true, metMoru: true }, at: 'village' },
  { title: 'Ch.3 The Junk King', inv: { coil: 1 }, f: { pip: 2, grob: 2, boots: true, open_g_grove: true }, gadgets: ['hopboots'], companion: 'pal', at: { at: 'camp', r: 380, toward: 'crystal' } },
  { title: 'Ch.4 Escape (all parts)', inv: { fuel: 1, chip: 1 }, f: { read_note: true, beaconOff: true, got_stash: true }, rival: 'home', at: { at: 'crash', dx: 120, dy: 120 } },
];

// ---------------------------------------------------------------- the sandbox (never in SW.planets, so never in normal play)
SW.devSandbox = {
  id: 'devsandbox', name: 'Dev Sandbox', title: 'Test Field', seed: 3, size: { w: 1600, h: 1200 },
  globe: ['#9bd56b', '#e7cdf0', '#5cc8e8', '#ffd84d'],
  points: {
    center: { x: 800, y: 600 }, dock: { x: 300, y: 950 }, pen: { x: 1250, y: 300 }, pit: { x: 1250, y: 880 }, watch: { x: 400, y: 300 },
    puzzle: { x: 800, y: 250 }, nest: { x: 240, y: 560 }, den: { x: 620, y: 1060 }, gems: { x: 1460, y: 600 }, pond: { x: 520, y: 780 },
  },
  base: { ground: '#9bd56b', ground2: '#a6db74', outside: '#3f8f5c', tuft: '#6fb04f', flowers: .3, scatter: [['tree', .25, 26, 36], ['rock', .1, 12, 22], ['mush', .05, 16, 22]], border: 'tree' },
  regions: [{ id: 'gems', at: 'gems', r: 210, ground: '#e7cdf0', edge: '#d6b2e4', spread: 120, blobs: 5, tuft: '#c9a2d8', scatter: [['spire', .5, 18, 28]] }],
  scatter: { tries: 260 },
  tufts: 500,
  paths: [['dock', 'center', -60], ['center', 'puzzle', 0], ['center', 'gems', 40]],
  plazas: [{ at: 'center', r: 110 }],
  water: [{ at: 'pond', blobs: [[0, 0, 80], [60, 20, 60]], pads: [[-20, 10]] }],
  chasms: [{ id: 'pit', at: 'pit', r: 150, floor: '#cdbb9a', entry: 'center' }],
  clear: [['center', 220], ['dock', 200], ['pen', 190], ['puzzle', 190], ['watch', 210], ['nest', 130], ['den', 130], ['gems', 120], [{ x: 1000, y: 800 }, 60]],
  fences: [{ id: 'pen', at: 'pen', r: 100, gate: 'center' }],
  mapLabels: [['Center', { at: 'center', dy: 150 }], ['Ship', { at: 'dock', dy: 100 }], ['Gate pen', { at: 'pen', dy: -130 }], ['Chasm', 'pit'], ['Drone', { at: 'watch', dy: -120 }], ['Switches', { at: 'puzzle', dy: -110 }], ['Nest', 'nest'], ['Rival', 'den'], ['Crystals', 'gems']],
  ambient: [{ type: 'butterflies', at: 'center', n: 5, spread: 250 }],
  items: {
    glims: { name: 'glims', icon: 'star', money: true },
    gem: { name: 'crystal', icon: 'gem', col: '#ff9ae6' },
    berry: { name: 'berry', icon: 'berry', col: '#7ff5ff' },
    bolt: { name: 'Test bolt', part: true },
    key: { name: 'Test key', key: true },
  },
  hud: ['glims', 'gem', 'berry'],
  pickups: [
    { id: 'glim', look: 'glim', item: 'glims', n: 10, near: 'center', rad: 520, min: 160, c: '#ffd84d', label: () => '+1 ✦' },
    { id: 'pitglim', look: 'glim', item: 'glims', pos: { at: 'pit', dx: 0, dy: 20 }, c: '#ffd84d', label: () => 'Glim inside the chasm!' },
    { id: 'gem', look: 'gem', item: 'gem', n: 4, near: 'gems', rad: 140, min: 30, c: '#ff7ad9' },
    { id: 'bush', look: 'berrybush', item: 'berry', n: 2, near: 'nest', rad: 130, min: 70, stays: true, c: '#7ff5ff' },
    { id: 'penkey', look: 'gem', item: 'key', pos: 'pen', c: '#7ff5ff', label: () => 'Test key (inside the gate)' },
  ],
  digs: [{ x: 300, y: 450 }, { x: 160, y: 700 }],
  ship: { pos: 'dock', ang: 1.25, parts: { bolt: 1 }, ready: 'Test bolt aboard. Launch to test the ending screen.' },
  npcs: [
    { id: 'trader', name: 'Test Trader', pos: { at: 'center', dx: 90, dy: 30 }, look: { col: '#ffb347', acc: 'trader' },
      shop: { hello: 'Dev shop! Everything is cheap.', sells: { bolt: { price: 5 } }, buys: { gem: { price: 4 }, berry: { price: 1 } } } },
    { id: 'tester', name: 'Test Blib', pos: { at: 'center', dx: -90, dy: 30 }, look: { col: '#7fc6ff', acc: 'elder' } },
    { id: 'kid', name: 'Test Kid', pos: { at: 'center', dx: 0, dy: -60 }, look: { col: '#ff8fb1', kid: true }, wander: { at: 'center', r: 120 } },
  ],
  companion: { id: 'pal', name: 'Fluff', style: 'fluff', look: { col: '#ff9f43' }, pos: 'nest', mode: 'lost', digs: 5,
    onTouch(s, g, c) { s.f.palFound = true; g.setCompanion('pal'); g.sfx('squeak'); g.toast('Fluff is your pal now (digs, sits on plates)'); } },
  // rival: added when the sandbox starts, if a rival look exists (Verdalis brings 'junkking')
  patrols: [{ around: 'watch', r: 80, speed: .8, a: 0, cone: 105, spread: .42 }],
  patrolsOff: s => !!s.f.dronesOff,
  patrolToss: { at: 'watch', r: 280, toward: 'center' },
  spottedText: 'ZAP! The test drone saw you.',
  props: [
    // gate puzzle: push the crate onto the plate (or send Fluff to sit on it)
    { id: 'g_pen', kind: 'gate', fence: 'pen', name: 'Test gate', plates: ['p_pen'], opened: 'Test gate open!', ex: 'Push the crate onto the plate.' },
    { id: 'p_pen', kind: 'plate', name: 'Test plate', pos: { x: 1090, y: 430 } },
    { id: 'c_pen', kind: 'crate', name: 'Crate', pos: { x: 1000, y: 330 } },
    // switch puzzle: red, green, blue opens the chest
    { id: 'note', kind: 'note', name: 'Test note', pos: { at: 'puzzle', dx: -120, dy: 60 }, text: ['Order: RED, GREEN, BLUE.'] },
    { id: 'sw_r', kind: 'switch', group: 'test', k: 'r', c: '#ff6b6b', name: 'Red switch', pos: { at: 'puzzle', dx: -55, dy: 20 } },
    { id: 'sw_g', kind: 'switch', group: 'test', k: 'g', c: '#7dde7d', name: 'Green switch', pos: { at: 'puzzle', dx: 0, dy: 40 } },
    { id: 'sw_b', kind: 'switch', group: 'test', k: 'b', c: '#5ec8ff', name: 'Blue switch', pos: { at: 'puzzle', dx: 55, dy: 20 } },
    { id: 'chest', kind: 'chest', name: 'Test chest', pos: { at: 'puzzle', dx: 0, dy: -50 }, opens: s => !!s.f.testSolved, gives: 'bolt' },
    // stealth: a drone, a crate to hide behind, tall grass
    { id: 'c_cov', kind: 'crate', name: 'Crate', pos: { at: 'watch', dx: 150, dy: 60 } },
    { id: 'grass', kind: 'cover', pos: { at: 'watch', dx: -150, dy: 40 } },
    { id: 'log', kind: 'search', art: 'log', name: 'Test log', pos: { x: 1000, y: 800 }, gives: { glims: 20, gem: 1 }, found: 'Twenty glims and a crystal.' },
    { id: 'rock', kind: 'sign', art: 'rock', name: 'Test sign', pos: { at: 'center', dx: -170, dy: -140 }, r: 26, c: '#a9a3c2', solid: 18 },
    // pads: all four are fast-travel targets once found (the dev panel can mark them found)
    { id: 'pad_center', kind: 'pad', name: 'Launch pad: Center', pos: { at: 'center', dx: 0, dy: 140 } },
    { id: 'pad_dock', kind: 'pad', name: 'Launch pad: Ship', pos: { at: 'dock', dx: 150, dy: 120 } },
    { id: 'pad_pit', kind: 'pad', name: 'Launch pad: Chasm', pos: { x: 1060, y: 1100 } },
    { id: 'pad_pen', kind: 'pad', name: 'Launch pad: Gate pen', pos: { x: 1470, y: 180 } },
  ],
  puzzles: { test: { code: 'rgb', solved: s => !!s.f.testSolved, onSolve(s, g) { s.f.testSolved = true; g.toast('Switch puzzle solved: the chest is open'); g.sfx('quest'); } } },
  intro: { lines: ['Dev sandbox. Every engine kind is here: crate, plate, gate, switches, chest, note, drone, cover, chasm, pads, shop, companion, digs.'],
    hint: 'Press ` for the dev panel. Alt + click teleports.' },
  chapters: [{ title: 'Sandbox', done: () => false }],
  goals: s => ({ t: s.inv.bolt ? 'Sandbox: launch from the ship to test the ending' : 'Sandbox: test anything (` = dev panel)', o: null }),
  log: s => [['Gate open', !!s.f.open_g_pen], ['Switches solved', !!s.f.testSolved], ['Fluff found', !!s.f.palFound]],
  talk: {
    tester: (s, g) => ['Hello! I test dialogue. {name} is the hero.', { t: 'Pick a tone:', o: [
      { t: 'A kind answer', tone: 'kind', f: () => ['Counted as kind.'] },
      { t: 'A cheeky answer', tone: 'cheeky', f: () => ['Counted as cheeky.'] },
      { t: 'Give me 50 glims', f: () => { g.give('glims', 50); return null; } },
      { t: 'Bye', f: () => null }] }],
    kid: () => [pick(['I wander around!', 'Tag, you are it.'])],
    rock: () => ['A test sign. Signs show talk[id].'],
    testrival: (s, g) => [g.rival.mode === 'sleep' ? 'Zzz... (asleep. Use the dev panel to set rival: chase)' : 'Hmph. A test rival.'],
  },
  ending: { title: 'Sandbox complete', rivalCameo: false, lines: () => ['The ending screen works.', 'Any key returns to the title.'] },
};

if (SW.dev.on) {
(() => {
  const D = SW.dev, cheat = { ghost: false, noclip: false, speed: 1 };
  Object.assign(D, { cheat });
  const P = () => G.P, inPlay = () => !!(W && S && G.state === 'play');
  const posOf = spec => { if (!spec) return null; if (typeof spec === 'object' && 'x' in spec && !('at' in spec)) return spec; return at(spec); };

  // ------------------------------------------------ actions (also usable from the console or tests)
  D.tp = (spec, dy = 0) => {
    if (!W) return false; const p = posOf(spec); if (!p) return false;
    pl.x = clamp(p.x, 45, W.w - 45); pl.y = clamp(p.y + dy, 45, W.h - 30); pl.hop = null; pl.z = 0; moveT = pend = null; cam.x = pl.x; cam.y = pl.y;
    const c = W.companion; if (c && (c.mode === 'pal' || c.mode === 'follow')) { c.x = pl.x - 40; c.y = pl.y + 10; c.sit = null; }
    puff(pl.x, pl.y, '#7ff5ff', 10, 'dust', 80, 8); return true;
  };
  D.give = (k, n = 1) => { if (!S) return; S.inv[k] = Math.max(0, (S.inv[k] || 0) + n); refresh(); };
  D.flag = (k, v = true) => { if (!S) return; if (v === undefined || v === null) delete S.f[k]; else S.f[k] = v; refresh(); };
  D.gadget = (id, on = true) => {
    const g = profile.gadgets; if (on && !g.includes(id)) g.push(id); if (!on) profile.gadgets = g.filter(x => x !== id);
    saveProfile(); refresh();
  };
  D.skipIntro = () => {
    if (!W || G.state !== 'intro') return;
    const sp = at(W.P.ship.pos); Object.assign(W.ship, { x: sp.x, y: sp.y, ang: W.P.ship.ang ?? 1.25, landed: true });
    S.f.introDone = true; dlg = null; G.state = 'play'; pl.hidden = false; D.tp({ x: sp.x + 70, y: sp.y + 70 }); refresh();
  };
  D.start = (Pl, fresh = true) => {
    if (!Pl) return; initAudio(); if (fresh) store.del(planetKey(Pl.id)); startPlanet(Pl, fresh); if (fresh) D.skipIntro(); refresh();
  };
  D.sandbox = () => {
    const sb = SW.devSandbox;
    if (SW.looks.junkking && !sb.rival) sb.rival = { id: 'testrival', name: 'Test Rival', style: 'junkking', home: 'den', mode: 'sleep', tag: '#c6ff7a',
      chase: { speed: 170, penalty: 3, timeout: 25, safe: [{ at: 'center', r: 160, why: 'center' }], onEnd(why, s, g) { s.f.chase = false; g.toast('Chase ended: ' + why); } } };
    D.start(sb, true);
  };
  D.preset = n => { // jump to the start of chapter n+1 of the current planet
    const L = SW.devPresets[P() && P().id]; if (!L || !inPlay()) return false;
    let dest = null;
    for (const p of L.slice(0, n)) {
      for (const [k, v] of Object.entries(p.inv || {})) {
        S.inv[k] = Math.max(S.inv[k] || 0, v);
        const it = W.P.items[k]; if (it && (it.part || it.key)) for (const i of W.items) if (i.item === k) i.taken = true; // no duplicates left lying around
      }
      Object.assign(S.f, p.f || {});
      for (const g of p.gadgets || []) if (!profile.gadgets.includes(g)) profile.gadgets.push(g);
      if (p.companion && W.companion) game.setCompanion(p.companion);
      if (p.rival && W.rival) game.setRival(p.rival);
      if (p.at) dest = p.at;
    }
    saveProfile(); if (dest) D.tp(dest); refresh(); return true;
  };
  D.ship = (id, v) => { const sh = SW.shipSystems; if (!sh || !sh.set) return false; const r = sh.set(id, v); refresh(); return r; };
  D.revealMap = () => { if (W) W.seen.fill(1); };
  D.allPads = () => { if (!inPlay()) return; for (const o of W.props) if (o.kind === 'pad') S.f['pad_' + o.id] = true; refresh(); };
  D.allParts = () => { if (!inPlay()) return; for (const [k, n] of Object.entries(W.P.ship.parts)) S.inv[k] = Math.max(S.inv[k] || 0, n); refresh(); };
  D.wipeSaves = () => {
    try { Object.keys(localStorage).filter(k => k.startsWith('spacewanderer.')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    loadProfile(); toTitle(); dlg = null; refresh();
  };

  // ------------------------------------------------ cheats: wrap engine functions (no edits to the engine files)
  addEventListener('load', () => {
    const upd = update, col = collide;
    update = dt => {
      if (cheat.ghost && pl) pl.inv = Math.max(pl.inv, .3);
      upd(dt * cheat.speed);
      if (profile && profile.done.devsandbox) { delete profile.done.devsandbox; delete profile.repBy.devsandbox; saveProfile(); } // the sandbox never counts
    };
    const endC = endContinue; endContinue = () => G.P === SW.devSandbox ? toTitle() : endC();
    collide = (o, r) => { if (cheat.noclip && o === pl) { o.x = clamp(o.x, 45, W.w - 45); o.y = clamp(o.y, 45, W.h - 30); return; } col(o, r); };
    build(); setInterval(status, 250);
  });

  // ------------------------------------------------ input: ` toggles, Alt+click teleports
  addEventListener('keydown', e => {
    if (e.code !== 'Backquote' || e.target.tagName === 'INPUT') return;
    e.preventDefault(); e.stopImmediatePropagation(); toggle();
  }, true);
  document.getElementById('c').addEventListener('pointerdown', e => {
    if (!e.altKey || !inPlay()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    D.tp({ x: (e.clientX - VW / 2) / ZOOM + cam.x, y: (e.clientY - VH / 2) / ZOOM + cam.y });
  }, true);

  // ------------------------------------------------ the panel (plain DOM on top of the canvas)
  const css = document.createElement('style');
  css.textContent = `#dev{position:fixed;left:8px;top:112px;width:300px;max-height:calc(100vh - 124px);overflow:auto;z-index:9;background:rgba(20,15,43,.94);color:#eee;font:12px/1.35 Consolas,Menlo,monospace;border:2px solid #7ff5ff;border-radius:10px;padding:8px;touch-action:pan-y;user-select:text;-webkit-user-select:text;display:none}
#dev.open{display:block}#dev h4{margin:8px 0 3px;color:#7ff5ff;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
#dev button{font:inherit;background:#3b2a6b;color:#fff;border:1px solid #7f6bd6;border-radius:5px;padding:2px 6px;margin:1px;cursor:pointer}#dev button:hover{background:#56409a}
#dev button.on{background:#2f7d4f;border-color:#7dde7d}#dev select,#dev input{font:inherit;background:#120d26;color:#fff;border:1px solid #7f6bd6;border-radius:4px;padding:1px 3px;max-width:100%}
#dev .row{display:flex;align-items:center;gap:4px;flex-wrap:wrap}#dev .k{flex:1;min-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#dev .dim{color:#9a92b8}#dev .st{color:#ffd84d;white-space:pre-wrap}
#devBadge{position:fixed;left:8px;bottom:8px;z-index:9;font:bold 11px Consolas,monospace;background:#ff5d5d;color:#fff;border-radius:6px;padding:3px 7px;cursor:pointer;opacity:.85}`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'dev'; document.body.appendChild(box);
  const badge = document.createElement('div'); badge.id = 'devBadge'; badge.textContent = 'DEV `'; badge.title = 'Dev panel (`)'; badge.onclick = () => toggle(); document.body.appendChild(badge);
  for (const ev of ['keydown', 'keyup']) box.addEventListener(ev, e => { if (e.code !== 'Backquote') e.stopPropagation(); }); // typing in the panel never moves the hero
  box.addEventListener('pointerdown', e => e.stopPropagation());
  let statusEl = null, pickT = '';
  function toggle() { box.classList.toggle('open'); if (box.classList.contains('open')) build(); }
  D.panel = toggle;
  function refresh() { if (box.classList.contains('open')) build(); }

  const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); Object.assign(n, props); for (const k of kids) n.append(k); return n; };
  const btn = (t, f, on) => el('button', { textContent: t, className: on ? 'on' : '', onclick: () => { f(); refresh(); } });
  const row = (...kids) => el('div', { className: 'row' }, ...kids);
  const h = t => el('h4', { textContent: t });
  const sel = (opts, cur, f) => { const s = el('select'); for (const [v, t] of opts) s.append(el('option', { value: v, textContent: t, selected: String(v) === String(cur) })); s.onchange = () => { f(s.value); refresh(); }; return s; };
  let armed = null; // two-click confirm for destructive buttons
  const sure = (t, f) => btn(armed === t ? 'Sure? click again' : t, () => { if (armed === t) { armed = null; f(); } else { armed = t; setTimeout(() => { if (armed === t) { armed = null; refresh(); } }, 2500); } });

  function status() {
    if (!statusEl || !box.classList.contains('open')) return;
    let t = `state: ${G.state}`;
    if (W && S) t += `  ·  ${W.P.id}  ch ${chapterNow()}\npos: ${pl.x | 0}, ${pl.y | 0}${near ? '  ·  near: ' + (near.id || near.name || near.kind) : ''}\ngoal: ${goal().t}`;
    statusEl.textContent = t;
  }

  function build() {
    box.textContent = ''; statusEl = el('div', { className: 'st' }); box.append(row(el('b', { textContent: 'DEV MODE', style: 'color:#ff5d5d' }), el('span', { className: 'dim', textContent: '` close · Alt+click teleport' })), statusEl);
    status();
    // ---- planets
    box.append(h('Planet'));
    const pr = row(); for (const p of SW.planets) pr.append(btn(`${p.name} (new)`, () => D.start(p, true)));
    pr.append(btn('Sandbox', D.sandbox)); box.append(pr);
    box.append(row(
      W ? btn('Restart planet', () => D.start(W.P, true)) : '', G.state === 'intro' ? btn('Skip intro', D.skipIntro) : '',
      inPlay() ? btn('Save now', savePlanet) : '', inPlay() ? btn('Win (launch)', () => { dlg = null; startLaunch(); }) : '',
      btn('Title', () => { toTitle(); dlg = null; }), sure('Wipe all saves', D.wipeSaves)));
    if (!inPlay()) { box.append(h('Gadgets (profile)'), gadgetRow(), shipBox()); return; }
    const Pl = W.P;
    // ---- chapters / presets
    const L = SW.devPresets[Pl.id];
    box.append(h(`Chapters (now ${chapterNow()}/${Pl.chapters.length})`));
    box.append(el('div', { className: 'dim', textContent: Pl.chapters.map((c, i) => `${c.done(S, game) ? '✓' : '·'} ${i + 1} ${c.title}`).join('\n'), style: 'white-space:pre' }));
    if (L) { const r = row(el('span', { textContent: 'jump:' })); L.forEach((p, i) => r.append(btn(p.title, () => D.preset(i + 1)))); box.append(r); }
    // ---- teleport
    box.append(h('Teleport'));
    const dests = [
      ...Object.keys(Pl.points).map(k => [`pt:${k}`, `point · ${k}`]),
      ...W.props.filter(o => o.kind === 'pad').map(o => [`prop:${o.id}`, `pad · ${o.name.replace('Launch pad: ', '')}`]),
      ...W.npcs.map(n => [`npc:${n.id}`, `npc · ${n.name}`]),
      ['ship', 'ship'], W.companion && ['comp', `companion · ${W.companion.name}`], W.rival && ['rival', `rival · ${W.rival.name}`],
      ...W.props.filter(o => o.kind !== 'pad' && o.kind !== 'cover').map(o => [`prop:${o.id}`, `prop · ${o.name || o.id}`]),
    ].filter(Boolean);
    if (!dests.some(d => d[0] === pickT)) pickT = dests[0][0];
    const go = () => { const [a, b] = pickT.split(':'); const o = a === 'pt' ? at(b) : a === 'npc' ? game.npc(b) : a === 'prop' ? game.prop(b) : a === 'ship' ? W.ship : a === 'comp' ? W.companion : W.rival; D.tp(o, a === 'pt' ? 0 : a === 'ship' ? 110 : 45); };
    box.append(row(sel(dests, pickT, v => { pickT = v; go(); }), btn('Go', go)), row(btn('Find all pads', D.allPads), btn('Reveal map', D.revealMap)));
    // ---- items
    box.append(h('Items'));
    for (const [k, it] of Object.entries(Pl.items)) {
      const n = S.inv[k] || 0;
      box.append(row(el('span', { className: 'k', textContent: `${it.name}${it.part ? ' (part)' : it.key ? ' (key)' : ''}: ${n}` }), btn('-1', () => D.give(k, -1)), btn('+1', () => D.give(k, 1)), it.money ? btn('+50', () => D.give(k, 50)) : ''));
    }
    box.append(row(btn('All ship parts', D.allParts)));
    // ---- gadgets
    box.append(h('Gadgets'), gadgetRow());
    // ---- actors
    if (W.companion || W.rival) {
      box.append(h('Actors'));
      if (W.companion) box.append(row(el('span', { className: 'k', textContent: W.companion.name }), sel(['lost', 'follow', 'pal', 'home'].map(m => [m, m]), W.companion.mode, v => { game.setCompanion(v); if (v !== 'lost' && v !== 'home') { W.companion.x = pl.x - 40; W.companion.y = pl.y + 10; } })));
      if (W.rival) box.append(row(el('span', { className: 'k', textContent: W.rival.name }), sel(['sleep', 'awake', 'chase', 'retreat', 'home'].map(m => [m, m]), W.rival.mode, v => game.setRival(v))));
    }
    // ---- flags
    box.append(h(`Flags (${Object.keys(S.f).length})`));
    for (const [k, v] of Object.entries(S.f).sort()) {
      const r = row(el('span', { className: 'k', title: k, textContent: `${k} = ${JSON.stringify(v)}` }));
      if (typeof v === 'boolean') r.append(btn(v ? 'off' : 'on', () => D.flag(k, !v)));
      if (typeof v === 'number') r.append(btn('-', () => D.flag(k, v - 1)), btn('+', () => D.flag(k, v + 1)));
      r.append(btn('×', () => D.flag(k, null))); box.append(r);
    }
    const inp = el('input', { placeholder: 'flag=value  (true, 2, "text")', style: 'flex:1' });
    const setF = () => { const m = inp.value.match(/^\s*([\w$]+)\s*(?:=\s*(.*))?$/); if (!m) return; let v = true; if (m[2] !== undefined && m[2] !== '') { try { v = JSON.parse(m[2]); } catch (e) { v = m[2]; } } D.flag(m[1], v); };
    inp.onkeydown = e => { if (e.key === 'Enter') setF(); };
    box.append(row(inp, btn('Set', setF)));
    // ---- ship systems
    box.append(shipBox());
    // ---- cheats
    box.append(h('Cheats'), row(
      btn('Ghost', () => { cheat.ghost = !cheat.ghost; }, cheat.ghost), btn('No-clip', () => { cheat.noclip = !cheat.noclip; }, cheat.noclip),
      el('span', { textContent: 'speed' }), sel([[0, 'pause'], [.25, '¼×'], [1, '1×'], [2, '2×'], [4, '4×']], cheat.speed, v => { cheat.speed = +v; }),
      btn('Close dialog', () => { dlg = null; }), btn('Hint ready', () => { hintCD = 0; })));
  }
  function gadgetRow() {
    const r = row(); for (const [id, gd] of Object.entries(SW.gadgets)) r.append(btn(gd.name, () => D.gadget(id, !hasGadget(id)), hasGadget(id)));
    r.append(btn('All', () => Object.keys(SW.gadgets).forEach(id => D.gadget(id, true)))); return r;
  }
  function shipBox() {
    const sh = SW.shipSystems, b = el('div'); b.append(h('Ship systems'));
    if (!sh || !sh.list) { b.append(el('div', { className: 'dim', textContent: 'ship.js not loaded yet (SW.shipSystems).' })); return b; }
    let L = []; try { L = sh.list() || []; } catch (e) { b.append(el('div', { className: 'dim', textContent: 'list() failed: ' + e.message })); return b; }
    const names = sh.STATES || ['broken', 'patched', 'fixed', 'upgraded'];
    for (const s of L) {
      const r = row(el('span', { className: 'k', title: s.note || '', textContent: `${s.icon || ''} ${s.name}: ${s.stateLabel || s.state}` }));
      names.forEach((nm, i) => r.append(btn(String(nm).slice(0, 4), () => D.ship(s.id, i), s.level === i)));
      b.append(r);
    }
    b.append(row(btn('All broken', () => L.forEach(s => D.ship(s.id, 0))), btn('All upgraded', () => L.forEach(s => D.ship(s.id, names.length - 1)))));
    if (sh.ready) b.append(el('div', { className: 'dim', textContent: `ready to launch: ${!!sh.ready()}` }));
    return b;
  }
})();
}
