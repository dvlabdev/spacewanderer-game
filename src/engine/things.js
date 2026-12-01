'use strict';
// =====================================================================
//  Interactive object kinds. A planet lists objects in `props`, each
//  { id, kind, name, pos, ...properties }. A kind is reusable behaviour:
//    init(o)          once, after the world is built
//    update(o, dt)    every frame while playing
//    interact(o)      when the player presses E / taps it
//    draw(o)          how it looks (or use o.art = an SW.art name)
//    passive          true = never shows a prompt (e.g. tall grass)
//    verb             the prompt word ("Push", "Search"...)
//  Rule: a new kind must be used in at least three places.
// =====================================================================
SW.kinds = {};
const kindOf = o => SW.kinds[o.kind];

// ---- crate: push it by walking into it. Blocks drone searchlights. Can be reset (no dead ends).
SW.kinds.crate = {
  verb: 'Push', reach: 55,
  init(o) { o.r = o.r || 22; o.hx = o.x; o.hy = o.y; o.vx = o.vy = 0; o.col = { x: o.x, y: o.y, r: o.r, crate: o }; W.col.push(o.col); },
  // On ice a shoved crate slides in a straight line until it hits something (or runs onto snow).
  update(o, dt) {
    if (!o.vx && !o.vy) return;
    const steps = Math.ceil(Math.hypot(o.vx, o.vy) * dt / 4);
    for (let i = 0; i < steps; i++) {
      const nx = o.x + o.vx * dt / steps, ny = o.y + o.vy * dt / steps;
      if (!crateFree(o, nx, ny) || (dist(nx, ny, pl.x, pl.y) < o.r + 16 && (pl.x - o.x) * o.vx + (pl.y - o.y) * o.vy > 0)) { o.vx = o.vy = 0; snd('land'); puff(o.x, o.y, '#ffffff', 8, 'dust', 70, 7); break; }
      o.x = nx; o.y = ny;
    }
    o.col.x = o.x; o.col.y = o.y;
    if (!iceAt(o.x, o.y)) { const v = Math.hypot(o.vx, o.vy), nv = Math.max(0, v - 900 * dt); o.vx *= nv / (v || 1); o.vy *= nv / (v || 1); if (nv < 20) o.vx = o.vy = 0; }
    if (Math.random() < dt * 25) parts.push({ x: o.x + R(-o.r, o.r), y: o.y, vx: -o.vx * .1, vy: -10, life: .5, max: .5, r: 4, c: '#ffffff', type: 'dust', g: 0 });
  },
  interact(o) {
    say(AI, [{ t: o.ex || 'A sturdy crate. You can push it by walking into it.', o: [
      { t: 'Shove it back where it started', f: () => { if (dist(o.hx, o.hy, pl.x, pl.y) < o.r + 20) return [{ w: AI, t: "You're standing in the way." }]; o.x = o.hx; o.y = o.hy; o.vx = o.vy = 0; o.col.x = o.x; o.col.y = o.y; puff(o.x, o.y, '#e9d6a6', 10, 'dust', 80, 8); snd('land'); return null; } },
      { t: 'Leave it', f: () => null }] }]);
  },
  draw(o) {
    const { x, y, r } = o; shadow(x, y + 2, r * 1.1);
    rr(x - r, y - r * 1.6, r * 2, r * 1.6, 4); fs('#c98a4b');
    ctx.beginPath(); ctx.moveTo(x - r + 4, y - r * 1.6 + 4); ctx.lineTo(x + r - 4, y - 4); ctx.moveTo(x + r - 4, y - r * 1.6 + 4); ctx.lineTo(x - r + 4, y - 4); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x - r + 3, y - r * 1.6 + 3, r * 2 - 6, 4);
  },
};
const crateFree = (o, nx, ny) => !(nx < 60 || ny < 60 || nx > W.w - 60 || ny > W.h - 40 || inWater(nx, ny, o.r) || W.col.some(c => c !== o.col && c.r > 0 && dist(nx, ny, c.x, c.y) < c.r + o.r - 2));
// Called from the player movement: walking into a crate pushes it. On ice it gets a shove along the main axis and slides.
function pushCrates(dt) {
  for (const o of W.props) {
    if (o.kind !== 'crate' || isFrozen(o) || o.vx || o.vy) continue;
    const dx = o.x - pl.x, dy = o.y - pl.y, d = Math.hypot(dx, dy);
    if (d > o.r + 20 || (dx * pl.dx + dy * pl.dy) / (d || 1) < .6) continue;
    if (iceAt(o.x, o.y)) { const ax = Math.abs(dx) > Math.abs(dy); o.vx = ax ? Math.sign(dx) * 330 : 0; o.vy = ax ? 0 : Math.sign(dy) * 330; snd('hop'); continue; }
    const sp = 150 * dt, nx = o.x + pl.dx * sp, ny = o.y + pl.dy * sp;
    if (!crateFree(o, nx, ny)) continue;
    o.x = nx; o.y = ny; o.col.x = nx; o.col.y = ny; o.moved = true;
    if (Math.random() < dt * 10) puff(o.x - pl.dx * o.r, o.y, '#e9d6a6', 1, 'dust', 30, 5);
  }
}

