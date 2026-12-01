'use strict';
// =====================================================================
//  Drawing: primitives + shared art (scenery, pickups, props, characters)
//  Style rules: thick dark outline (OL), flat bright fills, one soft
//  highlight, a drop shadow ellipse, and a little bounce or sway.
// =====================================================================
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function fs(fill) { ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function ell(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); }
function shadow(x, y, rx) { ctx.fillStyle = 'rgba(35,25,60,.2)'; ell(x, y, rx, rx * .36); ctx.fill(); }
function puffy(cs, fill, lw = 6) { // union of circles with one shared outline
  ctx.lineWidth = lw; for (const c of cs) { circ(c[0], c[1], c[2]); ctx.stroke(); }
  ctx.fillStyle = fill; for (const c of cs) { circ(c[0], c[1], c[2]); ctx.fill(); } ctx.lineWidth = 3;
}
function star(x, y, s) { ctx.beginPath(); ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill(); }
function shard(x, y, w, h, a, c) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w, -h * .75); ctx.lineTo(0, -h); ctx.lineTo(w, -h * .75); ctx.lineTo(w, 0); ctx.closePath(); fs(c);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(-w * .6, -h * .1); ctx.lineTo(-w * .6, -h * .7); ctx.lineTo(-w * .1, -h * .86); ctx.lineTo(-w * .1, -h * .1); ctx.fill();
  ctx.restore();
}
function outlined(t, x, y, s, c, align = 'left') {
  font(s); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y); ctx.lineWidth = 3;
}
function panel(x, y, w, h, c = 'rgba(255,250,240,.93)') { ctx.lineWidth = 3; ctx.strokeStyle = OL; rr(x, y, w, h, 14); fs(c); }
function sparkle(x, y, seed = 0) { ctx.fillStyle = '#fff'; star(x, y, 2 + Math.abs(Math.sin(T * 4 + seed)) * 4); }
function bob(x, s = 3) { return Math.sin(T * 3 + x) * s; }

// ---------------------------------------------------------------- shared scenery
// Each art entry: draw(d) with d = {x, y, r, c (color)}, k = collider radius factor, colors = default palette.
SW.art.tree = { k: .45, colors: ['#4fb35e', '#5cc06a', '#43a85a'], draw(d) {
  const { x, y, r } = d, sw = Math.sin(T * 1.2 + x * .01) * 2;
  shadow(x, y + 2, r * .9);
  rr(x - r * .16, y - r * .95, r * .32, r * .97, 4); fs('#a0673f');
  puffy([[x + sw, y - r * 1.55, r * .72], [x - r * .55 + sw, y - r * 1.15, r * .55], [x + r * .55 + sw, y - r * 1.15, r * .55], [x + sw, y - r * 1.05, r * .6]], d.c);
  ctx.fillStyle = 'rgba(255,255,255,.28)'; circ(x - r * .25 + sw, y - r * 1.75, r * .26); ctx.fill(); circ(x + r * .4 + sw, y - r * 1.3, r * .13); ctx.fill();
} };
SW.art.mush = { k: .4, colors: ['#ff6fa3', '#b57cff', '#ff9f43', '#5ec8ff'], draw(d) {
  const { x, y, r } = d, s = 1 + Math.sin(T * 2 + x) * .03;
  shadow(x, y + 2, r * .8);
  rr(x - r * .22, y - r * 1.1, r * .44, r * 1.12, r * .2); fs('#fbeed5');
  ctx.beginPath(); ctx.ellipse(x, y - r * 1.1, r * s, r * .72 * s, 0, Math.PI, 0);
  ctx.quadraticCurveTo(x, y - r * .82, x - r * s, y - r * 1.1); ctx.closePath(); fs(d.c);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  circ(x - r * .42, y - r * 1.4, r * .14); ctx.fill(); circ(x + r * .15, y - r * 1.62, r * .11); ctx.fill(); circ(x + r * .55, y - r * 1.27, r * .1); ctx.fill();
} };
SW.art.rock = { k: .85, colors: ['#a9a3c2'], draw(d) {
  const { x, y, r } = d; shadow(x, y + 2, r * 1.05);
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.quadraticCurveTo(x - r * 1.05, y - r * .95, x - r * .15, y - r * 1.05);
  ctx.quadraticCurveTo(x + r * .95, y - r * 1.05, x + r, y - r * .05); ctx.quadraticCurveTo(x, y + r * .25, x - r, y); fs(d.c);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(x - r * .3, y - r * .7, r * .3, r * .16); ctx.fill();
} };
SW.art.spire = { k: .7, colors: ['#7de3f4', '#f59ad8', '#b79cff'], draw(d) {
  const { x, y, r } = d; shadow(x, y + 2, r * 1.1);
  shard(x - r * .5, y, r * .28, r * 1.6, -.35, d.c); shard(x + r * .5, y, r * .25, r * 1.4, .35, d.c); shard(x, y + 2, r * .36, r * 2.3, 0, d.c);
  const g = .5 + Math.sin(T * 2 + x) * .5; ctx.fillStyle = `rgba(255,255,255,${g * .8})`; star(x + r * .2, y - r * 2, 4 + g * 3);
} };

