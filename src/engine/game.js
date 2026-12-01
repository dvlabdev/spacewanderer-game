'use strict';
// =====================================================================
//  Game: state machine, saves, the API planets talk to, input,
//  updates, world drawing, title and ending screens, main loop.
//  States: title -> intro -> play -> launch -> end -> (next planet | title)
// =====================================================================
const G = { state: 'title', P: null };
let T = 0, ST = 0, LT = 0, ET = 0, shake = 0, isTouch = false;
let S = null;            // progress on the current planet (saved per planet)
let profile = null;      // carries over between planets: gadgets, reputation, finished planets
let moveT = null, pend = null, near = null, hintT = 0, hintCD = 0, idleT = 0;
const pl = { x: 0, y: 0, face: 1, walk: 0, moving: false, hidden: true, dx: 1, dy: 0, z: 0, inv: 0, hop: null, vx: 0, vy: 0, thinT: 0, safe: null };
const THIN_TIME = 1.4; // seconds you can stay on thin ice before it gives way (floes and snow reset it)
const cam = { x: 0, y: 0 };
const parts = [], floats = [];

// ---------------------------------------------------------------- saves
const PROFILE_KEY = 'spacewanderer.profile', planetKey = id => 'spacewanderer.planet.' + id;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
function loadProfile() { profile = Object.assign({ name: '', gadgets: [], repBy: {}, done: {}, tone: {}, memories: [], saga: {} }, store.get(PROFILE_KEY) || {}); SELF.name = (ASK_NAME && profile.name) || 'You'; }
const saveProfile = () => store.set(PROFILE_KEY, profile);
const RANKS = [[0, 'Space Wanderer'], [3, 'Friend of the Locals'], [6, 'Local Hero'], [12, 'Hero of Two Worlds'], [20, 'Galactic Hero']];
const totalRep = () => Object.values(profile.repBy).reduce((a, b) => a + b, 0) + (G.state === 'end' ? 0 : 0);
const rankName = rep => RANKS.filter(r => rep >= r[0]).pop()[1];

function savePlanet() {
  if (G.state !== 'play' || !W) return;
  store.set(planetKey(W.P.id), { S, px: pl.x, py: pl.y,
    items: W.items.map(i => (i.taken ? 1 : 0) + (i.n > 0 ? 0 : 2)), digs: W.digs.map(d => d.st === 1 ? 0 : d.st),
    comp: W.companion && { mode: W.companion.mode, x: W.companion.x, y: W.companion.y },
    crates: W.props.filter(o => o.kind === 'crate').map(o => [Math.round(o.x), Math.round(o.y)]), seen: Array.from(W.seen).join(''),
    rival: W.rival && (W.rival.mode === 'chase' ? 'home' : W.rival.mode) });
}
function loadPlanet(P) {
  const s = store.get(planetKey(P.id)); if (!s || !s.S) return false;
  S = s.S; pl.x = s.px; pl.y = s.py;
  W.items.forEach((it, k) => { const v = s.items[k] || 0; it.taken = !!(v & 1); it.n = v & 2 ? 0 : 1; });
  W.digs.forEach((d, k) => d.st = s.digs[k] || 0);
  if (W.companion && s.comp) Object.assign(W.companion, s.comp);
  if (s.crates) W.props.filter(o => o.kind === 'crate').forEach((o, k) => { if (s.crates[k]) { [o.x, o.y] = s.crates[k]; o.col.x = o.x; o.col.y = o.y; } });
  if (s.seen) for (let i = 0; i < W.seen.length; i++) W.seen[i] = s.seen.charCodeAt(i) === 49 ? 1 : 0;
  if (W.rival && s.rival) { W.rival.mode = s.rival; if (s.rival === 'home' || s.rival === 'retreat') { W.rival.mode = 'home'; W.rival.x = W.rival.hx; W.rival.y = W.rival.hy; } }
  return true;
}
setInterval(savePlanet, 3000);

// ---------------------------------------------------------------- the API planet scripts use
const game = {
  self: SELF, ai: AI,
  hero: () => heroName(),
  tone: k => (profile.tone || {})[k] || 0,                 // how many kind / cheeky answers so far
  memory(id) { if (!profile.memories.includes(id)) { profile.memories.push(id); saveProfile(); snd('quest'); toast(`${AI.name} remembered something!`); } },
  remembers: id => profile.memories.includes(id),
  // Series flags that follow you to later planets (a befriended rival, a promise...). saga(k) reads, saga(k, v) writes.
  saga(k, v) { profile.saga = profile.saga || {}; if (v === undefined) return profile.saga[k]; profile.saga[k] = v; saveProfile(); return v; },
  totalRep: () => totalRep(),
  melt: o => melt(o), frozen: o => isFrozen(o),
  give(k, n = 1) {
    S.inv[k] = (S.inv[k] || 0) + n; const it = W.P.items[k] || { name: k };
    if (it.money) { snd('coin'); floatText(`+${n} ✦`, '#ffd84d'); }
    else if (it.part || it.key) { snd('quest'); toast(`Got the ${it.name}!`); floatText(it.name, '#7ff5ff'); burst(pl.x, pl.y - 40, '#7ff5ff', 18); }
    else { snd('pick'); floatText(`+${n} ${it.name}`, it.col || '#fff'); }
  },
  take(k, n = 1) { S.inv[k] = Math.max(0, (S.inv[k] || 0) - n); },
  has: (k, n = 1) => (S.inv[k] || 0) >= n,
  count: k => S.inv[k] || 0,
  toast, say, sfx: snd,
  float: (t, c = '#fff', o = pl) => floatText(t, c, o.x, o.y - 60),
  burst: (o, c, n) => burst(o.x, o.y - 30, c, n),
  shake: n => { shake = Math.max(shake, n); },
  npc: id => W.npcs.find(n => n.id === id),
  prop: id => W.props.find(o => o.id === id),
  nearest(id, f = () => true) { let b = null, bd = 1e9; for (const i of W.items) if (i.id === id && !i.taken && i.n > 0 && f(i)) { const d = dist(pl.x, pl.y, i.x, i.y); if (d < bd) { bd = d; b = i; } } return b; },
  get player() { return pl; }, get ship() { return W.ship; }, get companion() { return W.companion; }, get rival() { return W.rival; },
  at, point: n => at(n),
  setCompanion(mode) { W.companion.mode = mode; },
  setRival(mode) { W.rival.mode = mode; if (mode === 'chase') { W.rival.t = 0; W.rival.stun = 0; } if (mode === 'awake' || mode === 'home') { W.rival.x = W.rival.hx; W.rival.y = W.rival.hy; } },
  grantGadget(id) { if (!profile.gadgets.includes(id)) { profile.gadgets.push(id); saveProfile(); } toast(`New gadget: ${SW.gadgets[id].name}!`); snd('quest'); burst(pl.x, pl.y - 40, '#7ff5ff', 18); },
  hasGadget,
  rep(n, why) { S.rep = (S.rep || 0) + n; if (why) floatText(`${n > 0 ? '+' : ''}${n} reputation: ${why}`, '#ff9ae6', pl.x, pl.y - 110); },
  missing() { const m = []; for (const [k, n] of Object.entries(W.P.ship.parts)) { const have = S.inv[k] || 0, it = W.P.items[k]; if (have < n) m.push(n - have > 1 ? `${n - have} ${it.name.toLowerCase()}s` : `a ${it.name}`); } return m; },
  inside: (o = pl) => insideChasm(o.x, o.y),
  bubble: (o, t, col) => o === pl || o === AI ? bixBubble(t) : bubble(o, t, { col }),  // speech bubble over someone (pass g.ai for Bix)
  shop,
};