// ---- plate: pressed by a crate, the player, or the companion sitting on it.
SW.kinds.plate = {
  verb: 'Sit, Nibbles!',
  // heavy: true = only a crate is heavy enough (not you, not the companion)
  canInteract: o => !o.heavy && W.companion && W.companion.mode === 'pal',
  init(o) { o.r = 24; },
  update(o) {
    const c = W.companion;
    o.down = (!o.heavy && dist(pl.x, pl.y, o.x, o.y) < o.r) || W.props.some(k => k.kind === 'crate' && !k.vx && !k.vy && dist(k.x, k.y, o.x, o.y) < o.r + 6) || !!(!o.heavy && c && c.sit === o && dist(c.x, c.y, o.x, o.y) < 14);
    o.verb = c && c.sit === o ? `Come, ${c.name}!` : `Sit, ${c ? c.name : ''}!`;
  },
  interact(o) {
    const c = W.companion; if (!c) return;
    if (c.sit === o) { c.sit = null; floatText(`Come on, ${c.name}!`, '#fff'); }
    else { c.sit = o; snd('squeak'); floatText(`${c.name}, sit!`, '#fff'); }
  },
  draw(o) {
    const { x, y } = o; ctx.fillStyle = 'rgba(35,25,60,.2)'; ell(x, y + 2, 28, 12); ctx.fill();
    ell(x, y, 26, 11); fs('#8b90a8'); ell(x, y - (o.down ? 1 : 5), 18, 7); fs(o.down ? '#7dde7d' : o.heavy ? '#ff9f43' : '#ffd84d');
    if (o.heavy && !o.down) { ctx.fillStyle = OL; font(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('▼', x, y - 5); }
  },
};

// ---- gate: closes the gap of a fence; opens (and stays open) when all its plates are pressed.
SW.kinds.gate = {
  verb: 'Look', reach: 70,
  init(o) {
    const f = W.fences.find(f => f.id === o.fence), p = gatePos(f);
    o.x = p.x; o.y = p.y; o.f = f; o.cols = [];
    for (let a = f.ga - f.gw; a <= f.ga + f.gw + 1e-6; a += f.gw / 3) { const c = { x: f.x + Math.cos(a) * f.r, y: f.y + Math.sin(a) * f.r, r: 16 }; o.cols.push(c); W.col.push(c); }
  },
  update(o) {
    const key = 'open_' + o.id;
    if (!S.f[key] && o.plates.every(id => (W.props.find(p => p.id === id) || {}).down)) { S.f[key] = true; snd('quest'); toast(o.opened || 'The gate swings open!'); burst(o.x, o.y - 40, '#ffd84d', 20); }
    o.open = !!S.f[key]; for (const c of o.cols) c.r = o.open ? 0 : 16;
  },
  interact(o) { S.f['read_' + o.id] = true; say(AI, [o.open ? (o.exOpen || 'The gate is open.') : (o.ex || 'A gate. Those stone plates nearby must open it.')]); },
  draw(o) {
    const f = o.f, a0 = f.ga - f.gw, a1 = f.ga + f.gw, p0 = { x: f.x + Math.cos(a0) * f.r, y: f.y + Math.sin(a0) * f.r }, p1 = { x: f.x + Math.cos(a1) * f.r, y: f.y + Math.sin(a1) * f.r };
    const cl = o.colors || ['#a58c6a', '#ffd84d', '#7a9a55']; // post, knob, bars (o.colors lets a planet re-tint it, e.g. an ice gate)
    for (const p of [p0, p1]) { shadow(p.x, p.y + 2, 14); rr(p.x - 9, p.y - 62, 18, 62, 5); fs(cl[0]); circ(p.x, p.y - 66, 9); fs(cl[1]); }
    if (!o.open) { ctx.lineWidth = 5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(p0.x, p0.y - 14 - i * 16); ctx.lineTo(p1.x, p1.y - 14 - i * 16); ctx.stroke(); } ctx.lineWidth = 3; ctx.strokeStyle = cl[2]; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(p0.x, p0.y - 14 - i * 16); ctx.lineTo(p1.x, p1.y - 14 - i * 16); ctx.stroke(); } ctx.strokeStyle = OL; }
  },
};
function gatePos(f) { return { x: f.x + Math.cos(f.ga) * f.r, y: f.y + Math.sin(f.ga) * f.r }; }