SW.art.post = { k: .9, draw(d) { const { x, y } = d; shadow(x, y + 2, 10); rr(x - 6, y - 34, 12, 34, 4); fs('#a58c6a'); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x - 4, y - 31, 3, 26); } };
SW.art.log = { draw(d) { // a hollow log (searchable)
  const { x, y } = d; shadow(x, y + 2, 34); rr(x - 34, y - 26, 62, 26, 12); fs('#a0673f'); ell(x + 28, y - 13, 10, 13); fs('#c98a4b'); ell(x + 28, y - 13, 5, 7); fs(d.n ? '#3a2a20' : '#5b4030');
  ctx.strokeStyle = '#7a4a2a'; ctx.beginPath(); ctx.moveTo(x - 22, y - 18); ctx.lineTo(x + 6, y - 18); ctx.moveTo(x - 14, y - 9); ctx.lineTo(x + 12, y - 9); ctx.stroke(); ctx.strokeStyle = OL;
  ctx.fillStyle = '#5cbf6a'; ell(x - 14, y - 27, 10, 4); ctx.fill();
} };
SW.art.glim = { draw(g) { const b = bob(g.x, 2); ctx.globalAlpha = .7 + Math.sin(T * 5 + g.x) * .3; icon('glims', g.x, g.y - 12 + b); ctx.globalAlpha = 1; } };