// A generic shop. npc.shop = { buys: { item: { price, keep?(s) } }, sells: { item: { price } } }
function shop(n, msg) {
  const o = [], P = W.P, cfg = n.shop || {};
  for (const [k, v] of Object.entries(cfg.sells || {})) {
    if (S.inv[k] && v.once !== false) continue;
    o.push({ t: `Buy ${P.items[k].name} (${v.price} ✦)`, f: () => {
      if ((S.inv.glims || 0) < v.price) { snd('nope'); return shop(n, (cfg.poor || 'That costs {price} glims. You have {have}.').replace('{price}', v.price).replace('{have}', S.inv.glims || 0)); }
      S.inv.glims -= v.price; game.give(k); return shop(n, cfg.sold || 'Pleasure doing business!'); } });
  }
  for (const [k, v] of Object.entries(cfg.buys || {})) {
    const spare = Math.max(0, (S.inv[k] || 0) - (v.keep ? v.keep(S) : 0)); if (!spare) continue;
    o.push({ t: `Sell ${spare} ${P.items[k].name}${spare > 1 ? 's' : ''} (+${spare * v.price} ✦)`, f: () => { S.inv[k] -= spare; game.give('glims', spare * v.price); return shop(n, cfg.bought || 'Ooh, nice!'); } });
  }
  o.push({ t: 'Bye!', f: () => null });
  return [{ t: msg, o }];
}

// ---------------------------------------------------------------- effects
function floatText(t, c, x = pl.x, y = pl.y - 90) { floats.push({ t, c, x, y, life: 1.6 }); }
function burst(x, y, c, n = 12, sp = 160) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = Math.random() * sp; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: .7, max: .7, r: 3, c, type: 'spark', g: 200 }); } }
function puff(x, y, c, n, type = 'dust', sp = 60, r = 10) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = Math.random() * sp; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .5 - 10, life: 1.2, max: 1.2, r: r * (0.6 + Math.random() * .8), c, type, g: -10 }); } }

// ---------------------------------------------------------------- story helpers
function chapterNow() { const C = W.P.chapters; for (let i = 0; i < C.length; i++) if (!C[i].done(S, game)) return i + 1; return C.length; }
function goal() { return W.P.goals(S, game) || { t: '', o: null }; }

// ---------------------------------------------------------------- flow
function startPlanet(P, fresh) {
  G.P = P; buildWorld(P);
  S = { inv: {}, f: {}, ch: 0, t: 0, rep: 0 }; for (const k in P.items) S.inv[k] = 0;
  pl.hidden = true; pl.hop = null; pl.inv = 0; pl.vx = pl.vy = pl.thinT = 0; pl.safe = null; dlg = null; moveT = pend = null; parts.length = floats.length = toasts.length = bubbles.length = 0; book = null; stickReset(); logOpen = null;
  if (!fresh && loadPlanet(P)) { G.state = 'play'; pl.hidden = false; toast(`Welcome back, ${heroName()}!`); cam.x = pl.x; cam.y = pl.y; return; }
  store.del(planetKey(P.id));
  G.state = 'intro'; ST = 0;
  const sp = at(P.ship.pos); Object.assign(W.ship, { x: sp.x - 1100, y: sp.y - 900, ang: 2.25, landed: false });
  cam.x = sp.x + 80; cam.y = sp.y - 80;
}
const planetIndex = () => SW.planets.indexOf(G.P);
function nextPlanet() { const i = SW.planets.findIndex(p => !profile.done[p.id]); return SW.planets[i < 0 ? 0 : i]; }
function toTitle() { G.state = 'title'; W = null; }
function startLaunch() {
  G.state = 'launch'; LT = 0; dlg = null; snd('quest'); store.del(planetKey(W.P.id));
  const r = W.rival; if (r && W.P.ending.rivalCameo) Object.assign(r, { x: W.ship.x + 520, y: W.ship.y + 60, mode: 'awake', cameo: true, z: 0, face: -1, stun: 0, yell: 0 });
}
function finishPlanet() {
  G.state = 'end'; ET = 0;
  SW.shipSystems && SW.shipSystems.commit(); // [ship hook] keep this planet's repairs
  const P = W.P; profile.repBy[P.id] = Math.max(profile.repBy[P.id] || 0, S.rep || 0);
  profile.done[P.id] = { time: Math.round(S.t), best: Math.min(S.t, (profile.done[P.id] || {}).best || 1e9) }; saveProfile();
}

// ---------------------------------------------------------------- input
const keys = {};
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
  if (G.state === 'name') { if (k === 'backspace' || !e.repeat) nameKey(k, e.key); return; }
  if (!e.repeat) onKey(k);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function onKey(k) {
  initAudio();
  if (k === 'x') { muted = !muted; return; }
  if (G.state === 'title') return beginGame(k === 'n');
  if (G.state === 'end') { if (ET > 1.5) endContinue(); return; }
  if (dlg) {
    const p = page();
    if (p.o && /^[1-6]$/.test(k)) return dlgChoose(+k - 1);
    if (p.o && (k === 'arrowup' || k === 'w')) dlg.sel = (dlg.sel + p.o.length - 1) % p.o.length;
    if (p.o && (k === 'arrowdown' || k === 's')) dlg.sel = (dlg.sel + 1) % p.o.length;
    if (k === 'e' || k === ' ' || k === 'enter') dlgAdvance();
    if (k === 'escape' && !p.o) dlg = null;
    return;
  }
  if (G.state !== 'play') return;
  if (book) return bookKey(k);
  const tab = BOOK.find(b => b.key === k || (k === 'i' && b.id === 'backpack'));
  if (tab) return openBook(tab.id);
  if (k === 'tab') return openBook();
  const gd = ownedGadgets().find(g => g.key === k);
  if (gd && !(near && k === ' ' && dist(pl.x, pl.y, near.x, near.y) < 60)) return gd.use();
  if ((k === 'e' || k === ' ' || k === 'enter') && near) interact(near);
  if (k === 'q') logOpen = !logOpen;
  if (k === 'h') askHint();
  if (k === 'g') toggleAssist();
}
cv.addEventListener('pointerdown', e => {
  initAudio(); if (e.pointerType === 'touch') isTouch = true;
  const sx = e.clientX, sy = e.clientY;
  if (book) for (const a of scrollAreas) if (sx >= a.x && sx <= a.x + a.w + 12 && sy >= a.y && sy <= a.y + a.h) bookDrag = { id: e.pointerId, y: sy, sk: a.sk };
  for (const r of uiRects) if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) return r.f();
  if (G.state === 'title') return beginGame(false);
  if (G.state === 'name') { nameIn.focus(); return; }
  if (G.state === 'end') { if (ET > 1.5) endContinue(); return; }
  if (dlg) return dlgAdvance();
  if (G.state !== 'play') return;
  if (book) return closeBook(); // a tap outside the book closes it
  if (e.pointerType === 'touch') { stickDown(e.pointerId, sx, sy); return; } // drag = stick, tap = walk/use (on release)
  worldTap(sx, sy);
});
addEventListener('pointermove', e => { if (bookDrag && bookDrag.id === e.pointerId) { bookScroll[bookDrag.sk] = (bookScroll[bookDrag.sk] || 0) - (e.clientY - bookDrag.y); bookDrag.y = e.clientY; } else stickMove(e.pointerId, e.clientX, e.clientY); });
addEventListener('pointerup', e => { bookDrag = null; if (G.state === 'play' && !dlg && !book) stickUp(e.pointerId); else stickReset(); });
addEventListener('pointercancel', stickReset);
cv.addEventListener('wheel', e => { for (const a of scrollAreas) if (e.clientX >= a.x && e.clientX <= a.x + a.w + 12 && e.clientY >= a.y && e.clientY <= a.y + a.h) bookScroll[a.sk] = (bookScroll[a.sk] || 0) + e.deltaY; }, { passive: true });
// A tap or click on the world: walk there, or walk to the thing and use it.
function worldTap(sx, sy) {
  const wx = (sx - VW / 2) / ZOOM + cam.x, wy = (sy - VH / 2) / ZOOM + cam.y;
  let hit = null;
  for (const o of interactables()) if (dist(wx, wy, o.x, o.y - 30) < (o.kind === 'ship' ? 90 : 45)) hit = o;
  if (hit) { if (near === hit) { interact(hit); return; } pend = hit; moveT = { x: hit.x, y: hit.y + 30 }; }
  else { pend = null; moveT = { x: wx, y: wy }; }
}
function endContinue() { const i = planetIndex(); if (SW.planets[i + 1]) startPlanet(SW.planets[i + 1], true); else toTitle(); }