// ---- search: rummage once for loot ({ gives: { item: n } }). Uses o.art for its look.
SW.kinds.search = {
  verb: 'Search', reach: 60,
  interact(o) {
    const key = 'got_' + o.id;
    if (S.f[key]) return say(AI, [o.empty || 'Nothing else in there.']);
    S.f[key] = true; snd('pick'); burst(o.x, o.y - 20, '#ffd84d', 12);
    for (const [k, n] of Object.entries(o.gives)) game.give(k, n);
    if (o.found) say(AI, [o.found]);
  },
  draw(o) { SW.art[o.art].draw({ ...o, r: o.r || 24, n: S.f['got_' + o.id] ? 0 : 1 }); if (!S.f['got_' + o.id] && dist(pl.x, pl.y, o.x, o.y) < 160) sparkle(o.x + 14, o.y - (o.r || 24) * 1.6); },
};

// ---- sign / landmark: examine it for a short line or a clue (text in talk[id] or o.text).
SW.kinds.sign = { verb: 'Examine', reach: 75, draw(o) { SW.art[o.art].draw({ ...o, r: o.r || 30 }); } };

// ---- cover: tall grass. Drones can't see you inside it.
SW.kinds.cover = {
  passive: true,
  init(o) { o.r = o.r || 34; },
  draw(o) {
    const { x, y, r } = o; ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) { const bx = x + i * r / 3.5, h = r * (1.4 + (i % 2) * .3), sw = Math.sin(T * 2 + i + x) * 5 + (dist(pl.x, pl.y, bx, y) < 30 ? (pl.x < bx ? 8 : -8) : 0);
      ctx.beginPath(); ctx.moveTo(bx - 6, y); ctx.quadraticCurveTo(bx - 2, y - h * .6, bx + sw, y - h); ctx.quadraticCurveTo(bx + 2, y - h * .5, bx + 6, y); ctx.closePath(); fs(i % 2 ? '#5cb85c' : '#6fcf6a'); }
  },
};
const inCover = (x, y) => W.props.some(o => o.kind === 'cover' && dist(x, y, o.x, o.y) < o.r);
// Is the straight line a->b blocked by a crate?
function sightBlocked(ax, ay, bx, by) {
  for (const o of W.props) {
    if (o.kind !== 'crate') continue;
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, t = clamp(((o.x - ax) * dx + (o.y - ay) * dy) / l2, 0, 1);
    if (dist(ax + dx * t, ay + dy * t, o.x, o.y) < o.r) return true;
  }
  return false;
}

// ---- frozen things. Any prop (and the companion or rival) can be frozen: frozen: true or frozen: s => bool.
//      Frozen things can't be used or pushed. The Heat Lamp (or E with the lamp) melts them for good (flag melt_<id>),
//      then o.onMelt(s, g, o) runs. Without the lamp, Bix says o.frozenText.
const isFrozen = o => !!(o && S && (typeof o.frozen === 'function' ? o.frozen(S) : o.frozen) && !S.f['melt_' + o.id]);
function melt(o) {
  if (!isFrozen(o)) return false;
  S.f['melt_' + o.id] = true; snd('melt'); puff(o.x, o.y - 20, '#ffffff', 16, 'smoke', 70, 12); burst(o.x, o.y - 30, '#7ff5ff', 14, 120);
  floatText(o.meltText || 'Melted!', '#ffb347', o.x, o.y - 70);
  if (o.onMelt) o.onMelt(S, game, o);
  return true;
}
function frozenTouch(o) {
  if (hasGadget('heatlamp')) return melt(o);
  say(AI, [o.frozenText || "Frozen solid. If only we had something warm. A lamp. A hug. A very small sun."]);
}
// The ice shell drawn over a frozen thing (r = o.iceR || o.r || 24).
function drawFrozen(o) {
  const r = o.iceR || (o.r || 24) + 8, h = o.iceH || r * 2.2, x = o.x, y = o.y + 6;
  ctx.globalAlpha = .62; rr(x - r, y - h, r * 2, h, 10); fs('#bfe9ff'); ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - r + 8, y - h + 12); ctx.lineTo(x - r + 8, y - h * .45); ctx.moveTo(x - r + 16, y - h + 10); ctx.lineTo(x - r + 26, y - h + 10); ctx.stroke();
  ctx.strokeStyle = OL; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const ix = x - r * .5 + i * r * .5; ctx.beginPath(); ctx.moveTo(ix - 4, y - h); ctx.lineTo(ix, y - h + 10 + (i % 2) * 6); ctx.lineTo(ix + 4, y - h); ctx.fillStyle = '#e6f8ff'; ctx.fill(); ctx.stroke(); }
  ctx.lineWidth = 3; if (dist(pl.x, pl.y, x, y) < 200) sparkle(x + r - 6, y - h + 6, x);
}