// ---------------------------------------------------------------- shared pickups (look names)
SW.art.plate = { draw(s) { // a hull plate / generic scrap part
  const b = bob(s.x, 2); shadow(s.x, s.y + 2, 18);
  ctx.save(); ctx.translate(s.x, s.y - 12 + b); ctx.rotate(s.a || 0);
  ctx.fillStyle = 'rgba(255,255,255,.3)'; circ(0, 0, 24); ctx.fill();
  rr(-16, -11, 32, 22, 4); fs('#c7cbd6'); ctx.fillStyle = '#ff8a3d'; ctx.fillRect(-14, -3, 28, 6);
  ctx.fillStyle = OL; for (const [bx, by] of [[-11, -7], [11, -7], [-11, 7], [11, 7]]) { circ(bx, by, 1.8); ctx.fill(); }
  ctx.restore();
} };
SW.art.gem = { draw(c) {
  const b = bob(c.x), col = c.c || '#ff7ad9'; shadow(c.x, c.y + 2, 10);
  ctx.save(); ctx.translate(c.x, c.y - 16 + b);
  ctx.globalAlpha = .25; ctx.fillStyle = col; circ(0, 0, 18); ctx.fill(); ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, -3); ctx.lineTo(0, 12); ctx.lineTo(-9, -3); ctx.closePath(); fs(col);
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(-4, -3); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
  sparkle(8, -12, c.y);
  ctx.restore();
} };
SW.art.berrybush = { k: 0, draw(b) { // a bush holding glowing berries until picked (b.n > 0)
  const { x, y } = b; shadow(x, y + 2, 26);
  puffy([[x - 12, y - 14, 14], [x + 12, y - 14, 14], [x, y - 24, 16]], '#3f9c63', 5);
  if (b.n > 0) {
    const g = .6 + Math.sin(T * 3 + x) * .4, col = b.c || '#7ff5ff';
    for (const [bx, by] of [[-10, -18], [8, -26], [12, -12], [-2, -10]]) {
      ctx.globalAlpha = .25 * g; ctx.fillStyle = col; circ(x + bx, y + by, 9); ctx.fill(); ctx.globalAlpha = 1;
      ctx.lineWidth = 2; circ(x + bx, y + by, 4.5); fs(col); ctx.lineWidth = 3;
    }
  }
} };
SW.art.dig = { draw(d) { // buried treasure: st 1 = being dug, 2 = revealed
  ctx.fillStyle = '#a98353'; ell(d.x, d.y, 18, 8); ctx.fill();
  if (d.st === 2) { icon('glims', d.x, d.y - 10 + Math.sin(T * 4) * 2); icon('glims', d.x + 9, d.y - 4); }
} };

// ---------------------------------------------------------------- shared props
SW.art.note = { draw(o) {
  const { x, y } = o; shadow(x, y + 2, 14); ctx.save(); ctx.translate(x, y - 6); ctx.rotate(-.15); rr(-13, -9, 26, 18, 2); fs('#fff8e1');
  ctx.strokeStyle = '#b0a3c9'; ctx.lineWidth = 2; for (let i = -4; i <= 4; i += 4) { ctx.beginPath(); ctx.moveTo(-8, i); ctx.lineTo(8, i); ctx.stroke(); }
  ctx.restore(); ctx.strokeStyle = OL; ctx.lineWidth = 3; if (!o.read) sparkle(x + 12, y - 22);
} };
SW.art.switch = { draw(o) { // o.c = color, o.lit = engine sets it
  const { x, y } = o;
  shadow(x, y + 2, 16); rr(x - 12, y - 22, 24, 22, 5); fs('#8b90a8');
  if (o.lit) { ctx.globalAlpha = .4; ctx.fillStyle = o.c; circ(x, y - 34, 18); ctx.fill(); ctx.globalAlpha = 1; }
  shard(x, y - 20, 7, 24, 0, o.lit ? o.c : shade(o.c, -.35));
} };
SW.art.chest = { draw(o) { // o.open, o.full = engine sets them
  const { x, y } = o; shadow(x, y + 2, 30);
  rr(x - 26, y - 30, 52, 30, 5); fs('#a0673f');
  if (o.open) { ctx.beginPath(); ctx.moveTo(x - 26, y - 30); ctx.lineTo(x - 22, y - 50); ctx.lineTo(x + 30, y - 50); ctx.lineTo(x + 26, y - 30); ctx.closePath(); fs('#8a5530'); if (o.full) { rr(x - 9, y - 40, 18, 12, 2); fs('#5be37a'); sparkle(x + 12, y - 46); } }
  else { rr(x - 28, y - 38, 56, 12, 5); fs('#8a5530'); }
  rr(x - 6, y - 24, 12, 12, 3); fs(o.open ? '#7dde7d' : '#ff5d5d');
} };