// ---------------------------------------------------------------- interaction
function interactables() {
  const L = [...W.npcs, ...W.props.filter(o => { const k = kindOf(o); return !(k && (k.passive || (k.canInteract && !k.canInteract(o)))); }), W.ship];
  if (W.rival && W.rival.mode !== 'chase') L.push(W.rival);
  if (W.companion && isFrozen(W.companion)) L.push(W.companion); // a frozen friend can be melted with E
  return L;
}
const VERBS = { npc: 'Talk', rival: 'Talk', ship: 'Check', note: 'Read', switch: 'Press', chest: 'Open' };
const verbOf = o => isFrozen(o) ? (hasGadget('heatlamp') ? 'Melt' : 'Look') : o.verb || (kindOf(o) && kindOf(o).verb) || VERBS[o.kind] || 'Examine';
// Optional help: a hint ping (cooldown) shows the way for a few seconds; "assist" keeps the arrow on.
function askHint() {
  if (hintCD > 0) { floatText(`Antenna recharging... ${Math.ceil(hintCD)}s`, '#bfe3ff'); return; }
  hintT = 7; hintCD = 20; snd('blip'); tone(880, .3, 'sine', .1, 1320);
  const g = goal(); bixBubble(g.dir || 'Ping! Follow the arrow.');
  if (W.companion && W.companion.mode === 'pal') W.companion.lead = 3;
}
function toggleAssist() { profile.assist = !profile.assist; saveProfile(); toast(profile.assist ? 'Assist: arrow always on' : 'Assist off: explore! (H for a hint)'); }
// Remembers what you have talked to or looked at: S.f.saw_<id> (the journal and the map use it).
// It is set after the talk script runs, so a script can check !s.f.saw_<id> for a first meeting.
function interact(o) { stickReset(); useThing(o); if (o.id) S.f['saw_' + o.id] = true; }
function useThing(o) {
  const P = W.P;
  if (isFrozen(o)) return frozenTouch(o);
  if (o.kind === 'ship') return say(AI, shipTalk());
  if (kindOf(o) && kindOf(o).interact) return kindOf(o).interact(o);
  if (o.kind === 'switch') return pressSwitch(o);
  if (o.kind === 'npc' && o.shop && !P.talk[o.id]) return say(o, shop(o, o.shop.hello || 'Welcome!'));
  if (o.kind === 'note') S.f['read_' + o.id] = true;
  const pages = P.talk[o.id] ? P.talk[o.id](S, game) : o.text;
  say(o.kind === 'npc' || o.kind === 'rival' ? o : AI, pages); // things are described by the ship AI
}
function shipTalk() {
  if (SW.shipSystems && W.P.repairs) return SW.shipSystems.talk(); // [ship hook] systems board, repairs, launch (src/engine/ship.js)
  const m = game.missing();
  if (m.length) return [{ w: AI, t: `Diagnostics: still missing ${listify(m)}. I'd fetch them myself, but... no legs.` }];
  const block = W.P.ship.canLaunch && W.P.ship.canLaunch(S, game); if (block) return [{ w: AI, t: block }];
  return [{ w: AI, t: W.P.ship.ready || 'Everything is here. Time to fix this bird!', o: [
    { t: 'Repair and launch!', f: () => { const lt = W.P.ship.launchTalk; if (!lt) { startLaunch(); return null; } return [...lt(S, game), { w: AI, t: W.P.ship.launchLine || 'Engines on. Hold on to your helmet!', f: startLaunch }]; } },
    { t: 'Not yet, I want to look around.', f: () => null }] }];
}
// Switch puzzles: props { kind:'switch', group, k (code letter), c (color) } + P.puzzles[group] = { code, solved(s), onSolve, onWrong }
function pressSwitch(o) {
  const pz = W.P.puzzles[o.group], key = 'seq_' + o.group;
  if (pz.solved(S)) return floatText('Click. Nothing.', '#fff', o.x, o.y - 50);
  S.f[key] = (S.f[key] || '') + o.k; snd('blip'); tone(300 + S.f[key].length * 200, .15, 'triangle', .12); burst(o.x, o.y - 30, o.c, 8, 90);
  if (!pz.code.startsWith(S.f[key])) { S.f[key] = ''; snd('zap'); shake = 10; floatText('Wrong order! ZAP!', '#ff6b6b', o.x, o.y - 60); pz.onWrong && pz.onWrong(S, game); return; }
  floatText(o.name.split(' ')[0] + '...', o.c, o.x, o.y - 60);
  if (S.f[key] === pz.code) pz.onSolve(S, game);
}

