'use strict';
// =====================================================================
//  World builder: turns a planet description into a runtime world W.
//  The planet file only lists points, regions, paths, water, chasms,
//  decor and entities; everything here is generic.
// =====================================================================
let W = null; // the current world
const SEEN = 120; // map fog cell size

// Resolve a position spec: 'pointName' | {at, dx, dy} | {at, r, a (radians)} | {at, r, toward: 'point'} | {x, y}
function at(spec) {
  if (!spec) return null;
  if (typeof spec === 'string') { const p = W.pt[spec]; if (!p) throw new Error('Unknown point: ' + spec); return { x: p.x, y: p.y }; }
  if (spec.at !== undefined) {
    const c = at(spec.at);
    if (spec.toward !== undefined) { const t = at(spec.toward), dx = t.x - c.x, dy = t.y - c.y, l = Math.hypot(dx, dy) || 1; return { x: c.x + dx / l * spec.r, y: c.y + dy / l * spec.r }; }
    if (spec.r !== undefined) return { x: c.x + Math.cos(spec.a) * spec.r, y: c.y + Math.sin(spec.a) * spec.r };
    return { x: c.x + (spec.dx || 0), y: c.y + (spec.dy || 0) };
  }
  return { x: spec.x, y: spec.y };
}

function buildWorld(P) {
  seedRng(P.seed || 1);
  W = { P, w: P.size.w, h: P.size.h, pt: {}, paths: [], water: [], pads: [], chasms: [], ice: [], floes: [], holes: [], fences: [], decor: [], col: [], tufts: [], blobs: [], items: [], digs: [], npcs: [], props: [], patrols: [], fx: [] };
  for (const k in P.points) W.pt[k] = { ...P.points[k] };

  // ---- paths (quadratic curves sampled into points)
  for (const [a, b, bend = 0] of P.paths || []) {
    const A = at(a), B = at(b), mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy);
    const cx = mx - dy / l * bend, cy = my + dx / l * bend, pts = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t; pts.push({ x: u * u * A.x + 2 * u * t * cx + t * t * B.x, y: u * u * A.y + 2 * u * t * cy + t * t * B.y }); }
    W.paths.push(pts);
  }
  // ---- water (blobs of circles) and chasms (rings you can only hop over)
  for (const w of P.water || []) {
    const c = at(w.at);
    for (const [dx, dy, r] of w.blobs) W.water.push({ x: c.x + dx, y: c.y + dy, r });
    for (const [dx, dy] of w.pads || []) W.pads.push({ x: c.x + dx, y: c.y + dy });
  }
  for (const ch of P.chasms || []) { const c = at(ch.at); W.chasms.push({ ...ch, x: c.x, y: c.y }); }
  // ---- ice sheets (blobs of circles). Slippery: you and pushed crates keep sliding.
  //      thin: true = it cracks if you stay on it too long; floes are safe snow islands inside it.
  for (const s of P.ice || []) {
    const c = at(s.at);
    for (const [dx, dy, r] of s.blobs) W.ice.push({ x: c.x + dx, y: c.y + dy, r, thin: !!s.thin, sheet: s });
    for (const [dx, dy, r] of s.floes || []) W.floes.push({ x: c.x + dx, y: c.y + dy, r });
  }
  // ---- fences: rings of posts with one gap (closed by a 'gate' prop). gate: point name the gap faces
  for (const fd of P.fences || []) {
    const c = at(fd.at), g = at(fd.gate), f = { ...fd, x: c.x, y: c.y, ga: Math.atan2(g.y - c.y, g.x - c.x), gw: (fd.gap || 70) / 2 / fd.r };
    W.fences.push(f);
    const n = Math.ceil(TAU * f.r / 34);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, da = Math.atan2(Math.sin(a - f.ga), Math.cos(a - f.ga)); if (Math.abs(da) < f.gw + .12) continue; addDecor(fd.post || 'post', c.x + Math.cos(a) * f.r, c.y + Math.sin(a) * f.r, 12); }
  }

  // ---- colliders from water and chasms
  for (const c of W.water) W.col.push({ x: c.x, y: c.y, r: c.r - 14 });
  for (const ch of W.chasms) { const n = Math.ceil(TAU * ch.r / 28); for (let i = 0; i < n; i++) { const a = i / n * TAU; W.col.push({ x: ch.x + Math.cos(a) * ch.r, y: ch.y + Math.sin(a) * ch.r, r: 22, chasm: true }); } }

  // ---- fixed decor (huts, stalls, tents...), then scattered nature
  for (const d of P.decor || []) {
    if (d.ring) { const c = at(d.at); for (const a of d.ring.angles) { const t = a * Math.PI / 180; addDecor(d.type, c.x + Math.cos(t) * d.ring.r, c.y + Math.sin(t) * d.ring.r, d.r, d); } }
    else { const p = at(d.pos || d); addDecor(d.type, p.x, p.y, typeof d.r === 'number' ? d.r : R(d.r[0], d.r[1]), d); }
  }
  const S = P.scatter || {};
  for (let i = 0; i < (S.tries || 1500); i++) {
    const x = R(40, W.w - 40), y = R(40, W.h - 40), reg = regionAt(x, y), table = reg.scatter || [], q = rnd();
    let acc = 0, row = null; for (const r of table) { acc += r[1]; if (q < acc) { row = r; break; } }
    if (!row) continue;
    const r = R(row[2], row[3]); if (!isFree(x, y, r)) continue;
    addDecor(row[0], x, y, r);
  }
  // dense border so the world feels closed
  if (S.border !== false) {
    const border = (x, y) => { const reg = regionAt(x, y); if (!inWater(x, y, 30) && !nearChasm(x, y, 60)) addDecor(reg.border || 'tree', x, y, R(30, 42)); };
    for (let x = 20; x < W.w; x += 75) { border(x + R(-15, 15), R(5, 35)); border(x + R(-15, 15), W.h - R(5, 35)); }
    for (let y = 60; y < W.h - 40; y += 75) { border(R(5, 35), y + R(-15, 15)); border(W.w - R(5, 35), y + R(-15, 15)); }
  }
  // ---- ground: region blobs + grass tufts and flowers
  for (const reg of P.regions || []) {
    const c = at(reg.at);
    for (let i = 0; i < (reg.blobs || 14); i++) { const a = rnd() * TAU, d = R(0, reg.spread || reg.r * .7); W.blobs.push({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d * .8, r: R(140, 235), reg }); }
  }
  for (let i = 0; i < 10; i++) W.blobs.push({ x: R(0, W.w), y: R(0, W.h), r: R(120, 220), reg: { ground: P.base.ground2 || P.base.ground, edge: P.base.ground2 || P.base.ground } });
  for (let i = 0; i < (P.tufts || 1400); i++) {
    const x = R(0, W.w), y = R(0, W.h); if (inWater(x, y, 25) || nearPath(x, y, 30) || nearChasm(x, y, 45) || onIceSheet(x, y, 20)) continue;
    const reg = regionAt(x, y);
    W.tufts.push({ x, y, k: rnd() < (reg.flowers ?? .3) ? 1 : 0, g: reg.tuft || '#6fb04f', c: spick(P.flowers || ['#fff2a8', '#ffb3d1', '#ffffff', '#c9b6ff']) });
  }

  // ---- pickups: { id, look, item, n, near, rad, min, ... }
  for (const pk of P.pickups || []) {
    for (let i = 0; i < (pk.n || 1); i++) {
      let p; if (pk.pos) p = at(pk.pos);
      else if (pk.alongPaths) { const ps = spick(W.paths), q = ps[3 + (rnd() * (ps.length - 6) | 0)]; p = freeSpot(q, 110, 45); }
      else p = freeSpot(at(pk.near), pk.rad || 300, pk.min || 0);
      W.items.push({ ...pk, ...p, kind: 'pickup', idx: W.items.length, a: R(-.6, .6), stays: !!pk.stays, n: 1, taken: false });
    }
  }
  for (const d of P.digs || []) W.digs.push({ ...freeSpot(at(d), 120), st: 0, kind: 'dig' });

  // ---- characters and props
  for (const n of P.npcs || []) { const p = at(n.pos); W.npcs.push({ ...n, kind: 'npc', x: p.x, y: p.y, sx: p.x, sy: p.y, ph: Math.random() * 9, look: { ...n.look } }); }
  for (const o of P.props || []) { const p = o.pos ? at(o.pos) : { x: 0, y: 0 }; W.props.push({ ...o, x: p.x, y: p.y }); if (o.solid) W.col.push({ x: p.x, y: p.y - 6, r: o.solid }); }
  for (const d of P.patrols || []) W.patrols.push({ ...d, c: at(d.around), x: 0, y: 0, dx: 0, dy: 0, z: 34, a: d.a || 0, kind: 'patrol' });
  if (P.companion) { const p = at(P.companion.pos); W.companion = { ...P.companion, kind: 'companion', x: p.x, y: p.y, sx: p.x, sy: p.y, look: { ...P.companion.look } }; }
  if (P.rival) { const p = at(P.rival.home); W.rival = { ...P.rival, kind: 'rival', x: p.x, y: p.y, hx: p.x, hy: p.y, t: 0, stun: 0, z: 0, face: -1 }; }
  const sp = at(P.ship.pos); W.ship = { kind: 'ship', name: 'Your ship', x: sp.x, y: sp.y, ang: P.ship.ang ?? 1.25, alt: 0, fl: 0, wreck: true, landed: true };
  W.shipCol = { x: sp.x, y: sp.y, r: 70 }; W.col.push(W.shipCol);
  for (const o of W.props) { const k = SW.kinds[o.kind]; if (k && k.init) k.init(o); }
  W.seen = new Uint8Array(Math.ceil(W.w / SEEN) * Math.ceil(W.h / SEEN)); W.seenW = Math.ceil(W.w / SEEN);
  rnd = Math.random;
  return W;
}