// ---------------------------------------------------------------- shared characters
// The player: a little astronaut. z lifts the body (hops) while the shadow stays on the ground.
SW.looks.astro = (e, x, y, sc = 1, o = {}) => {
  const walk = e.walk || 0, moving = e.moving, z = e.z || 0, face = e.face || 1;
  const s = moving ? Math.sin(walk) : 0, b = moving ? Math.abs(Math.cos(walk)) * 3 : Math.sin(T * 2.5) * 1.2;
  ctx.save(); ctx.translate(x, y); ctx.scale(face * sc, sc); ctx.lineWidth = 3;
  shadow(0, 1, 17 - z * .1); ctx.translate(0, -z);
  if (z > 0) { ctx.fillStyle = 'rgba(127,245,255,.6)'; ell(-5, 2, 6, 4); ctx.fill(); ell(6, 2, 6, 4); ctx.fill(); }
  rr(-10 - s * 5, -18, 9, 17, 4); fs('#d9dbe8');
  rr(-21, -47 - b, 12, 25, 4); fs('#9aa3c0');
  rr(-13, -45 - b, 26, 29, 10); fs('#f4f5fb');
  rr(-2, -37 - b, 11, 9, 2); fs('#5b6b9a');
  ctx.fillStyle = '#ff6b6b'; ctx.fillRect(0, -35 - b, 3, 3); ctx.fillStyle = '#7dff9a'; ctx.fillRect(5, -35 - b, 3, 3);
  rr(1 + s * 5, -18, 9, 17, 4); fs('#f4f5fb'); rr(s * 5, -7, 12, 7, 3); fs('#7a82a3');
  ctx.save(); ctx.translate(3, -39 - b); ctx.rotate(-s * .7); rr(-4, 0, 8, 17, 4); fs('#f4f5fb'); ctx.restore();
  ctx.beginPath(); ctx.moveTo(-6, -70 - b); ctx.lineTo(-9, -81 - b); ctx.stroke(); circ(-9, -83 - b, 3.5); fs('#ff6b6b');
  circ(0, -57 - b, 17); fs('#f4f5fb');
  ell(4, -57 - b, 11.5, 9.5); fs('#3b5fb0');
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ell(8, -61 - b, 4, 2.6); ctx.fill(); circ(1, -53 - b, 1.5); ctx.fill();
  ctx.restore();
};

// A "blib": round one-eyed local. look = { col, acc, kid }. Accessories come from SW.acc.
SW.looks.blib = (n, x, y, sc = 1, o = {}) => {
  const L = n.look, t = T + (n.ph || 0), mv = n.moving, b = Math.abs(Math.sin(t * (mv ? 9 : 2.2))) * (mv ? 6 : 2.5);
  const sq = 1 + Math.sin(t * (mv ? 18 : 4.4)) * .04, blink = (t % 3.7) < .13 ? .12 : 1, lookX = o.lookX || 0;
  if (L.kid) sc *= .72;
  const dk = L.dk || (L.dk = shade(L.col, -.3)), lt = L.lt || (L.lt = shade(L.col, .45));
  const acc = SW.acc[L.acc] || {}, w = Math.sin(t * 3) * 3;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.lineWidth = 3;
  shadow(0, 1, 20);
  acc.back && acc.back(b, w);
  ell(-9, -3, 7, 4); fs(dk); ell(9, -3, 7, 4); fs(dk);
  if (!acc.noAntennae) { ctx.beginPath(); ctx.moveTo(-7, -44 - b); ctx.quadraticCurveTo(-12, -56 - b, -14 + w, -62 - b); ctx.moveTo(7, -44 - b); ctx.quadraticCurveTo(12, -56 - b, 14 + w, -62 - b); ctx.stroke(); circ(-14 + w, -63 - b, 4); fs('#fff59d'); circ(14 + w, -63 - b, 4); fs('#fff59d'); }
  ell(0, -26 - b, 22 * sq, 23 / sq); fs(L.col);
  ctx.fillStyle = lt; ell(0, -17 - b, 13, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,150,.35)'; ell(-13, -22 - b, 4, 2.5); ctx.fill(); ell(13, -22 - b, 4, 2.5); ctx.fill();
  ell(0, -32 - b, 9.5, 9.5 * blink); fs('#fff');
  if (blink > .5) { ctx.fillStyle = OL; circ(lookX * 3.5, -31.5 - b, 4.3); ctx.fill(); ctx.fillStyle = '#fff'; circ(lookX * 3.5 + 1.6, -33.2 - b, 1.5); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, -20 - b, 5, .25, Math.PI - .25); ctx.stroke();
  acc.front && acc.front(b, w);
  ctx.restore();
};

