'use strict';
// =====================================================================
//  EPISODE 2 - FROSTBITE COMET: "The Frozen Bells of Frostbite"
//  *** WORK IN PROGRESS (2026-12-01) ***  Left out of index.html until it passes its playtest.
//  Build with it: node build.js --wip   ·   Test: node build.js --wip && node tools/playtest.js
//  Status: all 5 chapters are in and play from start to end in dev mode; 5 playtest steps still fail
//  (crate A on the Rink, the hop into the drill camp, Gleam's melt dialog -> launch), see DIARY.md.
//  The second step after Verdalis: one new idea per chapter.
//    1 slippery ice  2 the Heat Lamp melts frozen things  3 crates slide on ice
//    4 thin ice cracks if you dawdle  5 all of it, plus sneaking and a chase.
//  Shields are repaired here (the storm planet after this one needs them).
//  All names are placeholders. See docs/PLANET_2_PLAN.md and docs/ADDING_A_PLANET.md.
// =====================================================================

// ---------------------------------------------------------------- planet-only art
SW.art.drift = { k: .7, colY: .1, colors: ['#ffffff', '#f4f9ff'], draw(d) { // a snow drift: stops sliding crates
  const { x, y, r } = d; shadow(x, y + 2, r * 1.1);
  puffy([[x - r * .45, y - r * .3, r * .5], [x + r * .35, y - r * .35, r * .55], [x, y - r * .55, r * .5]], d.c, 4);
  ctx.fillStyle = '#dbe9f7'; ell(x, y - r * .1, r * .8, r * .18); ctx.fill();
} };
SW.art.iceberg = { k: .85, colors: ['#bfe6fb', '#a9dcf5', '#d6f1ff'], draw(d) {
  const { x, y, r } = d; shadow(x, y + 3, r * 1.1);
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x - r * .7, y - r * 1.1); ctx.lineTo(x - r * .1, y - r * 1.5); ctx.lineTo(x + r * .6, y - r * 1.05); ctx.lineTo(x + r, y); ctx.closePath(); fs(d.c);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.moveTo(x - r * .6, y - r * 1.05); ctx.lineTo(x - r * .1, y - r * 1.45); ctx.lineTo(x - r * .2, y - r * .6); ctx.closePath(); ctx.fill();
} };
SW.art.igloo = { k: .9, colY: .3, colors: ['#f4f9ff'], draw(d) {
  const { x, y, r } = d; shadow(x, y + 4, r * 1.15);
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.bezierCurveTo(x - r, y - r * 1.4, x + r, y - r * 1.4, x + r, y); ctx.closePath(); fs(d.c);
  ctx.strokeStyle = 'rgba(43,35,64,.3)'; ctx.lineWidth = 2; for (const k of [.35, .7]) { ctx.beginPath(); ctx.ellipse(x, y, r * (1 - k * .25), r * 1.05 * k, 0, Math.PI, 0); ctx.stroke(); }
  ctx.strokeStyle = OL; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - r * .3, y); ctx.lineTo(x - r * .3, y - r * .35); ctx.arc(x, y - r * .35, r * .3, Math.PI, 0); ctx.lineTo(x + r * .3, y); fs('#3d5a80');
  ctx.fillStyle = 'rgba(255,216,77,.5)'; ell(x, y - r * .2, r * .2, r * .15); ctx.fill();
} };
SW.art.arch = { k: .7, colors: ['#bfe9ff'], draw(d) { // an ice pillar of the Cathedral
  const { x, y, r } = d; shadow(x, y + 3, r * .9);
  ctx.globalAlpha = .9; rr(x - r * .45, y - r * 3.2, r * .9, r * 3.2, r * .3); fs(d.c); ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.moveTo(x - r * .7, y - r * 3.1); ctx.lineTo(x, y - r * 3.9); ctx.lineTo(x + r * .7, y - r * 3.1); ctx.closePath(); fs('#e6f8ff');
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - r * .2, y - r * 2.9); ctx.lineTo(x - r * .2, y - r * .5); ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(198,155,255,.35)'; circ(x, y - r * 3.4, r * .25 + Math.sin(T * 2 + x) * 2); ctx.fill();
} };
SW.art.icepost = { k: .9, draw(d) { const { x, y } = d; shadow(x, y + 2, 10); rr(x - 6, y - 36, 12, 36, 4); fs('#bfe6fb'); ctx.fillStyle = '#ffffff'; ell(x, y - 37, 8, 4); ctx.fill(); } };
SW.art.fishhole = { k: 0, draw(d) { const { x, y } = d; ell(x, y, 26, 11); fs('#2a5d8a'); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(x, y, 10 + (T * 8 % 14), 4 + (T * 3 % 5), 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = OL; } };
SW.art.vent = { k: .6, draw(d) { // a steaming vent
  const { x, y, r } = d; shadow(x, y + 2, r); ell(x, y - 4, r * .8, r * .35); fs('#8a9bb5'); ell(x, y - 6, r * .45, r * .18); fs('#3d4a63');
  if (Math.random() < .25) parts.push({ x: x + R(-6, 6), y: y - 10, vx: R(-8, 8), vy: -50, life: 1.6, max: 1.6, r: 7, c: '#ffffff', type: 'smoke', g: -5 });
} };
SW.art.belltower = { draw(o) { // landmark behind the three bells
  const { x, y } = o; shadow(x, y + 4, 70);
  for (const dx of [-70, 70]) { rr(x + dx - 12, y - 170, 24, 170, 8); fs('#bfe9ff'); }
  ctx.beginPath(); ctx.moveTo(x - 82, y - 168); ctx.quadraticCurveTo(x, y - 260, x + 82, y - 168); ctx.lineTo(x + 58, y - 168); ctx.quadraticCurveTo(x, y - 228, x - 58, y - 168); ctx.closePath(); fs('#e6f8ff');
  ctx.beginPath(); ctx.moveTo(x, y - 236); ctx.lineTo(x - 10, y - 270); ctx.lineTo(x + 10, y - 270); ctx.closePath(); fs('#bfe9ff');
  ctx.fillStyle = '#fff'; star(x, y - 282, 7 + Math.sin(T * 3) * 2);
} };
SW.art.bell = { draw(o) { // a bell to ring: o.c colour, o.size, o.lit (engine: pressed in the current try)
  const { x, y } = o, s = o.size || 1, sw = o.lit ? Math.sin(T * 12) * .25 : 0;
  shadow(x, y + 2, 20 * s); rr(x - 3, y - 70 * s, 6, 44 * s, 3); fs('#a58c6a');
  ctx.save(); ctx.translate(x, y - 66 * s); ctx.rotate(sw);
  ctx.beginPath(); ctx.moveTo(-6 * s, 0); ctx.quadraticCurveTo(-10 * s, 22 * s, -20 * s, 34 * s); ctx.lineTo(20 * s, 34 * s); ctx.quadraticCurveTo(10 * s, 22 * s, 6 * s, 0); ctx.closePath(); fs(o.c);
  circ(0, 37 * s, 5 * s); fs('#ffd84d'); ctx.restore();
  if (o.lit) { ctx.strokeStyle = o.c; ctx.globalAlpha = .7; for (let i = 0; i < 2; i++) { const k = (T * 1.5 + i / 2) % 1; ctx.beginPath(); ctx.arc(x, y - 50 * s, 20 * s + k * 30, -2.4, -.7); ctx.stroke(); } ctx.globalAlpha = 1; ctx.strokeStyle = OL; }
} };
SW.art.lever = { draw(o) { // the drill's off-switch (a switch with o.art = 'lever')
  const { x, y } = o; shadow(x, y + 2, 22); rr(x - 18, y - 30, 36, 30, 6); fs('#8b90a8');
  ctx.save(); ctx.translate(x, y - 26); ctx.rotate(o.lit ? .9 : -.9); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke(); ctx.lineWidth = 3; circ(0, -32, 7); fs('#ff5d5d'); ctx.restore();
  ctx.fillStyle = '#ffd84d'; font(10); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('OFF', x, y - 12);
} };
SW.art.drill = { draw(o) { // Gleam's drill (o.on from state)
  const { x, y } = o, on = o.on, j = on ? Math.sin(T * 50) * 1.5 : 0;
  shadow(x, y + 4, 64); ctx.fillStyle = '#9fb3c8'; ell(x, y + 2, 56, 18); ctx.fill();
  rr(x - 46 + j, y - 40, 92, 40, 8); fs('#c7cbd6'); ctx.fillStyle = '#ffd84d'; ctx.fillRect(x - 46 + j, y - 26, 92, 7);
  ctx.beginPath(); ctx.moveTo(x - 24 + j, y - 40); ctx.lineTo(x - 10 + j, y - 170); ctx.lineTo(x + 10 + j, y - 170); ctx.lineTo(x + 24 + j, y - 40); ctx.closePath(); fs('#e8e8f0');
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - 20 + i * 2 + j, y - 60 - i * 28); ctx.lineTo(x + 20 - i * 2 + j, y - 70 - i * 28); ctx.stroke(); }
  rr(x - 16 + j, y - 190, 32, 22, 6); fs('#ff5d5d'); ctx.fillStyle = '#fff'; font(13); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('G', x + j, y - 178);
  if (on) { if (Math.random() < .3) puff(x + R(-40, 40), y, '#ffffff', 1, 'dust', 80, 8); if (Math.random() < .15) burst(x + R(-30, 30), y - 10, '#7ff5ff', 2, 90); }
  else outlined('zzz', x + 30, y - 196, 12, '#bfe3ff', 'center');
} };
SW.art.gleamship = { draw(o) { // Commander Gleam's spotless ship
  const { x, y } = o; shadow(x, y + 6, 80);
  ctx.save(); ctx.translate(x, y - 30); ctx.rotate(-.15);
  ctx.beginPath(); ctx.moveTo(-90, 10); ctx.quadraticCurveTo(-40, -40, 70, -16); ctx.quadraticCurveTo(100, -4, 70, 14); ctx.quadraticCurveTo(-20, 30, -90, 10); ctx.closePath(); fs('#e8ecf5');
  ctx.fillStyle = '#ffd84d'; ctx.fillRect(-80, 2, 150, 6); ell(30, -14, 22, 10); fs('#7fd3ff');
  ctx.beginPath(); ctx.moveTo(-70, 8); ctx.lineTo(-100, 34); ctx.lineTo(-46, 16); ctx.closePath(); fs('#c7cbd6');
  ctx.fillStyle = '#fff'; star(50, -24, 4 + Math.abs(Math.sin(T * 3)) * 4); ctx.restore();
} };
SW.art.pedestal = { draw(o) { // the Great Prism's pedestal in the Aurora Fields (o.full from state)
  const { x, y } = o; shadow(x, y + 3, 34); rr(x - 26, y - 40, 52, 40, 8); fs('#bfe9ff'); rr(x - 32, y - 50, 64, 12, 5); fs('#e6f8ff');
  if (o.full) { ctx.beginPath(); ctx.moveTo(x, y - 110); ctx.lineTo(x + 20, y - 52); ctx.lineTo(x - 20, y - 52); ctx.closePath(); fs('#c69bff'); }
  else { ctx.fillStyle = 'rgba(43,35,64,.35)'; ell(x, y - 46, 16, 4); ctx.fill(); outlined('?', x, y - 70, 20, '#c69bff', 'center'); }
} };
SW.art.wreck = { draw(o) { // an old Star Post ship, sunk in the island's ice
  const { x, y } = o; ctx.fillStyle = 'rgba(42,93,138,.35)'; ell(x, y + 4, 70, 20); ctx.fill();
  ctx.save(); ctx.translate(x, y - 10); ctx.rotate(.5);
  ctx.beginPath(); ctx.moveTo(-50, 20); ctx.quadraticCurveTo(-40, -36, 0, -46); ctx.quadraticCurveTo(40, -36, 50, 20); ctx.closePath(); fs('#c7cbd6');
  ctx.fillStyle = '#5ec8ff'; ctx.fillRect(-40, -6, 80, 8); circ(0, -18, 10); fs('#2a5d8a'); ctx.restore();
  ctx.fillStyle = '#ffffff'; puffy([[x - 40, y, 18], [x + 30, y + 4, 20]], '#f4f9ff', 3);
  ctx.fillStyle = OL; font(9); ctx.textAlign = 'center'; ctx.fillText('STAR POST', x - 4, y - 14);
} };
SW.art.prismglow = { draw(o) { // an aurora crystal cluster (landmark)
  const { x, y } = o, g = .5 + Math.sin(T * 1.7) * .5; shadow(x, y + 3, 40);
  ctx.globalAlpha = .15 + g * .15; ctx.fillStyle = '#c69bff'; circ(x, y - 60, 60); ctx.fill(); ctx.globalAlpha = 1;
  shard(x - 20, y, 12, 70, -.3, '#7ff5ff'); shard(x + 18, y, 12, 60, .3, '#c69bff'); shard(x, y + 2, 18, 110, 0, '#e6d6ff');
} };