// ---- iceblock: a block of ice. Solid until melted. Can hold loot (gives: { item: n }) shown inside (o.inside = icon).
//      Used for ice walls, frozen treasure and frozen ship parts.
SW.kinds.iceblock = {
  verb: 'Melt', reach: 70,
  canInteract: o => isFrozen(o),
  init(o) { o.frozen = true; o.r = o.r || 26; o.col = { x: o.x, y: o.y, r: o.r * .9 }; W.col.push(o.col); o.onMelt = o.onMelt || ((s, g) => { for (const [k, n] of Object.entries(o.gives || {})) g.give(k, n); if (o.found) g.say(g.ai, [o.found]); }); },
  update(o) { o.col.r = isFrozen(o) ? o.r * .9 : 0; },
  draw(o) {
    const { x, y, r } = o;
    if (!isFrozen(o)) { ctx.fillStyle = 'rgba(90,160,220,.35)'; ell(x, y, r * .9, r * .35); ctx.fill(); return; }
    shadow(x, y + 3, r * 1.1);
    const h = r * 1.5; rr(x - r, y - h, r * 2, h, 9); fs('#a9dcf5');
    ctx.fillStyle = '#d6f1ff'; rr(x - r + 4, y - h + 4, r * 2 - 8, h * .45, 6); ctx.fill();
    if (o.inside) { ctx.globalAlpha = .75; icon(o.inside, x, y - h * .48, o.insideCol); ctx.globalAlpha = 1; }
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - r + 7, y - h + 8); ctx.lineTo(x - r + 7, y - 8); ctx.stroke(); ctx.strokeStyle = OL;
    if (dist(pl.x, pl.y, x, y) < 220) sparkle(x + r - 5, y - h + 4, x);
  },
};

// ---- pad: a launch pad. Found by walking near it; then hop between found pads (fast travel).
SW.kinds.pad = {
  verb: 'Travel', reach: 60,
  update(o) { if (!S.f['pad_' + o.id] && dist(pl.x, pl.y, o.x, o.y) < 130) { S.f['pad_' + o.id] = true; snd('quest'); toast(`Launch pad found: ${o.name.replace('Launch pad: ', '')}`); } },
  interact(o) {
    const found = W.props.filter(p => p.kind === 'pad' && p !== o && S.f['pad_' + p.id]);
    if (!found.length) return say(AI, ['A little launch pad! Find more of these and you can bounce between them.']);
    say(AI, [{ t: 'Where to?', o: [...found.map(p => ({ t: p.name.replace('Launch pad: ', ''), f: () => { travel(p); return null; } })), { t: 'Stay here', f: () => null }] }]);
  },
  draw(o) {
    const { x, y } = o, on = S.f['pad_' + o.id];
    ctx.fillStyle = 'rgba(35,25,60,.2)'; ell(x, y + 3, 38, 15); ctx.fill();
    ell(x, y, 36, 14); fs('#8b90a8'); ell(x, y - 3, 26, 9); fs(on ? '#7ff5ff' : '#c7cbd6');
    if (on) { const k = (T * 1.2) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#7ff5ff'; ell(x, y - 3 - k * 40, 26 - k * 8, 9 - k * 3); ctx.stroke(); ctx.globalAlpha = 1; ctx.strokeStyle = OL; }
  },
};
function travel(p) {
  snd('hop'); puff(pl.x, pl.y, '#7ff5ff', 14, 'dust', 90, 9);
  pl.x = p.x; pl.y = p.y + 45; cam.x = pl.x; cam.y = pl.y;
  if (W.companion && (W.companion.mode === 'pal' || W.companion.mode === 'follow')) { W.companion.x = pl.x - 40; W.companion.y = pl.y + 10; W.companion.sit = null; }
  puff(pl.x, pl.y, '#7ff5ff', 14, 'dust', 90, 9); snd('land');
}