// A fluffy critter (companions, pets). look = { col }
SW.looks.fluff = (e, x, y, sc = 1) => {
  const col = e.look.col, h = Math.abs(Math.sin(T * (e.moving ? 11 : 3))) * (e.moving ? 7 : 2);
  ctx.save(); ctx.translate(x, y); ctx.scale((e.face || 1) * sc, sc); shadow(0, 1, 12); ctx.translate(0, -h); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-12, -6); ctx.quadraticCurveTo(-24, -10, -22, -20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-9, -18); ctx.lineTo(-11, -32); ctx.lineTo(-2, -22); ctx.closePath(); fs(col);
  ctx.beginPath(); ctx.moveTo(9, -18); ctx.lineTo(11, -32); ctx.lineTo(2, -22); ctx.closePath(); fs(col);
  puffy([[0, -12, 12], [-7, -8, 7], [7, -8, 7], [0, -20, 6]], col, 5);
  ctx.fillStyle = shade(col, .5); ell(2, -7, 6, 4); ctx.fill();
  circ(-4, -14, 3.5); fs('#fff'); circ(5, -14, 3.5); fs('#fff');
  ctx.fillStyle = OL; circ(-3, -14, 1.7); ctx.fill(); circ(6, -14, 1.7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(2, -5); ctx.lineTo(4, -8); ctx.fill();
  ctx.restore();
};

// A hovering guard drone. Its searchlight cone is drawn on the ground by the engine.
SW.looks.drone = (d) => {
  const off = d.off, z = d.z + (off ? 0 : Math.sin(T * 5 + d.r) * 3);
  shadow(d.x, d.y, 12); ctx.save(); ctx.translate(d.x, d.y - z - 12);
  if (!off) { ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, -20); ctx.stroke(); const w = Math.cos(T * 40) * 16; ctx.beginPath(); ctx.moveTo(-w, -21); ctx.lineTo(w, -21); ctx.lineWidth = 4; ctx.stroke(); ctx.lineWidth = 3; }
  circ(0, 0, 13); fs('#8b90a8'); ctx.fillStyle = 'rgba(255,255,255,.4)'; ell(-4, -5, 5, 3); ctx.fill();
  circ((d.dx || 0) * 5, (d.dy || 0) * 3 + 1, 5.5); fs(off ? '#555' : d.alarm ? '#ff2b2b' : '#ff6b6b');
  if (off) outlined('x_x', 0, -2, 10, '#fff', 'center');
  ctx.restore();
};