// Nooks: round seal-folk with scarves. look = { col (scarf), acc, kid }
SW.looks.nook = (n, x, y, sc = 1, o = {}) => {
  const L = n.look || { col: '#7fc6ff' }, t = T + (n.ph || 0), mv = n.moving;
  const b = Math.abs(Math.sin(t * (mv ? 9 : 2.2))) * (mv ? 5 : 2), blink = (t % 4.1) < .13 ? .15 : 1, lx = (o.lookX || 0) * 2.5;
  if (L.kid) sc *= .72;
  const acc = SW.acc[L.acc] || {}, w = Math.sin(t * 3) * 2;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.lineWidth = 3; shadow(0, 1, 22);
  acc.back && acc.back(b, w);
  ell(-10, -2, 8, 4); fs('#9fb3c8'); ell(10, -2, 8, 4); fs('#9fb3c8');
  ctx.beginPath(); ctx.moveTo(-22, -8); ctx.bezierCurveTo(-27, -44 - b, -14, -60 - b, 0, -60 - b); ctx.bezierCurveTo(14, -60 - b, 27, -44 - b, 22, -8); ctx.quadraticCurveTo(0, 2, -22, -8); ctx.closePath(); fs('#eef2f8');
  ctx.fillStyle = '#ffffff'; ell(0, -20 - b * .5, 14, 12); ctx.fill();
  ell(-23, -24 - b * .6, 5, 10); fs('#d5dde8'); ell(23, -24 - b * .6, 5, 10); fs('#d5dde8');
  rr(-19, -38 - b, 38, 9, 4); fs(L.col); rr(7, -32 - b, 8, 15 + w, 3); fs(L.col);
  for (const ex of [-7, 7]) { ctx.fillStyle = OL; ell(ex + lx, -47 - b, 4.5, 5.5 * blink); ctx.fill(); if (blink > .5) { ctx.fillStyle = '#fff'; circ(ex + lx + 1.5, -49 - b, 1.5); ctx.fill(); } }
  ctx.fillStyle = OL; ell(0, -41 - b, 3, 2); ctx.fill();
  ctx.lineWidth = 1.2; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(s * 4, -40 - b); ctx.lineTo(s * 13, -42 - b); ctx.moveTo(s * 4, -39 - b); ctx.lineTo(s * 13, -37 - b); } ctx.stroke(); ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(255,120,150,.35)'; ell(-14, -40 - b, 3.5, 2.2); ctx.fill(); ell(14, -40 - b, 3.5, 2.2); ctx.fill();
  acc.front && acc.front(b, w);
  ctx.restore();
};
SW.acc.shawl = { front(b) { // Granny Floe: a knitted shawl over the head, and round glasses
  ctx.beginPath(); ctx.moveTo(-24, -40 - b); ctx.quadraticCurveTo(-22, -70 - b, 0, -70 - b); ctx.quadraticCurveTo(22, -70 - b, 24, -40 - b); ctx.quadraticCurveTo(14, -58 - b, 0, -60 - b); ctx.quadraticCurveTo(-14, -58 - b, -24, -40 - b); fs('#c69bff');
  ctx.lineWidth = 2; circ(-7, -47 - b, 6); ctx.stroke(); circ(7, -47 - b, 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-1, -47 - b); ctx.lineTo(1, -47 - b); ctx.stroke(); ctx.lineWidth = 3;
} };
SW.acc.bobble = { front(b, w) { ctx.beginPath(); ctx.ellipse(0, -58 - b, 17, 11, 0, Math.PI, 0); ctx.closePath(); fs('#ff6b6b'); ctx.fillStyle = '#fff'; ctx.fillRect(-17, -60 - b, 34, 4); circ(w, -72 - b, 6); fs('#ffffff'); } };
SW.acc.earmuffs = { front(b) { ctx.beginPath(); ctx.arc(0, -52 - b, 21, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 4; ctx.stroke(); ctx.lineWidth = 3; circ(-21, -46 - b, 7); fs('#ffb347'); circ(21, -46 - b, 7); fs('#ffb347'); } };

// Pebble: a fluffy grey Nook chick with explorer goggles
SW.looks.nookchick = (e, x, y, sc = 1) => {
  const h = Math.abs(Math.sin(T * (e.moving ? 12 : 3))) * (e.moving ? 6 : 2);
  ctx.save(); ctx.translate(x, y); ctx.scale((e.face || 1) * sc, sc); shadow(0, 1, 13); ctx.translate(0, -h); ctx.lineWidth = 3;
  ell(-6, -1, 5, 3); fs('#ffb347'); ell(6, -1, 5, 3); fs('#ffb347');
  puffy([[0, -14, 13], [-8, -10, 7], [8, -10, 7], [0, -25, 8]], '#b8c4d4', 5);
  ctx.fillStyle = '#e8eef5'; ell(2, -9, 7, 5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-16, -21); ctx.lineTo(16, -21); ctx.lineWidth = 4; ctx.stroke(); ctx.lineWidth = 3;
  circ(-5, -21, 5); fs('#8fd8ff'); circ(6, -21, 5); fs('#8fd8ff');
  ctx.beginPath(); ctx.moveTo(10, -14); ctx.lineTo(16, -12); ctx.lineTo(10, -10); ctx.closePath(); fs('#ffb347');
  ctx.restore();
};

// Commander Gleam: the shiny-boots pilot. Silver suit, red cape, gold visor up, very proud chin.
SW.looks.gleam = (k, x, y, sc = 1) => {
  const mv = k.moving, z = k.z || 0, stuck = k.mode === 'stuck', b = stuck ? 0 : Math.abs(Math.sin(T * (mv ? 10 : 2))) * (mv ? 4 : 1.5), sv = stuck ? Math.sin(T * 40) * 1.5 : 0;
  ctx.save(); ctx.translate(x + sv, y); ctx.scale(sc * (k.face || 1), sc); ctx.lineWidth = 3; shadow(0, 1, 22); ctx.translate(0, -z);
  ctx.beginPath(); ctx.moveTo(-16, -66 - b); ctx.quadraticCurveTo(-34 - Math.sin(T * 4) * 4, -30, -26, -8); ctx.lineTo(12, -14); ctx.closePath(); fs('#d64545');
  const s = mv ? Math.sin(T * 10) * 4 : 0;
  rr(-12 - s, -26, 10, 22, 4); fs('#e8ecf5'); rr(3 + s, -26, 10, 22, 4); fs('#e8ecf5');
  rr(-15 - s, -8, 15, 9, 3); fs('#ffd84d'); rr(1 + s, -8, 15, 9, 3); fs('#ffd84d');
  ctx.fillStyle = '#fff'; star(-6 - s, -6, 2 + Math.abs(Math.sin(T * 5)) * 2); star(10 + s, -6, 2 + Math.abs(Math.cos(T * 5)) * 2);
  rr(-16, -66 - b, 32, 42, 12); fs('#e8ecf5'); ctx.fillStyle = '#ffd84d'; ctx.fillRect(-16, -44 - b, 32, 5);
  ctx.fillStyle = '#d64545'; star(0, -55 - b, 5);
  rr(-24, -62 - b, 9, 26, 4); fs('#e8ecf5'); ctx.save(); ctx.translate(18, -60 - b); ctx.rotate(stuck ? .2 : -.4 + Math.sin(T * 2) * .1); rr(-4, 0, 9, 24, 4); fs('#e8ecf5'); ctx.restore();
  circ(0, -84 - b, 20); fs('rgba(220,240,255,.55)');
  ell(2, -82 - b, 12, 13); fs('#f2c9a0');
  ctx.beginPath(); ctx.moveTo(-10, -90 - b); ctx.quadraticCurveTo(0, -102 - b, 14, -92 - b); ctx.lineTo(12, -88 - b); ctx.quadraticCurveTo(0, -94 - b, -10, -86 - b); ctx.closePath(); fs('#8a5a2b');
  ctx.fillStyle = OL; circ(5, -84 - b, 1.8); ctx.fill(); circ(11, -84 - b, 1.8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(2, -78 - b); ctx.quadraticCurveTo(8, -74 - b, 14, -78 - b); ctx.quadraticCurveTo(8, -76 - b, 2, -78 - b); fs('#8a5a2b');
  ell(6, -70 - b, 8, 4); fs('#f2c9a0');
  ctx.beginPath(); ctx.arc(0, -84 - b, 22, Math.PI * 1.05, Math.PI * 1.65); ctx.lineWidth = 6; ctx.strokeStyle = '#ffd84d'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = OL;
  ctx.restore();
};
// Gleam's Polish-bots: patrol drones with a buffing wheel. The engine draws their searchlights.
SW.looks.polishbot = (d) => {
  const off = d.off, z = d.z + (off ? 0 : Math.sin(T * 5 + d.r) * 3);
  shadow(d.x, d.y, 13); ctx.save(); ctx.translate(d.x, d.y - z - 12);
  rr(-14, -12, 28, 22, 8); fs('#e8ecf5'); ctx.fillStyle = '#ffd84d'; ctx.fillRect(-14, -2, 28, 4);
  ctx.save(); ctx.translate(0, 14); ctx.rotate(off ? 0 : T * 12); circ(0, 0, 7); fs('#ffffff'); ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke(); ctx.restore();
  circ((d.dx || 0) * 5, (d.dy || 0) * 3 - 2, 5); fs(off ? '#555' : d.alarm ? '#ff2b2b' : '#7ff5ff');
  ctx.beginPath(); ctx.moveTo(-6, -13); ctx.lineTo(0, -9); ctx.lineTo(6, -13); ctx.lineTo(6, -5); ctx.lineTo(0, -9); ctx.lineTo(-6, -5); ctx.closePath(); fs('#d64545');
  if (off) outlined('x_x', 0, -2, 10, '#fff', 'center');
  ctx.restore();
};

// ---------------------------------------------------------------- the planet
{ // block scope keeps this planet's constants private
const ROUTE = ['f1', 'f2', 'f3', 'island']; // the safe floes across the Frozen Lake, in order
const onFloe = (p, id, m = 20) => { const q = at(id); return Math.hypot(p.x - q.x, p.y - q.y) < (id === 'island' ? 110 : 60) + m; };

SW.planet({
  id: 'frostbite', name: 'Frostbite Comet', title: 'The Frozen Bells of Frostbite',
  seed: 11, size: { w: 2800, h: 2000 },
  globe: ['#e6f2ff', '#bfe6fb', '#7fc4ec', '#c69bff'],
  reach: { engine: 1, nav: 1 }, // what the ship needs to fly here (Verdalis repairs both)

  // ---- layout
  points: {
    ship: { x: 430, y: 1650 }, landing: { x: 720, y: 1440 }, cathedral: { x: 1100, y: 1050 }, tower: { x: 1100, y: 780 },
    rink: { x: 950, y: 420 }, rinkS: { x: 960, y: 720 }, fields: { x: 440, y: 380 }, shore: { x: 1520, y: 1300 },
    lake: { x: 1980, y: 1200 }, f1: { x: 1830, y: 1300 }, f2: { x: 2050, y: 1440 }, f3: { x: 2300, y: 1330 }, island: { x: 2230, y: 1080 },
    berg: { x: 1500, y: 1720 }, camp: { x: 2260, y: 420 }, campEdge: { x: 1930, y: 600 },
  },
  base: { ground: '#eef6ff', ground2: '#e4eef9', outside: '#9fb8d8', tuft: '#cfe0f2', flowers: .04, border: 'iceberg',
    scatter: [['drift', .16, 22, 36], ['iceberg', .08, 18, 30], ['spire', .04, 18, 28]] },
  colors: { spire: ['#bfe9ff', '#e6f8ff', '#c9d8ff'] },
  flowers: ['#bfe9ff', '#e6d6ff', '#ffffff'],
  pathColors: ['#cfdcec', '#dde8f4'],
  dust: '#ffffff',
  regions: [
    { id: 'fields', at: 'fields', r: 330, ground: '#ece4fc', edge: '#ddd0f7', spread: 190, blobs: 9, tuft: '#d6c6f4', flowers: .2, border: 'spire',
      scatter: [['spire', .5, 18, 30]], colors: { spire: ['#c69bff', '#7ff5ff', '#e6d6ff'] } },
    { id: 'camp', at: 'camp', r: 330, ground: '#dfe6ee', edge: '#d0dae6', spread: 200, blobs: 9, tuft: '#c0ccdb', flowers: 0, scatter: [['iceberg', .3, 16, 26]] },
  ],
  paths: [['ship', 'cathedral', 60], ['cathedral', 'rinkS', -40], ['cathedral', 'shore', 50], ['cathedral', 'berg', -60], ['cathedral', 'campEdge', 80]],
  plazas: [{ at: 'cathedral', r: 180 }],
  ice: [
    { id: 'landing', at: 'landing', blobs: [[0, 0, 150], [120, -60, 110], [-90, 70, 100]] },
    { id: 'rink', at: 'rink', blobs: [[0, 0, 200], [-150, 30, 150], [150, -20, 160], [0, -120, 140], [60, 100, 150]] },
    { id: 'berg', at: 'berg', blobs: [[0, 0, 110], [90, 30, 80]] },
    { id: 'lake', at: 'lake', thin: true,
      blobs: [[0, 0, 260], [200, -40, 220], [-200, 40, 200], [120, 170, 180], [-100, -160, 170], [300, 120, 170], [420, -60, 200], [480, 180, 160], [250, -250, 170], [40, -230, 150]],
      floes: [[-150, 100, 60], [70, 240, 55], [320, 130, 60], [250, -120, 110]] }, // f1, f2, f3, island
  ],
  chasms: [{ id: 'gorge', at: 'camp', r: 230, floor: '#dfe6ee', entry: 'cathedral' }],
  clear: [['ship', 280], ['cathedral', 340], ['rink', 320], ['fields', 250], ['berg', 170], ['shore', 120], ['tower', 140], [{ x: 1160, y: 660 }, 90], [{ x: 1480, y: 1200 }, 70], [{ x: 600, y: 1760 }, 70], ['campEdge', 90]],
  fences: [{ id: 'fields', at: 'fields', r: 230, gate: 'rink', post: 'icepost' }],
  decor: [
    { type: 'arch', at: 'cathedral', ring: { r: 330, angles: [0, 90, 112, 165, 190, 215, 270, 300] }, r: 30 },
    { type: 'igloo', at: 'cathedral', ring: { r: 215, angles: [95, 160, 205, 350] }, r: 50 },
    { type: 'stall', pos: { x: 1250, y: 1150 }, r: 50 },
    { type: 'fishhole', pos: { x: 1470, y: 1340 }, r: 20 },
    { type: 'iceberg', at: 'berg', ring: { r: 175, angles: [200, 250, 300, 340, 20] }, r: 30 },
    { type: 'vent', pos: { x: 1700, y: 900 }, r: 26 }, { type: 'vent', pos: { x: 700, y: 1000 }, r: 22 }, { type: 'vent', pos: { x: 2500, y: 1700 }, r: 24 },
    { type: 'drift', pos: { x: 1330, y: 300 }, r: 34 }, { type: 'drift', pos: { x: 1340, y: 560 }, r: 30 },
  ],
  ambient: [{ type: 'fireflies', at: 'fields', n: 24, spread: 220 }, { type: 'fireflies', at: 'cathedral', n: 10, spread: 300 }],
  mapLabels: [['Landing site', { at: 'ship', dy: 100 }], ['Ice Cathedral', { at: 'cathedral', dy: 210 }], ['The Rink', { at: 'rink', dy: -230 }], ['Aurora Fields', { at: 'fields', dy: 40 }],
    ['Frozen Lake', { at: 'lake', dy: 230 }], ['Icebergs', { at: 'berg', dy: 130 }], ["Gleam's drill", { at: 'camp', dy: -270 }]],
  paintGround(vis) { // skid marks from our landing, Gleam's red carpet, and the drill's cracks (they stop growing once it's off)
    const sp = at('ship');
    if (vis({ x: sp.x, y: sp.y, r: 500 })) { ctx.strokeStyle = '#cfdcec'; ctx.lineWidth = 14; for (const o of [-18, 18]) { ctx.beginPath(); ctx.moveTo(sp.x - 420, sp.y - 300 + o); ctx.lineTo(sp.x - 40, sp.y - 20 + o); ctx.stroke(); } ctx.strokeStyle = OL; ctx.lineWidth = 3; }
    const c = at('camp'); if (!vis({ x: c.x, y: c.y, r: 1200 })) return;
    ctx.fillStyle = '#d64545'; ctx.save(); ctx.translate(c.x + 90, c.y - 30); ctx.rotate(-.15); ctx.fillRect(-120, -14, 110, 28); ctx.fillStyle = '#ffd84d'; ctx.fillRect(-120, -14, 110, 4); ctx.fillRect(-120, 10, 110, 4); ctx.restore();
    const k = S && S.f.drillOff ? .45 : .8, n = S && S.f.drillOff ? .7 : 1;
    ctx.strokeStyle = `rgba(43,60,100,${k})`; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); let x = c.x - 60, y = c.y + 70 + i * 30; ctx.moveTo(x, y); for (let j = 0; j < 9 * n; j++) { x -= 70; y += 32 + ((i + j) % 3 - 1) * 24; ctx.lineTo(x + ((j * 7 + i) % 5 - 2) * 8, y); } ctx.stroke(); }
    ctx.strokeStyle = OL;
  },

  // ---- items. money: currency; part: counts for the ship; icon/col: HUD look
  items: {
    glims: { name: 'glims', icon: 'star', money: true },
    pearl: { name: 'snowpearl', icon: 'pearl', col: '#eaf6ff', desc: 'A snowpearl: frozen starlight, round and cold. Three tune the shields properly.', bix: "It's like a tiny moon. A tiny, cold, delicious-looking moon. Don't lick it." },
    cocoa: { name: 'cocoa', icon: 'cocoa', col: '#c98a4b', desc: "Mitt's hot cocoa. Two mugs in the air filters and life support smells amazing.", bix: 'I have no mouth and I must sip.' },
    prism: { name: 'Great Prism', icon: 'prism', part: true, col: '#c69bff', desc: "The Nooks' Great Prism, grown in the comet's tail. It focuses a shield.", bix: 'Ooh, sparkly. Shields go "bzzzm" with this. In a good way.' },
    emitter: { name: 'Shield Emitter', icon: 'emitter', part: true, col: '#7ff5ff', desc: 'A Star Post shield emitter from the old wreck on the lake island.', bix: 'Old, but honest. Like me. Well, like me minus the honest.' },
  },
  hud: ['glims', 'pearl', 'cocoa'],
  pickups: [
    { id: 'glim', look: 'glim', item: 'glims', n: 30, alongPaths: true, c: '#ffd84d', label: () => '+1 ✦' },
  ],
  digs: [{ x: 800, y: 1250 }, { x: 1700, y: 700 }, { x: 600, y: 900 }, { x: 1350, y: 1550 }, { x: 2500, y: 900 }],
  ship: { pos: 'ship', ang: 1.1, parts: { prism: 1, emitter: 1 },
    canLaunch: s => !s.f.drillOff ? "If we leave now, that drill cracks the Cathedral in half. Switch it off first. Heroes do that. I read it somewhere."
      : !s.f.gleamFreed ? "We can't leave Gleam frozen to the ice. Even if he IS Gleam." : null,
    ready: 'Great Prism, Shield Emitter... all aboard! Shall we fix the shields?',
    launchTalk: (s, g) => [
      { w: g.ai, t: SW.shipSystems.report(['shields', 'hull']) + (SW.shipSystems.level('shields') < 2 ? ' The shields sneeze now. Bless them.' : ' The shields hum like a choir.') },
      { w: g.ai, t: 'Oh. Another memory file. It was in the shield buffer, of all places!', f: () => g.memory('frostbite') },
      { w: g.ai, t: 'Hangar nine, late at night. Everyone had gone home. One mechanic stayed, oiled my squeaky hatch and ate cold noodles on my wing.' },
      { w: g.ai, t: 'Every night they said "goodnight, ship". Nobody else ever said goodnight.' },
      { w: g.ai, t: "That was you, {name}. So when they picked a pilot... I made sure it was you. The rest is still a hole. But that part is mine." },
      { w: g.ai, t: "Lumen's call is louder out here. It's coming from past the storms. Good thing we have shields now." },
    ],
    launchLine: 'Shields up, engines on! Hold on to your helmet!',
    memory: { title: 'The night shift', text: 'A mechanic who stayed late, oiled Bix\'s squeaky hatch and said "goodnight, ship" every night. That was you. That is why Bix picked you.' } },
  // ---- ship systems repaired here (see src/engine/ship.js)
  repairs: {
    shields: { parts: { prism: 1, emitter: 1 }, fix: { pearl: 3 },
      patchText: 'Prism in, emitter in. Shields up! They sparkle a bit. And sneeze. Shields can sneeze now.',
      fixText: 'Pearl-tuned shields! Smooth as a frozen pond. Not the cracked kind.' },
    life: { parts: {}, fix: { cocoa: 2 }, fixText: 'Two mugs of cocoa in the air filters. Life support now smells of cocoa. You are welcome.' },
  },

  // ---- characters
  npcs: [
    { id: 'granny', name: 'Granny Floe', style: 'nook', pos: { x: 1060, y: 1010 }, look: { col: '#c69bff', acc: 'shawl' } },
    { id: 'mitt', name: 'Mitt', style: 'nook', pos: { x: 1250, y: 1185 }, look: { col: '#ff6b6b', acc: 'bobble' },
      shop: { sells: { cocoa: { price: 6, once: false }, pearl: { price: 12, once: false } },
        poor: "That's {price} glims, friend. You've got {have}. Pebble's good at sniffing out buried glims!",
        sold: 'Enjoy! Mind the marshmallow, it bites back.', bought: 'Lovely!' } },
    { id: 'brr', name: 'Brr', style: 'nook', pos: 'shore', look: { col: '#5ec8ff', acc: 'earmuffs' } },
    { id: 'pippip', name: 'Pip-Pip', style: 'nook', pos: { x: 1000, y: 1120 }, look: { col: '#ffd84d', kid: true }, wander: { at: 'cathedral', r: 150 } },
    { id: 'slush', name: 'Slush', style: 'nook', pos: { x: 1180, y: 960 }, look: { col: '#7dde7d', kid: true }, wander: { at: 'cathedral', r: 150 } },
  ],
  companion: { id: 'pebble', name: 'Pebble', style: 'nookchick', look: { col: '#b8c4d4' }, pos: 'berg', mode: 'lost', digs: 6, frozen: true, iceR: 24, iceH: 46,
    leadText: 'Peep! This way!', sniff: 'Peep peep! Something shiny!',
    frozenText: "A little Nook chick, frozen solid inside a block of ice! It's still blinking. Something warm would get it out.",
    onMelt(s, g, c) {
      g.setCompanion('pal'); g.sfx('squeak'); g.toast('Pebble is your pal now!');
      g.say(g.npc('granny'), [{ w: c, t: "PEEP! I'm Pebble! Explorer! I was exploring how cold ice is. Very cold. Ten out of ten." },
        { w: g.ai, t: "Granny Floe's grandchick! Pebble's light enough to walk on any ice. And she says she sniffs out buried glims." },
        { w: c, t: "And I can sit on plates! Small ones. I'm not heavy. I'm FLUFFY." }]);
    } },
  rival: { id: 'gleam', name: 'Commander Gleam', style: 'gleam', home: { at: 'camp', dx: -90, dy: 110 }, mode: 'home', tag: '#ffd84d',
    frozen: s => !!s.f.gleamStuck, iceR: 30, iceH: 110,
    meltText: 'Unfrozen! Boots first.',
    onMelt(s, g) {
      g.say(g.rival, ['...', 'My boots. My beautiful boots. You... melted them free.', { t: "Why would you help me? I took your prism. Well. THEIR prism. You know what I mean.", o: [
        { t: 'Why do you want Lumen so badly?', tone: 'kind', f: () => { s.f.gleamKind = true; g.saga('gleam', 'respect'); g.rep(2, 'helped Gleam'); return [
          "Mission control promised me Lumen's medal. They had it engraved already. 'Gleam, Hero of the Galaxy'.",
          '...Then your ship took off without me. With YOUR name on the form. I had a speech ready and everything.',
          { w: g.ai, t: "Er. That might have been me. Sorry about the speech." },
          '...Hmph. Fly safe, understudy. I will see you past the storms. And I WILL get there first.'] } },
        { t: "Next time, wear sensible boots.", tone: 'cheeky', f: () => { s.f.gleamKind = false; g.saga('gleam', 'sulk'); g.rep(1, 'freed Gleam'); return [
          'SENSIBLE?! These are COMMEMORATIVE boots!', "Hmph. Thank you. There, I said it. Don't tell anyone." ] } }] },
        { w: g.ai, t: "He's going home to polish something. Probably himself.", f: () => { s.f.gleamFreed = true; g.setRival('home'); } }]);
    },
    chase: { speed: 175, penalty: 4, timeout: 45, caughtText: 'Gleam confiscated {n} glims for "dust damage"!',
      safe: [{ at: 'cathedral', r: 280, why: 'nooks' }],
      onEnd(why, s, g) {
        s.f.chase = false; s.f.gleamStuck = true; g.rival.mode = 'stuck'; g.sfx('crack');
        g.bubble(g.rival, why === 'nooks' ? 'Hff... too many Nooks... and my BOOTS! My boots are frozen to the ice!' : 'Hff... hff... my boots... are... STUCK!', '#fff3c4');
        g.toast("Gleam's boots froze to the ice!");
      } } },
  patrols: [{ around: 'camp', r: 105, speed: .8, a: 0, cone: 105, spread: .42, style: 'polishbot' }, { around: 'camp', r: 165, speed: -.55, a: 2.5, cone: 110, spread: .42, style: 'polishbot' }],
  patrolsOff: s => !!s.f.drillOff,
  patrolToss: { at: 'camp', r: 340, toward: 'cathedral' },
  spottedText: 'A Polish-bot escorted you out... and polished your helmet!',
  thinPenalty: 2,
  onFall(s, g) { if (!s.f.fell) { s.f.fell = true; g.bubble(g.ai, "Brr! Keep moving on thin ice. Floe to floe, quick feet. The white snow islands are safe."); } },
  props: [
    // the bells: melt them, then ring them in lullaby order (middle, low, high)
    { id: 'belltower', kind: 'sign', art: 'belltower', name: 'Bell tower', pos: 'tower', solid: 30 },
    { id: 'b_low', kind: 'switch', art: 'bell', group: 'bells', k: 'l', c: '#5ec8ff', size: 1.25, name: 'Low bell', pos: { at: 'tower', dx: -60, dy: 60 }, frozen: true,
      frozenText: 'A bell, frozen solid. It goes "thunk" instead of "dong". Something warm would help.' },
    { id: 'b_mid', kind: 'switch', art: 'bell', group: 'bells', k: 'm', c: '#ffd84d', size: 1, name: 'Middle bell', pos: { at: 'tower', dx: 0, dy: 75 }, frozen: true,
      frozenText: 'Another frozen bell. Thunk.' },
    { id: 'b_high', kind: 'switch', art: 'bell', group: 'bells', k: 'h', c: '#ff7ad9', size: .8, name: 'High bell', pos: { at: 'tower', dx: 60, dy: 60 }, frozen: true,
      frozenText: 'The little bell. Frozen. Tink. Thunk.' },
    { id: 'lullaby', kind: 'note', name: 'Lullaby sheet', pos: { at: 'tower', dx: 125, dy: 105 } },
    // the Rink: two frozen crates, two heavy plates, stoppers that halt sliding crates
    { id: 'g_fields', kind: 'gate', fence: 'fields', name: 'Ice gate', plates: ['p_rinkA', 'p_rinkB'], colors: ['#bfe9ff', '#c69bff', '#7fc4ec'],
      opened: 'The ice gate grinds open! The Aurora Fields!', ex: 'An ice gate to the Aurora Fields. It opens when both heavy plates on the Rink are pressed. Heavy means crates. Not Pebble.', exOpen: 'The ice gate is open.' },
    { id: 'p_rinkA', kind: 'plate', name: 'Heavy plate', heavy: true, pos: { x: 800, y: 360 } },
    { id: 'p_rinkB', kind: 'plate', name: 'Heavy plate', heavy: true, pos: { x: 920, y: 256 } },
    { id: 'c_rinkA', kind: 'crate', name: 'Frozen crate', pos: { x: 1150, y: 360 }, frozen: true, frozenText: "A crate, frozen to the Rink. Melt it, then shove it: on ice it slides until it hits something." },
    { id: 'c_rinkB', kind: 'crate', name: 'Frozen crate', pos: { x: 1080, y: 570 }, frozen: true, frozenText: 'Another frozen crate. Ice crates only stop when they bump into something.' },
    { id: 's_rink1', kind: 'sign', art: 'iceberg', name: 'Ice boulder', pos: { x: 760, y: 360 }, r: 24, c: '#a9dcf5', solid: 20 },
    { id: 's_rink2', kind: 'sign', art: 'iceberg', name: 'Ice boulder', pos: { x: 920, y: 220 }, r: 24, c: '#a9dcf5', solid: 20 },
    { id: 's_rink3', kind: 'sign', art: 'iceberg', name: 'Ice boulder', pos: { x: 880, y: 570 }, r: 24, c: '#a9dcf5', solid: 20 },
    { id: 'rinksign', kind: 'sign', art: 'note', name: 'Rink rules', pos: { at: 'rinkS', dx: 60, dy: 0 } },
    // the Aurora Fields
    { id: 'pedestal', kind: 'sign', art: 'pedestal', name: 'Prism pedestal', pos: { at: 'fields', dx: -20, dy: -20 }, solid: 24, state: (s, o) => { o.full = false; } },
    { id: 'prismglow', kind: 'sign', art: 'prismglow', name: 'Aurora crystals', pos: { at: 'fields', dx: -140, dy: 60 }, solid: 26 },
    { id: 'gnote', kind: 'note', name: 'A shiny calling card', pos: { at: 'fields', dx: 50, dy: 30 } },
    // frozen treasure (Heat Lamp)
    { id: 'ib_f1', kind: 'iceblock', name: 'Ice block', pos: { at: 'fields', dx: 120, dy: -90 }, inside: 'pearl', gives: { pearl: 1 } },
    { id: 'ib_f2', kind: 'iceblock', name: 'Ice block', pos: { at: 'fields', dx: -110, dy: -120 }, inside: 'pearl', gives: { pearl: 1 } },
    { id: 'ib_berg', kind: 'iceblock', name: 'Ice block', pos: { at: 'berg', dx: 110, dy: -70 }, inside: 'pearl', gives: { pearl: 1 } },
    { id: 'ib_land', kind: 'iceblock', name: 'Ice block', pos: { x: 620, y: 1260 }, inside: 'star', gives: { glims: 8 }, found: 'Eight glims, frozen for who knows how long. Still shiny.' },
    { id: 'ib_shore', kind: 'iceblock', name: 'Ice block', pos: { x: 1600, y: 1560 }, inside: 'pearl', gives: { pearl: 1 } },
    { id: 'ib_vent', kind: 'iceblock', name: 'Ice block', pos: { x: 1760, y: 820 }, inside: 'star', gives: { glims: 10 } },
    // the lake island: the old Star Post wreck, and the emitter frozen next to it
    { id: 'wreck', kind: 'sign', art: 'wreck', name: 'Old Star Post wreck', pos: { at: 'island', dx: -20, dy: -30 }, solid: 40 },
    { id: 'ib_emitter', kind: 'iceblock', name: 'Frozen emitter', pos: { at: 'island', dx: 45, dy: 30 }, r: 28, inside: 'emitter', insideCol: '#7ff5ff', gives: { emitter: 1 },
      frozenText: "A Shield Emitter, frozen in a block of lake ice! We need that. Something warm, please." },
    // Gleam's drill camp (inside the ice gorge: Hop-Boots)
    { id: 'drill', kind: 'sign', art: 'drill', name: "Gleam's drill", pos: { at: 'camp', dx: 10, dy: -10 }, solid: 36, state: (s, o) => { o.on = !s.f.drillOff; } },
    { id: 'gship', kind: 'sign', art: 'gleamship', name: "Gleam's ship", pos: { at: 'camp', dx: 100, dy: -80 }, solid: 40 },
    { id: 'sw_drill', kind: 'switch', art: 'lever', group: 'drill', k: 'x', c: '#ff5d5d', name: 'Off switch', pos: { at: 'camp', dx: 70, dy: 75 }, frozen: true,
      frozenText: "The drill's off-switch, frozen solid. The drill sprays freezing mist on it so nobody can switch it off. Sneaky. Warm it up!" },
    { id: 'stash', kind: 'chest', name: "Gleam's crate", pos: { at: 'camp', dx: -95, dy: -50 }, opens: s => !!s.f.drillOff, gives: 'prism',
      onOpen(s, g) { s.f.chase = true; g.setRival('chase'); g.sfx('nope'); g.bubble(g.rival, 'HEY! That prism is MINE! Come back here, understudy!', '#fff3c4'); g.toast('Gleam is after you! Run to the Cathedral!'); } },
    { id: 'c_cov1', kind: 'crate', name: 'Crate', pos: { at: 'camp', dx: -120, dy: 40 } },
    { id: 'c_cov2', kind: 'crate', name: 'Crate', pos: { at: 'camp', dx: 30, dy: 150 } },
    // landmarks and launch pads
    { id: 'pad_ship', kind: 'pad', name: 'Launch pad: Landing site', pos: { x: 600, y: 1760 } },
    { id: 'pad_cathedral', kind: 'pad', name: 'Launch pad: Cathedral', pos: { at: 'cathedral', dx: 0, dy: 150 } },
    { id: 'pad_rink', kind: 'pad', name: 'Launch pad: Rink', pos: { x: 1160, y: 660 } },
    { id: 'pad_shore', kind: 'pad', name: 'Launch pad: Lake shore', pos: { x: 1480, y: 1200 } },
    { id: 'pad_island', kind: 'pad', name: 'Launch pad: Lake island', pos: { at: 'island', dx: 60, dy: -45 } },
    { id: 'pad_camp', kind: 'pad', name: 'Launch pad: Drill gorge', pos: { at: 'campEdge', dx: -20, dy: 30 } },
  ],
  puzzles: {
    bells: { code: 'mlh', solved: s => !!s.f.bellsRung,
      onSolve(s, g) {
        s.f.bellsRung = true; g.sfx('quest'); g.shake(6); g.toast('DONG! The Cathedral bells ring again!'); g.rep(2, 'rang the bells');
        setTimeout(() => g.say(g.npc('granny'), [
          'The bells! Listen to them! Every Nook on the comet will hear that and come in off the cracking ice.',
          'Thank you, sky-visitor. Now, your shields. Bix told me what you need.',
          { w: g.ai, t: "I did. A shield needs two things: an aurora prism to focus it, and an emitter to throw it." },
          "Our Great Prism sits in the Aurora Fields, north-west, past the Rink. Borrow it with my blessing.",
          'The ice gate only opens when both heavy plates on the Rink are pressed. Crates slide on that ice, so think before you shove!'], 0), 700);
      },
      onWrong(s, g) { g.bubble(g.npc('pippip'), 'Hee! Wrong! Granny sings it MIDDLE first!'); } },
    drill: { code: 'x', solved: s => !!s.f.drillOff,
      onSolve(s, g) {
        s.f.drillOff = true; g.sfx('boom'); g.shake(14); g.toast('The drill winds down. The cracks stop!'); g.rep(2, 'stopped the drill');
        setTimeout(() => g.say(g.rival, ['MY DRILL! Who turned off my... YOU. The understudy.', 'Do you know how much that drill cost? It has a cup holder!',
          { w: g.ai, t: "It was cracking the Nooks' home in half. We're taking the Great Prism back, too." },
          'Over my shiny boots!']), 700);
      } },
  },

  // ---- story
  intro: { lines: [
    'Ow. Ow ow ow. That was a skid, not a crash. Write that down.',
    'Welcome to Frostbite, a comet the size of a small moon. Our shields are broken, so the comet\'s tail sandpapered us on the way in.',
    'The good news: comets grow aurora prisms, and shields are tuned with those. The bad news: everything here is ice. Slippery ice.',
    { t: 'Ready to skate?', o: [
      { t: 'Born ready. On ice, too.', tone: 'cheeky', f: () => ["Careful, the ice can hear you. And it's smug."] },
      { t: "Let's find the locals and ask for help.", tone: 'kind', f: () => ["Good idea. There's a big glowing dome north-east. Nobody builds a dome that pretty to be rude."] }] }],
    hint: 'Ice is slippery: you glide, and slow down gently. Snow gives grip. WASD or tap to move, E to use things, H for a hint, M for the map.' },
  chapters: [
    { title: 'Touchdown on Ice', done: s => !!(s.f.metGranny && s.f.metGleam) },
    { title: 'The Frozen Bells', done: s => !!(s.f.bellsRung && s.f.melt_pebble) },
    { title: 'The Rink', done: s => !!s.f.saw_pedestal },
    { title: 'Across the Frozen Lake', done: s => s.inv.emitter > 0 },
    { title: 'Stop the Drill', done: () => false },
  ],
  goals(s, g) {
    const npc = id => g.npc(id), P = g.player;
    if (s.f.chase && g.rival.mode === 'chase') return { t: 'RUN! Gleam is after you. Get back to the Ice Cathedral!', o: g.point('cathedral') };
    if (!s.f.metGranny) return { t: 'Find the locals: the glowing Ice Cathedral, north-east', o: npc('granny'), dir: 'North-east, to the glowing dome!' };
    if (!s.f.lamp) return { t: 'Talk to Granny Floe again', o: npc('granny') };
    if (!s.f.melt_pebble) return { t: `Free Pebble from the ice by the icebergs, south-east (Heat Lamp: ${isTouch ? 'WARM' : 'F'})`, o: g.companion, dir: 'South-east, by the icebergs!' };
    if (!s.f.bellsRung) {
      if (!s.f.read_lullaby) return { t: 'Read the lullaby sheet by the bell tower', o: g.prop('lullaby') };
      const fb = ['b_mid', 'b_low', 'b_high'].map(id => g.prop(id)).find(b => g.frozen(b));
      return fb ? { t: 'Melt the frozen bells with the Heat Lamp', o: fb } : { t: 'Ring the bells in lullaby order: middle, low, high', o: g.prop('b_mid') };
    }
    if (!s.f.open_g_fields) {
      const fc = ['c_rinkA', 'c_rinkB'].map(id => g.prop(id)).find(c => g.frozen(c));
      if (fc) return { t: 'Melt the frozen crates on the Rink, north', o: fc, dir: 'North, to the Rink!' };
      const pl8 = ['p_rinkA', 'p_rinkB'].map(id => g.prop(id)).find(p => !p.down);
      return { t: 'Slide a crate onto each heavy plate (crates stop at boulders)', o: pl8 || g.prop('g_fields') };
    }
    if (!s.f.saw_pedestal) return { t: 'Find the Great Prism in the Aurora Fields', o: g.prop('pedestal') };
    if (!s.inv.emitter) {
      if (!s.f.brr) return { t: 'Ask Brr the ice-fisher about the lake (east)', o: npc('brr') };
      if (g.prop('ib_emitter') && onFloe(P, 'island', 60)) return { t: 'Melt the emitter out of the ice', o: g.prop('ib_emitter') };
      let k = -1; ROUTE.forEach((id, i) => { if (onFloe(P, id)) k = i; });
      const nx = ROUTE[Math.min(k + 1, ROUTE.length - 1)];
      return { t: 'Cross the thin ice floe to floe. Keep moving!', o: g.point(nx), dir: 'Next floe! Quick feet!' };
    }
    if (!s.f.drillOff) {
      if (!g.inside()) return { t: `Hop over the ice gorge into Gleam's drill camp (${isTouch ? 'HOP' : 'Space'})`, o: g.point({ at: 'camp', r: 330, toward: 'cathedral' }) };
      return g.frozen(g.prop('sw_drill')) ? { t: "Sneak past the Polish-bots and melt the drill's off-switch", o: g.prop('sw_drill') } : { t: 'Pull the off-switch!', o: g.prop('sw_drill') };
    }
    if (!s.inv.prism) return { t: "Grab the Great Prism from Gleam's crate", o: g.prop('stash') };
    if (!s.f.gleamFreed) return s.f.gleamStuck ? { t: "Gleam's boots froze to the ice! Melt him free", o: g.rival } : { t: 'Find Gleam', o: g.rival };
    return { t: 'Fix the shields at the ship, then launch!', o: g.ship };
  },
  log: (s, g) => [
    s.f.melt_pebble && ['Pebble found', true],
    (s.inv.prism && s.inv.emitter) && [`Optional: snowpearls for a proper fix ${Math.min(3, s.inv.pearl)}/3`, s.inv.pearl >= 3],
    s.f.lamp && ['Optional: 2 cocoa for life support', s.inv.cocoa >= 2],
  ],
  journal: [
    { id: 'j_call', kind: 'lumen', by: 'bix', title: 'The call, louder', text: "Out here, Lumen's distress call is louder. It's coming from beyond the storms.", when: s => !!s.f.introDone },
    { id: 'j_granny', kind: 'lumen', by: 'granny', title: 'Granny Floe remembers', text: "Lumen came through on a sled pulled by forty stars. Didn't stop for cocoa. Rude.", when: s => !!s.f.metGranny },
    { id: 'j_mitt', kind: 'lumen', by: 'mitt', title: 'Mitt keeps a tab', text: 'Lumen ordered one cocoa, extra marshmallow, and never paid. Or was that you?', when: s => !!s.f.saw_mitt },
    { id: 'j_kids', kind: 'lumen', by: 'pippip', title: 'The kids know best', text: 'Lumen is a SNOWMAN. A huge one. With a carrot. Everybody knows that.', when: s => !!(s.f.saw_pippip || s.f.saw_slush) },
    { id: 'j_brr', kind: 'lumen', by: 'brr', title: 'Brr has doubts', text: "Brr has never seen Lumen. He's never seen a warm day either. Both are rumours, he says.", when: s => !!s.f.brr },
    { id: 'j_gleam', kind: 'lumen', by: 'gleam', title: 'Gleam wants the medal', text: "Mission control promised Gleam Lumen's medal. They had it engraved before anyone was rescued.", when: s => !!s.f.gleamKind },
    { id: 'j_drill', kind: 'clue', by: 'granny', title: 'The drill', text: "A shiny stranger is drilling the comet for prisms. The cracks are creeping toward the Cathedral.", when: s => !!s.f.metGleam },
    { id: 'j_ice', kind: 'clue', by: 'bix', title: 'Ice and snow', text: 'Ice is slippery and crates slide on it until they hit something. Snow gives grip and stops crates.', when: s => !!s.f.introDone },
    { id: 'j_lamp', kind: 'clue', by: 'granny', title: 'The Heat Lamp', text: `Granny's old lamp melts ice blocks, frozen crates, frozen bells and frozen friends. Press F or WARM, or E next to the frozen thing.`, when: s => !!s.f.lamp },
    { id: 'j_lullaby', kind: 'clue', by: 'bix', title: 'The comet lullaby', text: 'Start in the MIDDLE, sink down LOW, then fly up HIGH.', when: s => !!s.f.read_lullaby },
    { id: 'j_pedestal', kind: 'clue', by: 'bix', title: 'The prism is gone', text: "Gleam took the Great Prism to his drill camp. He left a calling card. Of course he did.", when: s => !!s.f.saw_pedestal },
    { id: 'j_thin', kind: 'clue', by: 'brr', title: 'Thin ice', text: "Don't dawdle on thin ice. Floe to floe, quick feet. The white snow islands are safe. Hopping lands with a thud.", when: s => !!s.f.brr },
  ],
  barks: {
    granny: ['Mind the cracks, dear.', 'Cocoa fixes most things.', 'Pebble? Pebble!'],
    mitt: ['Hot cocoa! Hot cocoa!', 'Snowpearls, fresh frozen!', 'Extra marshmallow? Always.'],
    brr: ['Brr.', 'Nothing bites out here. Not even the cold. Well, the cold does.'],
    pippip: ['Bubble-head!', 'Wheee! Belly slide!', 'Is your head a fishbowl?'],
    slush: ['Race you!', 'Did you see the snowman? LUMEN?', 'I can slide farther than you!'],
  },
  talk: {
    granny(s, g) {
      if (!s.f.metGranny) {
        const famous = g.totalRep() >= 3;
        return [
          famous ? "A sky-visitor! Wait... the Star Post radio told us about you. You switched off the Junk King's beacon on Verdalis!" : 'Oh my stars, a sky-visitor! You skidded in like a penguin on a tea tray.',
          "I'm Granny Floe, keeper of the Cathedral bells. Come in out of the cold. Well. Less cold.",
          { w: g.ai, t: 'Have you heard of Captain Lumen? We followed their distress call.' },
          'Lumen! Came through on a sled pulled by forty stars. Never stopped for cocoa. Rude.',
          'But listen, dear. Something is wrong. The comet keeps shaking, and cracks are creeping toward our home.',
          { t: 'The ground rumbles. Somebody is coming...', f: () => {
            s.f.metGranny = true;
            const r = g.rival, c = g.point('cathedral'); r.x = c.x + 230; r.y = c.y - 40; r.mode = 'home'; r.face = -1; g.sfx('quest'); g.burst(r, '#ffd84d', 20);
            g.say(g.rival, [
              'Behold! Commander Gleam, Hero-in-Waiting of mission control!',
              { w: g.ai, t: 'Oh no. I know those boots.' },
              "YOU. The understudy. The pilot whose name mysteriously ended up on MY form.",
              "I'm here for aurora prisms. Storm-proof shields for my ship, then I rescue Lumen and collect my medal. Engraved. Already.",
              { w: g.npc('granny'), t: 'Your drill is cracking our home, young man!' },
              "Cracks are just... very small canyons. Now if you'll excuse me, my Polish-bots are waiting. Toodle-oo!",
              { w: g.ai, t: "He's going back to his drill camp, north-east. Inside an ice gorge. Of course it's a gorge.", f: () => { s.f.metGleam = true; g.rival.mode = 'retreat'; } }]);
          } }];
      }
      if (!s.f.lamp) return [
        'That pompous... ooh. My scarf is shaking with rage.',
        'Two things are frozen that should not be. My grandchick Pebble went exploring by the icebergs, south-east, and froze solid. Explorers!',
        "And the cold snaps from that drill froze our bells. The bells call every Nook in off the ice when it cracks.",
        { t: 'Take my old Heat Lamp. Melt Pebble free, then warm the bells and ring them. The lullaby sheet is by the tower.', f: () => { s.f.lamp = true; g.grantGadget('heatlamp'); } },
        { w: g.ai, t: `A Heat Lamp! Point it at frozen things and press ${isTouch ? 'WARM' : 'F'}. Or walk up to them and press E. Cosy AND useful.` }];
      if (!s.f.melt_pebble) return ['Pebble is somewhere by the icebergs, south-east. Please hurry, dear.'];
      if (!s.f.bellsRung) return ["Pebble! Oh, you're safe! Now the bells, dear. Start in the middle, then... oh, read the sheet by the tower. My memory is like a snowflake."];
      if (!s.f.saw_pedestal) return ['The Great Prism is in the Aurora Fields, north-west, past the Rink. Crates on the Rink only stop when they bump into something.'];
      if (!s.inv.emitter) return ['Gleam took our prism?! That pompous man!', 'For your emitter, ask Brr by the lake. He knows every crack on this comet.'];
      if (!s.f.drillOff) return ["Gleam's drill camp is north-east, inside the ice gorge. Those Polish-bots see everything in front of them. Stay behind them."];
      if (!s.f.gleamFreed) return ['Is that Gleam, frozen to the ice? Oh, the poor pompous dear. Melt him out, would you?'];
      return [pick(['The cracks have stopped. The bells are ringing. You did that, dear.', "Off you go to the stars. Pebble will miss you. She'll pretend she won't."])];
    },
    mitt(s, g) {
      const krax = g.saga('kraxFriend') ? ' Oh, and a Junk King mailed us a spoon. With a "sorry" note. Friend of yours?' : '';
      if (!s.f.saw_mitt) return ["Mitt's Hot Cocoa! Lumen ordered one here once. Extra marshmallow. Never paid. Or was that you?" + krax, ...g.shop(g.npc('mitt'), 'Cocoa warms the tummy, snowpearls tune the shields. What will it be?')];
      return g.shop(g.npc('mitt'), pick(['Back for more?', 'Cocoa? Snowpearls? Both?']));
    },
    brr(s, g) {
      if (!s.f.brr) return [
        "Brr. Another sky-thing. No, I'm not fishing. There's nothing to catch. I just like the hole.",
        { w: g.ai, t: 'We need a shield emitter. Granny said you know every crack on this comet.' },
        'Hrm. There is an old Star Post wreck on the lake island, east. Fell in years ago. Might be an emitter in it.',
        { t: 'But the lake is thin ice. Stand still out there and you go SPLOSH. Floe to floe, quick feet. The white snow islands are safe.', f: () => { s.f.brr = true; } },
        'Captain Lumen? Never seen them. Never seen a warm day either. Both are rumours.'];
      if (!s.inv.emitter) return [pick(['Floe to floe. Quick feet. Brr.', "Hopping lands with a thud. Thin ice doesn't like thuds.", 'That chick of yours is light as snow. Follow her.'])];
      return [pick(['You crossed the lake? Hrm. Not bad. For a sky-thing.', 'Brr.'])];
    },
    pippip: s => [!s.f.saw_pippip ? 'Captain Lumen is a SNOWMAN. A huge one. With a carrot. Everybody knows that.' : pick(["Granny's lullaby goes MIDDLE first. I always sing it wrong on purpose.", 'Wheee! Ice is the best!', 'Gleam polished my head. I did not ask.'])],
    slush: s => [!s.f.saw_slush ? 'Lumen? Lumen is a snowman! Pip-Pip saw him. Probably.' : pick(['Crates on the Rink slide forever! Until they go BONK.', 'Race you! ...Later. I am resting.', "The bells go dong-DONG-ding. Or ding-dong-DONG? Granny knows."])],
    gleam(s, g) {
      if (s.f.gleamFreed) return [pick(s.f.gleamKind ? ['Fly safe, understudy. Not too safe. I want to win fairly.', 'My boots and I are grateful. Mostly my boots.'] : ['Hmph. Sensible boots. The nerve.', 'Go away, understudy. I am polishing.'])];
      if (s.inv.prism && !s.f.chase) { s.f.gleamStuck = true; g.rival.mode = 'stuck'; return ['Hff... I gave up chasing you... and now my boots are frozen to the ice!', { w: g.ai, t: 'Melt him free? He IS very annoying. But still.' }]; }
      if (s.f.drillOff) return ['You turned off my drill! I am NOT talking to you. ...The prism is in my crate, by the way. NOT that you should take it.'];
      return [pick(['Shoo, understudy. Heroes at work.', "Mind the carpet. It's dry-clean only.", 'My Polish-bots see everything in front of them. Everything!'])];
    },
    lullaby: () => [{ t: 'A lullaby sheet, in careful Nook handwriting:' }, { t: '"Hush now, little comet, ring the bells to sleep: start in the MIDDLE, sink down LOW, then fly up HIGH and keep."' }, { t: 'Middle, low, high. Even I could ring that. If I had arms.' }],
    belltower: s => [s.f.bellsRung ? 'The bell tower hums. Every Nook on the comet heard those bells.' : 'An ice tower with three bells. The cold snaps from the drill froze them solid.'],
    rinksign: () => ['"THE RINK. Crates slide until they go BONK. Heavy plates need crates. No belly-sliding after cocoa."', 'Shove a crate along a straight line and it slides till it hits a boulder. Plan the bonk!'],
    s_rink1: () => ['An ice boulder. Sliding crates stop when they bonk into it.'], s_rink2: () => ['An ice boulder. A good crate-stopper.'], s_rink3: () => ['An ice boulder. Crates bonk here.'],
    pedestal: () => ['The Great Prism\'s pedestal. Empty. Just a ring of melted frost where it sat.', "Someone's footprints... very shiny footprints. Gleam took it!"],
    prismglow: () => ['Aurora crystals, glowing in the comet\'s tail. Too small for shields, but very pretty.'],
    gnote: () => [{ t: 'A gold-edged calling card:' }, { t: '"Borrowed: one (1) Great Prism, for heroic purposes. Regards, Commander Gleam, Hero-in-Waiting."' }, { t: '"Borrowed". Uh-huh. His drill camp is north-east.' }],
    wreck: () => ['An old Star Post ship, frozen into the island. "PROPERTY OF THE STAR POST", like the satellite on Verdalis.', 'They really lose a lot of ships, the Star Post.'],
    drill: s => [s.f.drillOff ? 'The drill is quiet. The cracks have stopped growing.' : "Gleam's drill, chewing into the comet. Its off-switch is nearby... frozen, probably on purpose."],
    gship: () => ["Gleam's ship. Spotless. It even has a little gold trim. My trim is scorch marks."],
    stash: s => [s.f.drillOff ? (s.inv.prism ? 'Empty, apart from a can of boot polish.' : 'The lock clicked open when the drill stopped. Grab the prism!') : "Gleam's crate. The lock is wired to the drill. While the drill runs, it stays locked."],
  },
  ending: { title: 'The comet sings again!', rivalCameo: true,
    rivalShout: s => s.f.gleamKind ? 'Race you to the storms, understudy!' : "This isn't over, understudy!",
    rivalMiss: s => s.f.gleamKind ? '...Nice launch. For an understudy.' : 'My CARPET! You scorched my carpet!',
    lines: s => [`${heroName()} rang the Cathedral bells, stopped Gleam's drill`, s.f.gleamKind ? 'and even got a "thank you" out of Commander Gleam.' : 'and left Frostbite with shields that sneeze.', "Beyond the storms, Captain Lumen's call is still blinking..."] },
});

// Dev mode: jump to the start of each chapter (dev.js applies presets 1..N in order).
SW.devPresets.frostbite = [
  { title: 'Ch.2 The Frozen Bells', f: { introDone: true, metGranny: true, metGleam: true }, rival: 'home', at: 'cathedral' },
  { title: 'Ch.3 The Rink', f: { lamp: true, melt_pebble: true, read_lullaby: true, bellsRung: true, melt_b_low: true, melt_b_mid: true, melt_b_high: true }, gadgets: ['heatlamp', 'hopboots'], companion: 'pal', at: 'rinkS' },
  { title: 'Ch.4 The Frozen Lake', f: { melt_c_rinkA: true, melt_c_rinkB: true, open_g_fields: true, saw_pedestal: true, read_gnote: true }, at: { at: 'shore', dx: -40 } },
  { title: 'Ch.5 Stop the Drill', inv: { emitter: 1 }, f: { brr: true, melt_ib_emitter: true }, at: { at: 'camp', r: 380, toward: 'cathedral' } },
  { title: 'Ready to launch', inv: { prism: 1 }, f: { melt_sw_drill: true, drillOff: true, got_stash: true, gleamStuck: true, melt_gleam: true, gleamFreed: true, gleamKind: true }, rival: 'home', at: { at: 'ship', dx: 120, dy: 120 } },
];
}