function addDecor(type, x, y, r, extra = {}) {
  const art = SW.art[type]; if (!art) throw new Error('No art for decor type: ' + type);
  const reg = regionAt(x, y), cols = (reg.colors && reg.colors[type]) || (W.P.colors && W.P.colors[type]) || art.colors || ['#ccc'];
  const d = { type, x, y, r, c: extra.c || spick(cols), kind: 'decor' };
  W.decor.push(d);
  const k = extra.k ?? art.k ?? .6; if (k > 0) W.col.push({ x, y: y - (art.colY || 0) * r, r: r * k });
  return d;
}
// What is under (x, y)? 'thin' | 'ice' | null. Floes are safe snow, even inside thin ice.
function iceAt(x, y) {
  if (!W.ice.length || W.floes.some(f => dist(x, y, f.x, f.y) < f.r)) return null;
  let k = null; for (const c of W.ice) if (Math.abs(x - c.x) < c.r && dist(x, y, c.x, c.y) < c.r) { if (c.thin) return 'thin'; k = 'ice'; }
  return k;
}
const onIceSheet = (x, y, m = 0) => W.ice.some(c => dist(x, y, c.x, c.y) < c.r + m);
function regionAt(x, y) { for (const reg of W.P.regions || []) { const c = at(reg.at); if (dist(x, y, c.x, c.y) < reg.r) return reg; } return W.P.base; }
function inWater(x, y, m = 0) { return W.water.some(c => dist(x, y, c.x, c.y) < c.r + m); }
function nearChasm(x, y, m) { return W.chasms.some(c => Math.abs(dist(x, y, c.x, c.y) - c.r) < m); }
function insideChasm(x, y, ch = W.chasms[0], m = 0) { return ch && dist(x, y, ch.x, ch.y) < ch.r + m; }
function nearPath(x, y, d) { for (const ps of W.paths) for (const p of ps) if (Math.abs(p.x - x) < d && Math.abs(p.y - y) < d && dist(p.x, p.y, x, y) < d) return true; return false; }
function isFree(x, y, r, gap = 10) {
  if (x < 30 || y < 30 || x > W.w - 30 || y > W.h - 30) return false;
  if (nearPath(x, y, r + 40) || inWater(x, y, r + 30) || onIceSheet(x, y, r + 30)) return false;
  for (const ch of W.chasms) if (dist(x, y, ch.x, ch.y) < ch.r + 60 + r) return false;
  for (const [p, c] of W.P.clear || []) { const q = at(p); if (dist(x, y, q.x, q.y) < c + r) return false; }
  for (const f of W.fences) if (dist(x, y, f.x, f.y) < f.r + 50 + r) return false;
  for (const d of W.decor) if (Math.abs(d.x - x) < 120 && dist(x, y, d.x, d.y) < r + d.r + gap) return false;
  return true;
}
function freeSpot(c, rad, minD = 0) {
  for (let k = 0; k < 400; k++) {
    const a = rnd() * TAU, d = R(minD, rad), x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d;
    if (x > 80 && y > 80 && x < W.w - 80 && y < W.h - 80 && !inWater(x, y, 30) && !W.chasms.some(ch => dist(x, y, ch.x, ch.y) < ch.r + 60)
      && !W.col.some(o => dist(x, y, o.x, o.y) < o.r + 40) && !W.items.some(i => dist(x, y, i.x, i.y) < 90)) return { x, y };
  }
  return { x: c.x, y: c.y };
}
function collide(o, r) {
  for (let it = 0; it < 2; it++) for (const c of W.col) {
    if (c.r <= 0) continue; // open gates set their colliders to 0
    const dx = o.x - c.x, dy = o.y - c.y; if (Math.abs(dx) > c.r + r || Math.abs(dy) > c.r + r) continue;
    const d = Math.hypot(dx, dy) || 1, m = c.r + r; if (d < m) { o.x = c.x + dx / d * m; o.y = c.y + dy / d * m; }
  }
  o.x = clamp(o.x, 45, W.w - 45); o.y = clamp(o.y, 45, W.h - 30);
}