// The player's ship. s = { x, y, ang, alt, fl (flame 0..1.3), wreck }
SW.looks.ship = (s) => {
  const { x, y } = s;
  if (s.alt < 60) shadow(x, y + 8, s.wreck ? 85 : 55 - s.alt * .5);
  if (s.wreck && s.landed) { ctx.fillStyle = '#b98f5e'; ell(x + 30, y + 6, 70, 18); ctx.fill(); }
  ctx.save(); ctx.translate(x, y - s.alt); ctx.rotate(s.ang); ctx.lineWidth = 3.5;
  if (s.fl > 0) {
    const f = s.fl * (1 + Math.sin(T * 40) * .15);
    ctx.beginPath(); ctx.moveTo(-18, 72); ctx.quadraticCurveTo(0, 72 + 110 * f, 18, 72); fs('#ff9f43');
    ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.moveTo(-9, 74); ctx.quadraticCurveTo(0, 74 + 60 * f, 9, 74); ctx.fill();
  }
  ctx.beginPath(); ctx.moveTo(-26, 18); ctx.lineTo(-54, 74); ctx.lineTo(-20, 62); ctx.closePath(); fs('#ff5d5d');
  ctx.beginPath(); ctx.moveTo(26, 18); ctx.lineTo(54, 74); ctx.lineTo(20, 62); ctx.closePath(); fs('#ff5d5d');
  rr(-17, 58, 34, 16, 4); fs('#8b90a8');
  const hull = () => { ctx.beginPath(); ctx.moveTo(0, -84); ctx.bezierCurveTo(50, -52, 42, 40, 26, 64); ctx.lineTo(-26, 64); ctx.bezierCurveTo(-42, 40, -50, -52, 0, -84); ctx.closePath(); };
  hull(); fs('#f4f5fb');
  ctx.save(); hull(); ctx.clip();
  ctx.fillStyle = '#ff5d5d'; ctx.fillRect(-60, -100, 120, 52); ctx.fillStyle = '#d9dbe8'; ctx.fillRect(10, -100, 50, 170);
  ctx.fillStyle = '#ff5d5d'; ctx.fillRect(-60, 32, 120, 9);
  ctx.restore();
  hull(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-36, -48); ctx.quadraticCurveTo(0, -40, 36, -48); ctx.stroke();
  ctx.lineWidth = 5; circ(0, -12, 15); fs('#7fd3ff'); ctx.lineWidth = 3.5;
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ell(-5, -17, 5, 3.5); ctx.fill();
  rr(-4, 28, 8, 44, 4); fs('#ff5d5d');
  if (s.wreck) {
    ctx.fillStyle = 'rgba(40,30,50,.35)'; ell(-14, 18, 13, 9); ctx.fill(); ell(16, -30, 9, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20, 4); ctx.lineTo(28, 12); ctx.lineTo(22, 18); ctx.lineTo(31, 26); ctx.stroke();
    ctx.save(); ctx.translate(-30, -5); ctx.rotate(.5 + Math.sin(T * 2) * .05); rr(-4, 0, 16, 24, 3); fs('#c7cbd6'); ctx.restore();
  }
  ctx.restore();
};