// ---------------------------------------------------------------- update
function update(dt) {
  T += dt;
  for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; if (p.type !== 'spark') { p.vx *= .97; p.r += dt * 8; } }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
  for (const f of floats) { f.life -= dt; f.y -= 30 * dt; } while (floats.length && floats[0].life <= 0) floats.shift();
  for (const t of toasts) t.life -= dt; while (toasts.length && toasts[0].life <= 0) toasts.shift();
  shake = Math.max(0, shake - dt * 30); chapT = Math.max(0, chapT - dt);
  updateDialog(dt); updateUI(dt);
  if (!W) { if (G.state === 'end') ET += dt; return; }
  if (W.ship.wreck && W.ship.landed) { // smoke from the wreck
    W.smokeT = (W.smokeT || 0) - dt;
    if (W.smokeT < 0) { W.smokeT = .14; const a = W.ship.ang; parts.push({ x: W.ship.x - Math.sin(a) * 60 + R(-8, 8), y: W.ship.y + Math.cos(a) * 60 - 20, vx: R(-10, 10), vy: -40, life: 2, max: 2, r: 8, c: '#6d6780', type: 'smoke', g: -5 }); }
    if (Math.random() < .03) burst(W.ship.x + R(-40, 40), W.ship.y - R(20, 50), '#ffd84d', 4, 100);
  }
  if (G.state === 'intro') updateIntro(dt);
  else if (G.state === 'play') { if (!book) updatePlay(dt); } // the book pauses the world
  else if (G.state === 'launch') updateLaunch(dt);
  else if (G.state === 'end') ET += dt;
}
function camFollow(dt, tx, ty, s = 6, clampIt = true) {
  if (clampIt) { const hw = VW / 2 / ZOOM, hh = VH / 2 / ZOOM; tx = hw * 2 >= W.w ? W.w / 2 : clamp(tx, hw, W.w - hw); ty = hh * 2 >= W.h ? W.h / 2 : clamp(ty, hh, W.h - hh); }
  const k = 1 - Math.exp(-s * dt); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
}
function updateIntro(dt) {
  ST += dt; const sh = W.ship, sp = at(W.P.ship.pos), sx = sp.x - 1100, sy = sp.y - 900;
  if (ST < 1.5) {
    const k = ST / 1.5; sh.x = sx + (sp.x - sx) * k; sh.y = sy + (sp.y - sy) * k * k; sh.ang = Math.atan2(sp.y - sy, sp.x - sx) + Math.PI / 2;
    parts.push({ x: sh.x - 40, y: sh.y - 40, vx: R(-30, 30), vy: R(-30, 30), life: .6, max: .6, r: 14, c: Math.random() < .5 ? '#ff9f43' : '#ffd84d', type: 'fire', g: 0 });
    parts.push({ x: sh.x - 60, y: sh.y - 60, vx: R(-20, 20), vy: R(-20, 20), life: 1.2, max: 1.2, r: 12, c: '#8a8399', type: 'smoke', g: -5 });
  } else if (!sh.landed) {
    Object.assign(sh, { x: sp.x, y: sp.y, ang: W.P.ship.ang ?? 1.25, landed: true }); shake = 22; snd('boom');
    puff(sh.x, sh.y, '#e2c08d', 40, 'dust', 220, 16); burst(sh.x, sh.y - 30, '#ffb347', 30, 300);
  }
  if (ST > 2.8 && pl.hidden) { pl.hidden = false; pl.x = sh.x + 70; pl.y = sh.y + 70; puff(pl.x, pl.y - 20, '#ffffff', 12, 'dust', 60, 8); snd('pick'); }
  if (!pl.hidden && ST < 3.4) pl.y = sh.y + 70 - Math.sin((ST - 2.8) / .6 * Math.PI) * 30;
  if (ST > 3.6 && !dlg && !S.f.introDone) {
    S.f.introDone = true;
    const I = W.P.intro, L = I.lines.map(t => typeof t === 'string' ? { t } : t);
    L.push({ t: I.hint || 'Walk with WASD or the arrows (Shift runs), or tap where to go. E talks and uses things. Stuck? H and I ping you a hint. M opens the map.', f: () => { G.state = 'play'; } });
    say(I.by === 'self' ? SELF : AI, L);
  }
  camFollow(dt, sp.x + 60, sp.y - 60, 3);
}
function stepToward(o, tx, ty, sp, dt) { const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy); if (d < 4) return true; const s = Math.min(d, sp * dt); o.x += dx / d * s; o.y += dy / d * s; if (Math.abs(dx) > 2) o.face = dx > 0 ? 1 : -1; return false; }
function updatePlay(dt) {
  const P = W.P;
  S.t += dt; pl.inv = Math.max(0, pl.inv - dt); hintT = Math.max(0, hintT - dt); hintCD = Math.max(0, hintCD - dt);
  for (const o of W.props) { const k = kindOf(o); if (k && k.update) k.update(o, dt); }
  // map fog: reveal around the player
  { const cx = pl.x / SEEN | 0, cy = pl.y / SEEN | 0; for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 4; x <= cx + 4; x++) if (x >= 0 && y >= 0 && x < W.seenW && y * W.seenW + x < W.seen.length && (x - cx) ** 2 + (y - cy) ** 2 < 14) W.seen[y * W.seenW + x] = 1; }
  const c = chapterNow(); if (c !== S.ch) { S.ch = c; chapT = 3.5; snd('quest'); }
  // ---- player movement
  let ix = 0, iy = 0;
  if (!dlg && !pl.hop) {
    ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    iy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    if (stick.on) { ix = stick.x; iy = stick.y; }
    if (ix || iy) moveT = pend = null;
    else if (moveT) {
      const dx = moveT.x - pl.x, dy = moveT.y - pl.y, d = Math.hypot(dx, dy);
      if (d < (iceAt(pl.x, pl.y) === 'ice' ? 40 : 8) || (pend && dist(pl.x, pl.y, pend.x, pend.y) < (pend.kind === 'ship' ? 130 : 70))) { moveT = null; if (pend) { interact(pend); pend = null; } }
      else { ix = dx / d; iy = dy / d; }
    }
  }
  const l = Math.hypot(ix, iy);
  pl.moving = l > 0 && !pl.hop; idleT = pl.moving || dlg ? 0 : idleT + dt;
  const wasHop = !!pl.hop;
  if (pl.hop) { SW.gadgets.hopboots.update(dt); pl.vx = pl.vy = 0; }
  else {
    const ox = pl.x, oy = pl.y, slip = iceAt(pl.x, pl.y) === 'ice';
    let tx = 0, ty = 0;
    if (l) {
      pl.dx = ix / l; pl.dy = iy / l;
      const run = keys.shift || (stick.on && l > .85) || (moveT && Math.hypot(moveT.x - pl.x, moveT.y - pl.y) > 380), sp = run ? 340 : 240; pl.running = run;
      tx = pl.dx * sp; ty = pl.dy * sp;
    }
    // on slippery ice you speed up and slow down gently, and keep gliding; everywhere else you stop at once
    if (dlg) pl.vx = pl.vy = 0;
    else if (slip) { const k = 1 - Math.exp(-(l ? 1.7 : .45) * dt); pl.vx += (tx - pl.vx) * k; pl.vy += (ty - pl.vy) * k; } else { pl.vx = tx; pl.vy = ty; }
    if (pl.vx || pl.vy) {
      if (l) pushCrates(dt);
      pl.x += pl.vx * dt; pl.y += pl.vy * dt; collide(pl, 16);
      if (slip) { pl.vx = (pl.x - ox) / dt; pl.vy = (pl.y - oy) / dt; if (!l && Math.hypot(pl.vx, pl.vy) < 12) pl.vx = pl.vy = 0; }
      if (Math.abs(pl.vx) > 20 && (l ? Math.abs(ix) > .2 : true)) pl.face = pl.vx > 0 ? 1 : -1;
      if (l) pl.walk += dt * (pl.running ? 15 : 11);
      if (l && moveT && Math.hypot(pl.x - ox, pl.y - oy) < 240 * dt * .2) { for (const gd of ownedGadgets()) gd.onBlocked && gd.onBlocked(); moveT = null; }
      if (Math.random() < dt * 8) parts.push({ x: pl.x + R(-6, 6), y: pl.y, vx: R(-10, 10), vy: -8, life: .5, max: .5, r: 4, c: slip ? '#ffffff' : (P.dust || '#e9d6a6'), type: 'dust', g: 0 });
    }
  }
  updateThinIce(dt, wasHop && !pl.hop);
  // ---- pickups
  for (const i of W.items) {
    if (i.taken || i.n <= 0 || dist(pl.x, pl.y, i.x, i.y) > (i.stays ? 46 : 36)) continue;
    if (i.stays) i.n = 0; else i.taken = true;
    S.inv[i.item] = (S.inv[i.item] || 0) + 1; snd('pick'); burst(i.x, i.y - 14, i.c || '#fff', 12);
    const it = P.items[i.item]; floatText(i.label ? i.label(S) : `+1 ${it.name}`, it.col || '#fff');
    i.onPick && i.onPick(S, game, i);
  }
  // ---- chests that open when the story says so
  for (const o of W.props) if (o.kind === 'chest' && o.opens(S) && !S.f['got_' + o.id] && dist(pl.x, pl.y, o.x, o.y) < 50) { S.f['got_' + o.id] = true; game.give(o.gives); o.onOpen && o.onOpen(S, game); }
  updateCompanion(dt); updatePatrols(dt); updateRival(dt);
  // ---- wandering locals
  for (const n of W.npcs) {
    n.moving = false; if (!n.wander) continue;
    if (dist(n.x, n.y, pl.x, pl.y) < 110 || (dlg && dlg.who === n)) continue;
    if (n.wait > 0) { n.wait -= dt; continue; }
    if (n.tx === undefined || dist(n.x, n.y, n.tx, n.ty) < 6) { const h = at(n.wander.at), a = Math.random() * TAU, r = Math.random() * n.wander.r; n.tx = h.x + Math.cos(a) * r; n.ty = h.y + Math.sin(a) * r; n.wait = .5 + Math.random() * 2.5; continue; }
    stepToward(n, n.tx, n.ty, 50, dt); n.moving = true;
  }
  // ---- what can I interact with?
  near = null; let bd = 1e9;
  if (!pl.hop) for (const o of interactables()) { const d = dist(pl.x, pl.y, o.x, o.y), r = o.kind === 'ship' ? 135 : o.reach || (o.kind === 'switch' ? 42 : 72); if (d < r && d < bd) { bd = d; near = o; } }
  camFollow(dt, pl.x, pl.y - 30);
}
// Thin ice: it cracks while you stand on it (hops land with a thud). Too long and you fall through:
// back to the last safe spot, shivering, minus a couple of glims. Never a dead end.
function updateThinIce(dt, landed) {
  for (const h of W.holes) h.t -= dt; while (W.holes.length && W.holes[0].t <= 0) W.holes.shift();
  if (pl.hop || pl.hidden) return;
  const thin = iceAt(pl.x, pl.y) === 'thin' && !dlg;
  if (!thin) { pl.thinT = 0; if (!iceAt(pl.x, pl.y) || !pl.safe) pl.safe = { x: pl.x, y: pl.y }; return; }
  const before = pl.thinT; pl.thinT += dt + (landed ? .5 : 0);
  if (landed) floatText(pick(['Thud!', 'Crrrack...']), '#bfe3ff');
  if ((before / .35 | 0) !== (pl.thinT / .35 | 0)) { snd('crack'); shake = Math.max(shake, 2); }
  if (pl.thinT < THIN_TIME) return;
  const P = W.P, lost = Math.min(P.thinPenalty ?? 2, S.inv.glims || 0);
  W.holes.push({ x: pl.x, y: pl.y, t: 4 }); snd('splash'); puff(pl.x, pl.y, '#7fd8f0', 18, 'dust', 160, 10); shake = 12;
  S.inv.glims = (S.inv.glims || 0) - lost;
  const b = pl.safe || at(P.ship.pos); pl.x = b.x; pl.y = b.y; pl.vx = pl.vy = 0; pl.thinT = 0; pl.inv = 1.2; moveT = pend = null; collide(pl, 16);
  floatText(lost ? `SPLOSH! Brrr... -${lost} glims` : 'SPLOSH! Brrr...', '#7ff5ff');
  P.onFall && P.onFall(S, game);
}
function updateCompanion(dt) {
  const c = W.companion; if (!c) return;
  c.mode = c.mode || 'lost'; c.moving = false; c.squeak = (c.squeak || 0) - dt;
  if (isFrozen(c)) return;
  const dn = dist(pl.x, pl.y, c.x, c.y);
  if (c.mode === 'lost' && dn < 55 && c.squeak < 0) { c.squeak = 2; W.P.companion.onTouch(S, game, c); }
  let tx = null, ty = null, sp = 280;
  if ((c.mode === 'follow' || c.mode === 'pal') && dn > 60) { tx = pl.x - pl.face * 40; ty = pl.y + 10; }
  // when you stand around for a while, the companion runs a little way toward the goal
  if (c.mode === 'pal' && idleT > 9 && !c.sit) { c.lead = 3; idleT = -6; }
  if (c.lead > 0) { c.lead -= dt; const g = goal(); if (g.o) { const dx = g.o.x - pl.x, dy = g.o.y - pl.y, d = Math.hypot(dx, dy) || 1, k = Math.min(200, d); tx = pl.x + dx / d * k; ty = pl.y + dy / d * k; if (!c.said) { c.said = 1; bubble(c, c.leadText || 'This way!'); snd('squeak'); } } } else c.said = 0;
  if (c.mode === 'home') { const h = at(c.home); tx = h.x; ty = h.y; }
  if (c.mode === 'pal') {
    if (c.sit) { tx = c.sit.x; ty = c.sit.y; sp = 220; }
    else if (dn > 500 || (pl.hop && insideChasm(pl.x, pl.y) !== insideChasm(c.x, c.y))) { c.x = pl.x - pl.face * 40; c.y = pl.y + 10; }
    if (c.digs && !c.sit && !(c.lead > 0)) {
      const spot = W.digs.find(d => d.st === 0 && dist(d.x, d.y, c.x, c.y) < 200 && dist(d.x, d.y, pl.x, pl.y) < 260) || W.digs.find(d => d.st === 1);
      if (spot) {
        if (spot.st === 0) { spot.st = 1; spot.t = 0; snd('squeak'); bubble(c, c.sniff || 'Sniff sniff!'); }
        if (dist(c.x, c.y, spot.x, spot.y) > 8) { tx = spot.x; ty = spot.y; sp = 200; }
        else { tx = null; spot.t += dt; c.moving = true; if (Math.random() < dt * 20) puff(spot.x, spot.y, '#c29c68', 1, 'dust', 80, 5); if (spot.t > 1.2) { spot.st = 2; snd('pick'); burst(spot.x, spot.y - 10, '#ffd84d', 12); } }
      }
      for (const d of W.digs) if (d.st === 2 && dist(pl.x, pl.y, d.x, d.y) < 40) { d.st = 3; game.give('glims', c.digs); }
    }
  }
  if (tx !== null) { const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if (d > 6) { const s = Math.min(d * 3, sp); c.x += dx / d * s * dt; c.y += dy / d * s * dt; c.moving = true; c.face = dx > 0 ? 1 : -1; } }
}
// Guards that orbit a point with a searchlight cone. Caught = tossed out (no health, no game over).
function updatePatrols(dt) {
  const P = W.P, off = P.patrolsOff && P.patrolsOff(S);
  for (const d of W.patrols) {
    if (!off) d.a += d.speed * dt * (dlg ? 0 : 1);
    d.x = d.c.x + Math.cos(d.a) * d.r; d.y = d.c.y + Math.sin(d.a) * d.r; d.off = off;
    if (off) { d.z = Math.max(0, d.z - dt * 60); continue; }
    const sg = Math.sign(d.speed); d.dx = -Math.sin(d.a) * sg; d.dy = Math.cos(d.a) * sg;
    if (!dlg && !pl.inv && !pl.hop) {
      const px = pl.x - d.x, py = pl.y - d.y, pd = Math.hypot(px, py);
      if (pd < d.cone && (px * d.dx + py * d.dy) / (pd || 1) > Math.cos(d.spread) && !inCover(pl.x, pl.y) && !sightBlocked(d.x, d.y, pl.x, pl.y)) {
        d.alarm = .6; snd('zap'); shake = 14; burst(pl.x, pl.y - 30, '#ffd84d', 24, 240);
        const o = at(P.patrolToss); pl.x = o.x; pl.y = o.y; pl.hop = null; pl.inv = 1.5; moveT = pend = null;
        toast(P.spottedText || 'ZAP! You got caught!'); P.onSpotted && P.onSpotted(S, game);
      }
    }
    d.alarm = Math.max(0, (d.alarm || 0) - dt);
  }
}
// The rival: sleeps, chases (catching you only costs a few glims), retreats home.
function updateRival(dt) {
  const r = W.rival; if (!r) return; const C = r.chase || {};
  if (r.mode === 'chase' && !dlg) {
    r.t += dt;
    if (r.stun > 0) r.stun -= dt;
    else if (stepToward(r, pl.x, pl.y, C.speed || 185, dt) || dist(r.x, r.y, pl.x, pl.y) < 34) {
      if (!pl.hop && !pl.inv) {
        const lost = Math.min(C.penalty || 5, S.inv.glims || 0); S.inv.glims -= lost; r.stun = 1.8; pl.inv = 1.8; shake = 10; snd('nope');
        const a = Math.atan2(pl.y - r.y, pl.x - r.x); pl.x += Math.cos(a) * 70; pl.y += Math.sin(a) * 70; collide(pl, 16);
        floatText(lost ? (C.caughtText || 'Caught! You dropped {n} glims!').replace('{n}', lost) : 'Shaken around!', '#ff6b6b');
      }
    }
    let why = null;
    for (const z of C.safe || []) { const q = at(z.at); if (dist(pl.x, pl.y, q.x, q.y) < z.r && (!z.when || z.when(S))) why = z.why; }
    if (!why && r.t > (C.timeout || 50)) why = 'tired';
    if (why) { r.mode = 'retreat'; C.onEnd && C.onEnd(why, S, game); }
  } else if (r.mode === 'retreat') { if (stepToward(r, r.hx, r.hy, 150, dt)) r.mode = 'home'; }
  r.moving = r.mode === 'chase' && r.stun <= 0 || r.mode === 'retreat';
}
function updateLaunch(dt) {
  LT += dt; const sh = W.ship;
  if (LT < 1.6) {
    sh.ang += (0 - sh.ang) * Math.min(1, dt * 2.5);
    if (Math.random() < dt * 25) burst(sh.x + R(-50, 50), sh.y - R(10, 90), pick(['#ffd84d', '#7ff5ff', '#ffffff']), 3, 120);
    if (Math.random() < dt * 6) tone(1200 + Math.random() * 800, .04, 'square', .03);
  } else if (sh.wreck) { sh.wreck = false; sh.ang = 0; snd('pick'); puff(sh.x, sh.y, '#ffffff', 20, 'dust', 120, 12); }
  if (LT > 2.1 && !pl.hidden) { pl.hidden = true; puff(pl.x, pl.y - 20, '#ffffff', 10); snd('pick'); }
  if (LT > 2.6 && !sh.lit) { sh.lit = true; snd('launch'); }
  if (LT > 2.6) {
    sh.fl = Math.min(1.3, sh.fl + dt * 1.2); shake = Math.max(shake, 4);
    for (let i = 0; i < 3; i++) parts.push({ x: sh.x + R(-14, 14), y: sh.y - sh.alt + 80, vx: R(-60, 60), vy: R(60, 160), life: .7, max: .7, r: 12, c: pick(['#ff9f43', '#ffd84d', '#ff6b6b']), type: 'fire', g: 0 });
    if (sh.alt < 40) puff(sh.x + R(-30, 30), sh.y + 10, '#e2c08d', 2, 'dust', 200, 14);
  }
  if (LT > 3.8) { sh.vy = (sh.vy || 0) + dt * 500; sh.alt += sh.vy * dt; }
  const r = W.rival, E = W.P.ending;
  if (r && r.cameo) { // the rival's last desperate grab
    if (LT > 1) r.moving = !stepToward(r, sh.x + 120, sh.y + 50, 260, dt);
    if (LT > 1.2 && !r.yell) { r.yell = 1; bubble(r, (typeof E.rivalShout === 'function' ? E.rivalShout(S) : E.rivalShout) || 'STOP!', { col: '#eaffd0' }); }
    r.z = LT > 3.9 && LT < 4.7 ? Math.sin((LT - 3.9) / .8 * Math.PI) * 90 : 0; if (LT > 3.9) r.face = -1;
    if (LT > 4.7 && r.yell === 1) { r.yell = 2; bubble(r, (typeof E.rivalMiss === 'function' ? E.rivalMiss(S) : E.rivalMiss) || 'NOOOO!', { col: '#eaffd0' }); }
  }
  camFollow(dt, sh.x, sh.y - sh.alt * .9 - 40, 5, false);
  if (LT > 8.5) finishPlanet();
}