// ---------------------------------------------------------------- ground painter
function drawGround(x0, y0, x1, y1) {
  const P = W.P;
  ctx.fillStyle = P.base.outside || '#3f8f5c'; ctx.fillRect(x0 - 500, y0 - 500, x1 - x0 + 1000, y1 - y0 + 1000);
  ctx.fillStyle = P.base.ground; ctx.fillRect(0, 0, W.w, W.h);
  const vis = b => b.x + b.r > x0 && b.x - b.r < x1 && b.y + b.r > y0 && b.y - b.r < y1;
  const groups = new Map(); for (const b of W.blobs) { if (!groups.has(b.reg)) groups.set(b.reg, []); groups.get(b.reg).push(b); }
  for (const [reg, bs] of groups) {
    ctx.fillStyle = reg.edge || reg.ground; for (const b of bs) if (vis(b)) { circ(b.x, b.y, b.r + 10); ctx.fill(); }
    ctx.fillStyle = reg.ground; for (const b of bs) if (vis(b)) { circ(b.x, b.y, b.r); ctx.fill(); }
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pc = P.pathColors || ['#d4b37a', '#ead29c'];
  for (const [w, c] of [[58, pc[0]], [46, pc[1]]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w;
    for (const ps of W.paths) { ctx.beginPath(); ps.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }
    ctx.fillStyle = c; for (const pl of P.plazas || []) { const c2 = at(pl.at); circ(c2.x, c2.y, pl.r + (w - 46) / 2); ctx.fill(); }
  }
  ctx.strokeStyle = OL; ctx.lineWidth = 3;
  if (P.paintGround) P.paintGround(vis); // planet-specific ground details (craters, camp floors...)
  for (const ch of W.chasms) {
    if (!vis({ x: ch.x, y: ch.y, r: ch.r + 60 })) continue;
    ctx.fillStyle = ch.floor || '#cdbb9a'; circ(ch.x, ch.y, ch.r); ctx.fill();
    ctx.lineWidth = 66; ctx.strokeStyle = OL; circ(ch.x, ch.y, ch.r); ctx.stroke();
    ctx.lineWidth = 50; ctx.strokeStyle = '#3d2f63'; ctx.beginPath(); ctx.arc(ch.x, ch.y + 8, ch.r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 26; ctx.strokeStyle = '#1d1633'; ctx.beginPath(); ctx.arc(ch.x, ch.y + 14, ch.r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = OL; circ(ch.x, ch.y, ch.r - 33); ctx.stroke(); circ(ch.x, ch.y, ch.r + 33); ctx.stroke();
    if (ch.entry) for (const r of [ch.r + 52, ch.r - 52]) { const q = at({ at: { x: ch.x, y: ch.y }, r, toward: ch.entry }); ctx.fillStyle = 'rgba(255,216,77,.55)'; ell(q.x, q.y, 22, 10); ctx.fill(); ctx.stroke(); }
  }
  if (W.ice.some(vis)) { // ice: a pale rim, the sheet, streaks; thin ice is darker with dark patches; floes are snow
    for (const [thin, rim, top] of [[false, '#cfe6f7', '#bfe6fb'], [true, '#b7d6ee', '#8fc4e6']]) {
      const L = W.ice.filter(c => c.thin === thin); if (!L.length) continue;
      ctx.fillStyle = rim; for (const c of L) { circ(c.x, c.y, c.r + 10); ctx.fill(); }
      ctx.fillStyle = OL; ctx.globalAlpha = .55; for (const c of L) { circ(c.x, c.y + 3, c.r + 3); ctx.fill(); } ctx.globalAlpha = 1;
      ctx.fillStyle = top; for (const c of L) { circ(c.x, c.y, c.r); ctx.fill(); }
      ctx.save(); ctx.beginPath(); for (const c of L) { ctx.moveTo(c.x + c.r, c.y); ctx.arc(c.x, c.y, c.r, 0, TAU); } ctx.clip();
      if (thin) { ctx.fillStyle = 'rgba(40,90,140,.22)'; for (const c of L) for (let i = 0; i < 4; i++) { const a = i * 2.3 + c.x, d = c.r * (.25 + (i * .17) % .5); ell(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d * .7, 26 + i * 7, 11 + i * 3); ctx.fill(); } }
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4;
      for (const c of L) for (let i = 0; i < 3; i++) { const ox = c.x - c.r * .5 + i * c.r * .35, oy = c.y - c.r * .3 + ((i * 37) % 50); ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + 40, oy - 14); ctx.stroke(); }
      if (thin) { ctx.strokeStyle = 'rgba(43,35,64,.25)'; ctx.lineWidth = 1.5; for (const c of L) { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.9 + c.y, x = c.x + Math.cos(a) * c.r * .5, y = c.y + Math.sin(a) * c.r * .4; ctx.moveTo(x, y); ctx.lineTo(x + 18, y + 9); ctx.lineTo(x + 30, y + 3); } ctx.stroke(); } }
      ctx.restore(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
    }
    for (const f of W.floes) { if (!vis(f)) continue; ctx.fillStyle = 'rgba(35,25,60,.2)'; ell(f.x, f.y + 6, f.r + 2, f.r * .8 + 2); ctx.fill(); ell(f.x, f.y, f.r, f.r * .8); fs('#f4f9ff'); ctx.fillStyle = '#ffffff'; ell(f.x - f.r * .2, f.y - f.r * .2, f.r * .5, f.r * .3); ctx.fill(); }
    // holes you fell through (they freeze over again), and cracks under your boots
    for (const h of W.holes) { const k = clamp(h.t / 3, 0, 1); ctx.globalAlpha = k; ell(h.x, h.y, 34, 16); fs('#2a5d8a'); ctx.globalAlpha = 1; }
    if (pl.thinT > .05 && !pl.hidden) {
      const k = clamp(pl.thinT / THIN_TIME, 0, 1); ctx.strokeStyle = 'rgba(30,50,90,.8)'; ctx.lineWidth = 2 + k * 2; ctx.beginPath();
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .4, l = 10 + k * 46; ctx.moveTo(pl.x, pl.y); ctx.lineTo(pl.x + Math.cos(a) * l * .6, pl.y + Math.sin(a) * l * .35 + 4); ctx.lineTo(pl.x + Math.cos(a + .2) * l, pl.y + Math.sin(a + .2) * l * .5); }
      ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
    }
  }
  if (W.water.some(vis)) {
    ctx.fillStyle = P.shore || '#e9d6a6'; for (const c of W.water) { circ(c.x, c.y, c.r + 18); ctx.fill(); }
    ctx.lineWidth = 6; for (const c of W.water) { circ(c.x, c.y, c.r); ctx.stroke(); } ctx.lineWidth = 3;
    ctx.fillStyle = '#5cc8e8'; for (const c of W.water) { circ(c.x, c.y, c.r); ctx.fill(); }
    ctx.fillStyle = '#7fd8f0'; for (const c of W.water) { circ(c.x - 10, c.y - 10, c.r * .7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 9; i++) { const c = W.water[i % W.water.length], a = i * 1.7, px = c.x + Math.cos(a) * c.r * .45, py = c.y + Math.sin(a) * c.r * .4, k = (T * .5 + i * .37) % 1;
      ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(px, py, 10 + k * 26, 4 + k * 9, 0, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.strokeStyle = OL;
    for (const p of W.pads) { const y = p.y + Math.sin(T + p.x) * 2; ctx.beginPath(); ctx.arc(p.x, y, 14, .4, TAU - .1); ctx.lineTo(p.x, y); ctx.closePath(); fs('#5cbf6a'); }
  }
  ctx.lineWidth = 2.2;
  for (const t of W.tufts) {
    if (t.x < x0 || t.x > x1 || t.y < y0 || t.y > y1) continue;
    if (t.k) { ctx.fillStyle = t.c; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; circ(t.x + Math.cos(a) * 4, t.y + Math.sin(a) * 4, 3); ctx.fill(); } ctx.fillStyle = '#ffd84d'; circ(t.x, t.y, 2.5); ctx.fill(); }
    else { ctx.strokeStyle = t.g; ctx.beginPath(); ctx.moveTo(t.x - 6, t.y - 6); ctx.lineTo(t.x - 2, t.y); ctx.lineTo(t.x, t.y - 9); ctx.lineTo(t.x + 2, t.y); ctx.lineTo(t.x + 6, t.y - 6); ctx.stroke(); }
  }
  ctx.strokeStyle = OL; ctx.lineWidth = 3;
}