// Small HUD icons. Items name their icon in planet data: icon: 'star' | 'gem' | 'berry' | ...
function icon(k, x, y, col) {
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = 2; ctx.strokeStyle = OL;
  if (k === 'glims' || k === 'star') { ctx.fillStyle = col || '#ffd84d'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 9, a = i / 10 * TAU - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (k === 'gem') { ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, -2); ctx.lineTo(0, 9); ctx.lineTo(-6, -2); ctx.closePath(); fs(col || '#ff7ad9'); }
  else if (k === 'berry') { circ(0, 0, 6); fs(col || '#7ff5ff'); ctx.fillStyle = '#fff'; circ(-2, -2, 1.5); ctx.fill(); }
  else if (k === 'plate') { ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(6, -8); ctx.lineTo(8, 5); ctx.lineTo(-6, 8); ctx.closePath(); fs(col || '#c7cbd6'); ctx.fillStyle = OL; circ(-4, -3, 1.2); ctx.fill(); circ(4, 4, 1.2); ctx.fill(); }
  else if (k === 'fuel') { rr(-6, -7, 12, 16, 3); fs(col || '#9be15d'); rr(-3, -10, 6, 4, 1); fs('#8b90a8'); ctx.fillStyle = '#fff'; ctx.fillRect(-3, -2, 2, 7); }
  else if (k === 'coil') { ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i <= 16; i++) { const t = i / 16; ctx.lineTo(-8 + t * 16, Math.sin(t * TAU * 2) * 5); } ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = col || '#ff9f43'; ctx.stroke(); }
  else if (k === 'chip') { ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(-10, i * 4); ctx.lineTo(10, i * 4); ctx.moveTo(i * 4, -10); ctx.lineTo(i * 4, 10); } ctx.stroke(); rr(-6, -6, 12, 12, 2); fs(col || '#5ec8ff'); }
  else if (k === 'claw') { ctx.beginPath(); ctx.arc(0, 0, 6, Math.PI * .1, Math.PI * .9, true); ctx.lineWidth = 6; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = col || '#ff5d5d'; ctx.stroke(); }
  else if (k === 'boots') { ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(2, -9); ctx.lineTo(2, 1); ctx.lineTo(9, 3); ctx.lineTo(9, 7); ctx.lineTo(-6, 7); ctx.closePath(); fs(col || '#ffb347'); ctx.beginPath(); ctx.moveTo(-6, 9); ctx.quadraticCurveTo(1, 13, 9, 9); ctx.stroke(); }
  else if (k === 'lamp') { rr(-5, -2, 10, 10, 2); fs('#8b90a8'); ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(-4, -10); ctx.lineTo(4, -10); ctx.lineTo(8, -2); ctx.closePath(); fs(col || '#ff9f43'); ctx.fillStyle = '#fff3a0'; circ(0, -5, 2.5); ctx.fill(); }
  else if (k === 'prism') { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(8, 6); ctx.lineTo(-8, 6); ctx.closePath(); fs(col || '#c69bff'); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-3, 4); ctx.stroke(); }
  else if (k === 'emitter') { circ(0, 0, 8); fs('#8b90a8'); circ(0, 0, 4.5); fs(col || '#7ff5ff'); ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-11, 0); ctx.moveTo(8, 0); ctx.lineTo(11, 0); ctx.moveTo(0, -8); ctx.lineTo(0, -11); ctx.stroke(); }
  else if (k === 'pearl') { circ(0, 0, 6.5); fs(col || '#eaf6ff'); ctx.fillStyle = '#fff'; circ(-2, -2, 2); ctx.fill(); }
  else if (k === 'cocoa') { rr(-6, -5, 12, 12, 3); fs(col || '#c98a4b'); ctx.beginPath(); ctx.arc(7, 1, 3.5, -1.2, 1.2); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(-2, -8); ctx.quadraticCurveTo(-4, -11, -1, -13); ctx.moveTo(3, -8); ctx.quadraticCurveTo(1, -11, 4, -13); ctx.stroke(); }
  else { circ(0, 0, 7); fs(col || '#c7cbd6'); }
  ctx.restore(); ctx.lineWidth = 3;
}

// The ship AI's face: a little screen with a cheerful glow. sc = scale.
function drawAIFace(x, y, sc) {
  const w = 70 * sc, h = 52 * sc, blink = (T % 3.7) < .12;
  ctx.beginPath(); ctx.moveTo(x, y - h / 2 - 6 * sc); ctx.lineTo(x + 8 * sc, y - h / 2 - 20 * sc); ctx.stroke(); circ(x + 8 * sc, y - h / 2 - 22 * sc, 4 * sc); fs('#ffd84d');
  rr(x - w / 2, y - h / 2, w, h, 12 * sc); fs('#c7cbd6'); rr(x - w / 2 + 6 * sc, y - h / 2 + 6 * sc, w - 12 * sc, h - 12 * sc, 8 * sc); fs('#1f3b4d');
  ctx.fillStyle = '#7ff5ff';
  for (const ex of [-13, 13]) { if (blink) ctx.fillRect(x + ex * sc - 6 * sc, y - 6 * sc, 12 * sc, 3 * sc); else { ell(x + ex * sc, y - 5 * sc, 5 * sc, 7 * sc); ctx.fill(); } }
  ctx.strokeStyle = '#7ff5ff'; ctx.lineWidth = 3 * sc; ctx.beginPath(); ctx.arc(x, y + 4 * sc, 9 * sc, .3, Math.PI - .3); ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
}