// ---------------------------------------------------------------- drawing the world
function camT() { const sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake; ctx.setTransform(DPR * ZOOM, 0, 0, DPR * ZOOM, DPR * (VW / 2 - (cam.x + sx) * ZOOM), DPR * (VH / 2 - (cam.y + sy) * ZOOM)); }
const uiT = () => ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
function tag(t, x, y, active) {
  font(14); const w = ctx.measureText(t).width + 18 + (active ? 30 : 0);
  ctx.lineWidth = 2.5; rr(x - w / 2, y - 13, w, 26, 13); fs(active ? '#fff7d6' : 'rgba(255,255,255,.85)');
  ctx.fillStyle = OL; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (active) { ctx.fillText(t, x + 14, y + 1); rr(x - w / 2 + 5, y - 9, 22, 18, 6); fs('#ffd84d'); ctx.fillStyle = OL; font(12); ctx.fillText(isTouch ? '👆' : 'E', x - w / 2 + 16, y + 1); }
  else ctx.fillText(t, x, y + 1);
  ctx.lineWidth = 3;
}
function drawEntity(o) {
  if (o === pl) { if (pl.inv > 0 && (T * 12 | 0) % 2) return; SW.looks.astro(pl, pl.x, pl.y, 1); return; }
  switch (o.kind) {
    case 'npc': return SW.looks[o.style || 'blib'](o, o.x, o.y, 1, { lookX: clamp((pl.x - o.x) / 120, -1, 1) });
    case 'companion': return SW.looks[o.style || 'fluff'](o, o.x, o.y, 1);
    case 'rival': return SW.looks[o.style](o, o.x, o.y, 1);
    case 'patrol': return SW.looks[o.style || 'drone'](o);
    case 'ship': return SW.looks.ship(o);
    case 'dig': return SW.art.dig.draw(o);
    case 'pickup': return SW.art[o.look].draw(o);
    case 'decor': return SW.art[o.type].draw(o);
    default: return kindOf(o) && kindOf(o).draw ? kindOf(o).draw(o) : SW.art[o.art || o.kind].draw(o); // props
  }
}
function drawWorld() {
  const P = W.P;
  camT();
  const hw = VW / 2 / ZOOM, hh = VH / 2 / ZOOM, x0 = cam.x - hw - 80, x1 = cam.x + hw + 80, y0 = cam.y - hh - 60, y1 = cam.y + hh + 160;
  const inV = (x, y) => x > x0 && x < x1 && y > y0 && y < y1 + 60;
  drawGround(x0, y0, x1, y1);
  // props get their visual state from the story
  for (const o of W.props) {
    if (o.kind === 'switch') { const pz = P.puzzles[o.group]; o.lit = pz.solved(S) || (S.f['seq_' + o.group] || '').includes(o.k); }
    if (o.kind === 'chest') { o.open = o.opens(S); o.full = !S.f['got_' + o.id]; }
    if (o.kind === 'note') o.read = S.f['read_' + o.id];
    if (o.state) o.state(S, o);
  }
  // searchlight cones lie on the ground
  for (const d of W.patrols) if (!d.off && inV(d.x, d.y)) {
    const a = Math.atan2(d.dy, d.dx); ctx.fillStyle = d.alarm ? 'rgba(255,90,90,.4)' : 'rgba(255,236,140,.33)';
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.arc(d.x, d.y, d.cone, a - d.spread, a + d.spread); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,236,140,.8)'; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
  }
  const L = [];
  for (const d of W.decor) if (inV(d.x, d.y)) L.push(d);
  for (const i of W.items) if (!i.taken && inV(i.x, i.y)) L.push(i);
  for (const n of W.npcs) if (inV(n.x, n.y)) L.push(n);
  for (const o of W.props) if (inV(o.x, o.y)) L.push(o);
  for (const d of W.patrols) if (inV(d.x, d.y)) L.push(d);
  for (const d of W.digs) if (d.st && d.st < 3 && inV(d.x, d.y)) L.push(d);
  if (W.companion) L.push(W.companion);
  if (W.rival && (G.state !== 'launch' || W.rival.cameo)) L.push(W.rival);
  if (!pl.hidden) L.push(pl);
  L.push(W.ship);
  L.sort((a, b) => a.y - b.y);
  for (const o of L) { ctx.strokeStyle = OL; ctx.lineWidth = 3; drawEntity(o); if (o !== pl && o.kind !== 'iceblock' && o.kind !== 'decor' && isFrozen(o)) drawFrozen(o); }
  // ambient: butterflies flutter around and flee from you
  for (const amb of P.ambient || []) {
    if (amb.type !== 'butterflies') continue;
    if (!amb.list) { const c = at(amb.at); amb.list = Array.from({ length: amb.n }, (_, i) => ({ x: c.x + Math.sin(i * 9.1) * amb.spread, y: c.y + Math.cos(i * 5.3) * amb.spread * .7, vx: 0, vy: 0, c: pick(['#ffb3d1', '#fff2a8', '#c9b6ff', '#7ff5ff']), p: i })); }
    for (const b of amb.list) {
      const d = dist(b.x, b.y, pl.x, pl.y); if (d < 110) { b.vx += (b.x - pl.x) / d * 30; b.vy += (b.y - pl.y) / d * 30; }
      b.vx = (b.vx + Math.sin(T * 2 + b.p) * 4) * .95; b.vy = (b.vy + Math.cos(T * 1.7 + b.p * 2) * 4) * .95; b.x = clamp(b.x + b.vx * .016, 60, W.w - 60); b.y = clamp(b.y + b.vy * .016, 60, W.h - 60);
      if (!inV(b.x, b.y)) continue; const f = Math.abs(Math.sin(T * 14 + b.p)) * 7 + 2, h = 26 + Math.sin(T * 3 + b.p) * 6;
      ctx.fillStyle = 'rgba(35,25,60,.15)'; ell(b.x, b.y, 5, 2); ctx.fill(); ctx.lineWidth = 2; ell(b.x - f / 2, b.y - h, f / 2, 5); fs(b.c); ell(b.x + f / 2, b.y - h, f / 2, 5); fs(b.c); ctx.lineWidth = 3;
    }
  }
  // ambient: fireflies
  for (const amb of P.ambient || []) {
    if (amb.type !== 'fireflies') continue; const c = at(amb.at);
    for (let i = 0; i < amb.n; i++) { const fx = c.x + Math.sin(i * 12.9) * amb.spread + Math.sin(T * .7 + i) * 30, fy = c.y + Math.cos(i * 7.3) * amb.spread * .75 + Math.cos(T * .9 + i * 2) * 20; if (!inV(fx, fy)) continue; const a = .5 + Math.sin(T * 3 + i) * .5; ctx.fillStyle = `rgba(255,250,170,${a * .35})`; circ(fx, fy, 7); ctx.fill(); ctx.fillStyle = `rgba(255,250,200,${a})`; circ(fx, fy, 2.2); ctx.fill(); }
  }
  for (const p of parts) {
    const a = clamp(p.life / p.max, 0, 1);
    if (p.type === 'spark') { ctx.fillStyle = p.c; ctx.globalAlpha = a; star(p.x, p.y, p.r + 1.5); }
    else { ctx.globalAlpha = a * (p.type === 'smoke' ? .55 : .8); ctx.fillStyle = p.c; circ(p.x, p.y, p.r); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  if (G.state === 'play' && !dlg) {
    for (const o of interactables()) {
      const d = dist(pl.x, pl.y, o.x, o.y), show = o.kind === 'ship' ? d < 220 : o.kind === 'npc' || o.kind === 'rival' ? d < 160 : near === o;
      if (!show) continue;
      const name = o.kind === 'ship' ? (game.missing().length ? 'Your ship' : 'Your ship: ready!') : o.name, label = near === o ? `${verbOf(o)} · ${name}` : name;
      tag(label, o.x, o.y - (o.tagY || (o.kind === 'ship' ? 95 : o.look && o.look.kid ? 62 : o.kind === 'npc' ? 80 : o.kind === 'rival' ? 125 : 55)), near === o);
    }
    const g = goal();
    if (g.o && (profile.assist || hintT > 0)) { // objective arrow: only with assist on or after a hint ping
      const dx = g.o.x - pl.x, dy = g.o.y - pl.y, d = Math.hypot(dx, dy);
      if (d > 150) { const a = Math.atan2(dy, dx), pr = 58 + Math.sin(T * 5) * 5; ctx.save(); ctx.translate(pl.x + Math.cos(a) * pr, pl.y - 30 + Math.sin(a) * pr); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); fs('#ffd84d'); ctx.restore(); }
    }
  }
  drawBubbles();
  for (const f of floats) { ctx.globalAlpha = clamp(f.life, 0, 1); outlined(f.t, f.x, f.y, 17, f.c, 'center'); }
  ctx.globalAlpha = 1;
  uiT();
  if (G.state === 'launch' && LT > 4.5) { const a = clamp((LT - 4.5) / 3.5, 0, 1); ctx.fillStyle = `rgba(20,15,43,${a})`; ctx.fillRect(0, 0, VW, VH); drawStars(a); }
  if (G.state === 'intro' && ST < .6) { ctx.fillStyle = `rgba(20,15,43,${1 - ST / .6})`; ctx.fillRect(0, 0, VW, VH); }
}

// ---------------------------------------------------------------- title & ending
const stars = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + .4, p: Math.random() * TAU }));
function drawStars(a = 1) { for (const s of stars) { ctx.fillStyle = `rgba(255,255,255,${a * (.4 + .6 * Math.abs(Math.sin(T * 1.5 + s.p)))})`; circ(s.x * VW, s.y * VH, s.s); ctx.fill(); } }
function spaceBg() { uiT(); const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#140f2b'); g.addColorStop(1, '#3b2a6b'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); drawStars(); }
function drawPlanetBall(P, x, y, r) {
  const c = P.globe || ['#7fcf6a', '#5cbf8a', '#5cc8e8', '#e7cdf0'];
  ctx.lineWidth = 5; circ(x, y, r); fs(c[0]);
  ctx.save(); circ(x, y, r); ctx.clip();
  ctx.fillStyle = c[1]; ell(x - r * .3, y - r * .3, r * .5, r * .25); ctx.fill(); ell(x + r * .4, y + r * .3, r * .45, r * .2); ctx.fill();
  ctx.fillStyle = c[2]; ell(x - r * .45, y + r * .35, r * .25, r * .14); ctx.fill();
  ctx.fillStyle = c[3]; ell(x + r * .35, y - r * .45, r * .25, r * .12); ctx.fill();
  ctx.fillStyle = 'rgba(20,15,43,.25)'; circ(x + r * .35, y + r * .35, r); ctx.fill();
  ctx.restore(); ctx.lineWidth = 5; circ(x, y, r); ctx.stroke(); ctx.lineWidth = 3;
}
function drawTitle() {
  spaceBg(); const m = Math.min(VW, VH), P = nextPlanet(), n = SW.planets.indexOf(P) + 1;
  drawPlanetBall(P, VW * .78, VH * .82, m * .38);
  ctx.save(); ctx.translate(VW * .22, VH * .62 + Math.sin(T) * 12); ctx.rotate(Math.sin(T * .6) * .3); SW.looks.astro({ face: 1 }, 0, 40, m / 360); ctx.restore();
  const ts = Math.min(VW / 9, 86);
  ctx.save(); ctx.translate(VW / 2, VH * .27); ctx.rotate(-.04);
  font(ts); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = ts / 6; ctx.strokeStyle = OL;
  ctx.strokeText('SPACE', 0, -ts * .55); ctx.fillStyle = '#ffd84d'; ctx.fillText('SPACE', 0, -ts * .55);
  ctx.strokeText('WANDERER', 0, ts * .5); ctx.fillStyle = '#ff7ad9'; ctx.fillText('WANDERER', 0, ts * .5);
  ctx.restore();
  outlined(`Episode ${n}: ${P.title}`, VW / 2, VH * .27 + ts * 1.35, Math.max(15, ts * .26), '#bfe3ff', 'center');
  const saved = !!store.get(planetKey(P.id));
  ctx.globalAlpha = .6 + Math.sin(T * 4) * .4;
  outlined(saved ? 'Click or press any key to continue  ·  N: new game' : 'Click or press any key to start', VW / 2, VH * .27 + ts * 2.1, Math.max(15, ts * .24), '#ffffff', 'center');
  ctx.globalAlpha = 1;
  const rep = totalRep(); if (rep || profile.gadgets.length) outlined(`${ASK_NAME && profile.name ? profile.name + ', ' : ''}★ ${rankName(rep)}  ·  reputation ${rep}${profile.gadgets.length ? '  ·  gadgets: ' + ownedGadgets().map(g => g.name).join(', ') : ''}`, VW / 2, VH - 24, 13, '#ff9ae6', 'center');
}
// ---------------------------------------------------------------- naming the hero (once, kept in the profile)
const NAMES = ['Nova', 'Comet', 'Juno', 'Pix', 'Rio', 'Sol', 'Kit', 'Ziggy', 'Vega', 'Moss'];
let nameBuf = '', nameFresh = false;
const nameIn = document.createElement('input'); // hidden: brings up the phone keyboard
Object.assign(nameIn, { maxLength: 12, autocomplete: 'off' }); Object.assign(nameIn.style, { position: 'fixed', left: '-200px', top: '0', opacity: '0' });
document.body.appendChild(nameIn);
nameIn.addEventListener('input', () => { nameBuf = nameIn.value.slice(0, 12); });
function beginGame(fresh) {
  if (profile.name || !ASK_NAME) return startPlanet(nextPlanet(), fresh);
  G.state = 'name'; nameFresh = fresh; nameBuf = nameIn.value = '';
}
function nameKey(k, raw) {
  initAudio();
  if (k === 'enter') return confirmName();
  if (document.activeElement === nameIn) return; // the input handles typing
  if (k === 'backspace') nameBuf = nameBuf.slice(0, -1);
  else if (raw.length === 1 && /[\p{L}\p{N} '-]/u.test(raw) && nameBuf.length < 12) nameBuf += nameBuf.length ? raw : raw.toUpperCase();
  nameIn.value = nameBuf;
}
function confirmName() {
  const n = nameBuf.trim() || pick(NAMES); profile.name = n[0].toUpperCase() + n.slice(1); SELF.name = profile.name; saveProfile();
  nameIn.blur(); snd('quest'); startPlanet(nextPlanet(), nameFresh);
}
function drawName() {
  spaceBg(); const m = Math.min(VW, VH);
  ctx.save(); ctx.translate(VW / 2, VH * .3 + Math.sin(T * 2) * 6); SW.looks.astro({ face: 1 }, 0, 40, m / 420); ctx.restore();
  outlined("What's your name, Wanderer?", VW / 2, VH * .48, Math.min(30, VW / 18), '#ffd84d', 'center');
  const bw = Math.min(360, VW - 40), bx = VW / 2 - bw / 2, by = VH * .54;
  panel(bx, by, bw, 54, '#fffaf0'); uiRects.push({ x: bx, y: by, w: bw, h: 54, f: () => nameIn.focus() });
  font(26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = nameBuf ? OL : 'rgba(43,35,64,.35)';
  ctx.fillText((nameBuf || 'type a name') + (nameBuf && T % 1 < .5 ? '|' : ''), VW / 2, by + 29);
  btn(VW / 2 - 110, by + 70, '🎲 Random', () => { nameBuf = nameIn.value = pick(NAMES); }, 104);
  btn(VW / 2 + 6, by + 70, "✓ Let's go", confirmName, 104);
  outlined(isTouch ? 'Tap the box to type' : 'Type, then press Enter', VW / 2, by + 136, 14, '#bfe3ff', 'center');
}
function heroStyle() {
  const k = game.tone('kind'), c = game.tone('cheeky'); if (!k && !c) return '';
  return `Known as: ${k > c ? 'kind-hearted' : c > k ? 'cheeky' : 'kind AND cheeky'}  (${TONES.kind.icon} ${k}  ·  ${TONES.cheeky.icon} ${c})`;
}
function drawEnd() {
  spaceBg(); const m = Math.min(VW, VH), P = W.P, E = P.ending;
  drawPlanetBall(P, VW * .15, VH * .9, m * .3);
  const k = (ET * .08 + .35) % 1.4;
  ctx.save(); const s = m / 900; ctx.translate(VW * (-.1 + k * .9), VH * (.75 - k * .5)); ctx.scale(s, s); SW.looks.ship({ x: 0, y: 0, ang: .9, alt: 0, fl: 1, wreck: false }); ctx.restore();
  outlined(E.title, VW / 2, VH * .24, Math.min(40, VW / 16), '#ffd84d', 'center');
  const rep = totalRep(), next = SW.planets[planetIndex() + 1];
  const lines = [...E.lines(S, game), '', `Hero rank: ★ ${rankName(rep)}  (reputation ${rep})`, heroStyle(), `Time on ${P.name}: ${Math.floor(S.t / 60)}m ${Math.floor(S.t % 60)}s  ·  Glims left: ${S.inv.glims || 0}`, '', next ? `Next stop: ${next.name}!` : 'Next stop: the rest of the galaxy... (to be continued)'];
  lines.forEach((l, i) => outlined(l, VW / 2, VH * .34 + i * 30, Math.min(19, VW / 30), l.startsWith('Hero rank') || l.startsWith('Known as') ? '#ff9ae6' : '#ffffff', 'center'));
  if (ET > 1.5) { ctx.globalAlpha = .6 + Math.sin(T * 4) * .4; outlined(next ? 'Click or press any key to fly on' : 'Click or press any key to return to the title', VW / 2, VH * .34 + (lines.length + 1) * 30, 16, '#bfe3ff', 'center'); ctx.globalAlpha = 1; }
}

// ---------------------------------------------------------------- main loop
function draw() {
  uiRects = []; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 3;
  if (G.state === 'title') return drawTitle();
  if (G.state === 'end') return drawEnd();
  if (G.state === 'name') return drawName();
  drawWorld();
  if (book && G.state === 'play') { drawBook(); drawToasts(VH - 44); }
  else if (G.state === 'play' || (G.state === 'intro' && dlg)) drawHUD();
  if (dlg) drawDialog();
}
loadProfile();
let last = performance.now();
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); draw(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
