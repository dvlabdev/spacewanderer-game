'use strict';
// =====================================================================
//  EPISODE 1 - VERDALIS: "The Shipwreck of Verdalis"
//  A planet = data (layout, characters, items) + small story scripts
//  (talk, goals, chapters). Scripts receive (s, g):
//    s = this planet's saved state: s.inv (items), s.f (story flags)
//    g = the game API (give, take, has, say, toast, setRival, ...)
//  See docs/ADDING_A_PLANET.md.
// =====================================================================

// ---------------------------------------------------------------- planet-only art
SW.art.hut = { k: .9, colY: .3, colors: ['#f7c873', '#f59ad8', '#8fd3ff', '#b6e27a'], draw(d) {
  const { x, y, r } = d; shadow(x, y + 4, r * 1.15);
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.bezierCurveTo(x - r, y - r * 1.5, x + r, y - r * 1.5, x + r, y); ctx.closePath(); fs(d.c);
  ctx.beginPath(); ctx.moveTo(x - r * .85, y - r * .62); ctx.quadraticCurveTo(x, y - r * 1.75, x + r * .85, y - r * .62); ctx.quadraticCurveTo(x, y - r * .85, x - r * .85, y - r * .62); fs('#e5a04f');
  circ(x, y - r * 1.2, r * .12); fs('#ffd84d');
  ctx.beginPath(); ctx.moveTo(x - r * .25, y); ctx.lineTo(x - r * .25, y - r * .42); ctx.arc(x, y - r * .42, r * .25, Math.PI, 0); ctx.lineTo(x + r * .25, y); fs('#5b3b6b');
  circ(x + r * .58, y - r * .42, r * .13); fs('#ffe9a3');
} };
SW.art.stall = { k: .6, draw(d) {
  const { x, y } = d; shadow(x, y + 4, 66);
  rr(x - 58, y - 78, 8, 78, 3); fs('#a0673f'); rr(x + 50, y - 78, 8, 78, 3); fs('#a0673f');
  rr(x - 64, y - 32, 128, 32, 6); fs('#c98a4b');
  ctx.beginPath(); ctx.moveTo(x - 64, y - 16); ctx.lineTo(x + 64, y - 16); ctx.stroke();
  for (let i = 0; i < 6; i++) { const ax = x - 68 + i * 22.6; ctx.beginPath(); ctx.moveTo(ax, y - 100); ctx.lineTo(ax + 22.6, y - 100); ctx.lineTo(ax + 22.6, y - 82); ctx.arc(ax + 11.3, y - 82, 11.3, 0, Math.PI); ctx.closePath(); fs(i % 2 ? '#fff4e0' : '#ff6b6b'); }
  rr(x - 48, y - 46, 22, 14, 3); fs('#7fd3ff'); rr(x + 22, y - 48, 24, 16, 3); fs('#b6e27a');
  shard(x - 8, y - 32, 5, 18, -.2, '#ff7ad9'); shard(x + 4, y - 32, 4, 14, .2, '#7de3f4');
} };
SW.art.tent = { k: .8, draw(d) {
  const { x, y, r } = d; shadow(x, y + 4, r * 1.2);
  ctx.beginPath(); ctx.moveTo(x - r * 1.1, y); ctx.lineTo(x, y - r * 1.5); ctx.lineTo(x + r * 1.1, y); ctx.closePath(); fs('#a58c6a');
  ctx.beginPath(); ctx.moveTo(x - r * .35, y); ctx.lineTo(x, y - r * .9); ctx.lineTo(x + r * .35, y); ctx.closePath(); fs('#4a3a5c');
  rr(x - r * .8, y - r * .5, r * .3, r * .25, 3); fs('#c7cbd6'); rr(x + r * .45, y - r * .7, r * .25, r * .3, 3); fs('#7a9a55');
  ctx.beginPath(); ctx.moveTo(x, y - r * 1.5); ctx.lineTo(x, y - r * 2.1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - r * 2.1); ctx.lineTo(x + 24 + Math.sin(T * 4) * 3, y - r * 2); ctx.lineTo(x, y - r * 1.85); ctx.closePath(); fs('#ff5d5d');
} };
SW.art.junk = { k: .8, draw(d) {
  const { x, y, r } = d; shadow(x, y + 2, r * 1.1);
  rr(x - r, y - r * .7, r * .9, r * .7, 3); fs('#8b90a8');
  circ(x + r * .4, y - r * .45, r * .45); fs('#5b5670'); circ(x + r * .4, y - r * .45, r * .15); fs('#c7cbd6');
  rr(x - r * .6, y - r * 1.2, r * .8, r * .5, 3); fs('#ff9f43');
  ctx.beginPath(); ctx.moveTo(x - r * .2, y - r * 1.2); ctx.lineTo(x + r * .3, y - r * 1.6); ctx.lineWidth = 5; ctx.stroke(); ctx.lineWidth = 3;
} };
SW.art.claw = { draw(c) {
  const b = bob(c.x, 2); shadow(c.x, c.y + 2, 18);
  ctx.save(); ctx.translate(c.x, c.y - 14 + b); ctx.rotate(.3);
  ctx.fillStyle = 'rgba(255,93,93,.25)'; circ(0, 0, 24); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, 12, Math.PI * .1, Math.PI * .9, true); ctx.lineWidth = 11; ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = '#ff5d5d'; ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
  sparkle(12, -12);
  ctx.restore();
} };
SW.art.beacon = { draw(o) { // o.on set by state()
  const { x, y } = o, on = o.on;
  shadow(x, y + 2, 40);
  rr(x - 30, y - 26, 60, 26, 6); fs('#6d6780');
  ctx.beginPath(); ctx.moveTo(x - 14, y - 26); ctx.lineTo(x - 6, y - 140); ctx.lineTo(x + 6, y - 140); ctx.lineTo(x + 14, y - 26); ctx.closePath(); fs('#8b90a8');
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - 12 + i * 2, y - 40 - i * 25); ctx.lineTo(x + 12 - i * 2, y - 40 - i * 25); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(x, y - 148, 30, 12, 0, 0, Math.PI); ctx.closePath(); fs('#c7cbd6');
  circ(x, y - 160, 9); fs(on ? (Math.sin(T * 8) > 0 ? '#ff5d5d' : '#ff9f9f') : '#555');
  if (on) { ctx.strokeStyle = 'rgba(255,93,93,.6)'; for (let i = 0; i < 3; i++) { const k = (T * .8 + i / 3) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(x, y - 170 - k * 120, 20 + k * 60, 6 + k * 18, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; ctx.strokeStyle = OL; }
  ctx.fillStyle = '#ffd84d'; font(16); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('K', x, y - 12);
} };
SW.art.totem = { draw(d) { // the Blib village totem (landmark)
  const { x, y } = d; shadow(x, y + 2, 26);
  for (let i = 0; i < 3; i++) { const cy = y - 22 - i * 34, c = ['#7fc6ff', '#ffb347', '#9be15d'][i]; ell(x, cy, 20, 18); fs(c); ell(x, cy - 3, 7, 7); fs('#fff'); ctx.fillStyle = OL; circ(x, cy - 3, 3); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(x - 6, y - 118); ctx.quadraticCurveTo(x - 14, y - 136, x - 18, y - 142); ctx.moveTo(x + 6, y - 118); ctx.quadraticCurveTo(x + 14, y - 136, x + 18, y - 142); ctx.stroke(); circ(x - 18, y - 144, 5); fs('#fff59d'); circ(x + 18, y - 144, 5); fs('#fff59d');
} };
SW.art.satellite = { draw(d) { // an old wreck: an earlier victim of Krax's beacon (landmark)
  const { x, y } = d; shadow(x, y + 4, 50); ctx.fillStyle = '#b98f5e'; ell(x, y + 2, 46, 14); ctx.fill();
  ctx.save(); ctx.translate(x, y - 20); ctx.rotate(-.4);
  rr(-60, -8, 40, 22, 3); fs('#5ec8ff'); rr(20, -8, 40, 22, 3); fs('#5ec8ff'); ctx.beginPath(); ctx.moveTo(-40, -8); ctx.lineTo(-40, 14); ctx.moveTo(40, -8); ctx.lineTo(40, 14); ctx.stroke();
  rr(-20, -18, 40, 40, 8); fs('#c7cbd6'); circ(0, -26, 12); fs('#e8e8f0'); ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(10, -44); ctx.stroke(); circ(10, -46, 3); fs('#ff5d5d');
  ctx.restore(); if (Math.random() < .02) burst(x + R(-30, 30), y - 30, '#ffd84d', 3, 80);
} };
SW.art.bigcrystal = { draw(d) { // a giant crystal you can see from far away (landmark)
  const { x, y } = d; shadow(x, y + 4, 60); const g = .5 + Math.sin(T * 1.5) * .5;
  ctx.globalAlpha = .18 + g * .12; ctx.fillStyle = '#ff9ae6'; circ(x, y - 120, 90); ctx.fill(); ctx.globalAlpha = 1;
  shard(x - 34, y, 18, 110, -.3, '#b79cff'); shard(x + 34, y, 16, 100, .3, '#7de3f4'); shard(x, y + 4, 30, 230, 0, '#f59ad8');
  ctx.fillStyle = '#fff'; star(x - 6, y - 200, 6 + g * 6);
} };

// Blib accessories (used by look.acc)
SW.acc.elder = {
  back(b) { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(30, -62); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#a0673f'; ctx.stroke(); ctx.strokeStyle = OL; circ(30, -66, 7); fs('#7ff5ff'); ctx.fillStyle = 'rgba(127,245,255,.3)'; circ(30, -66, 13 + Math.sin(T * 3) * 2); ctx.fill(); },
  front(b) { ctx.beginPath(); ctx.moveTo(-12, -19 - b); ctx.quadraticCurveTo(-8, 2 - b, 0, 6 - b); ctx.quadraticCurveTo(8, 2 - b, 12, -19 - b); ctx.quadraticCurveTo(0, -14 - b, -12, -19 - b); fs('#f4f5fb'); ell(-6, -42 - b, 5, 2.5); fs('#f4f5fb'); ell(6, -42 - b, 5, 2.5); fs('#f4f5fb'); },
};
SW.acc.trader = { noAntennae: true,
  front(b, w) { ctx.beginPath(); ctx.moveTo(-10, -45 - b); ctx.lineTo(-8, -60 - b); ctx.lineTo(8, -60 - b); ctx.lineTo(10, -45 - b); ctx.closePath(); fs('#d64545'); ctx.beginPath(); ctx.moveTo(0, -60 - b); ctx.quadraticCurveTo(10 + w, -62 - b, 12 + w, -50 - b); ctx.stroke(); circ(12 + w, -49 - b, 3); fs('#ffd84d'); ctx.beginPath(); ctx.moveTo(-6, -11 - b); ctx.quadraticCurveTo(0, -6 - b, 6, -11 - b); ctx.strokeStyle = '#ffd84d'; ctx.stroke(); ctx.strokeStyle = OL; },
};
SW.acc.farmer = { front(b) { ell(0, -46 - b, 25, 6); fs('#f2d06b'); ctx.beginPath(); ctx.ellipse(0, -47 - b, 13, 10, 0, Math.PI, 0); ctx.closePath(); fs('#f2d06b'); ctx.fillStyle = '#ff6b6b'; ctx.fillRect(-12, -51 - b, 24, 4); } };
SW.acc.goggles = { front(b) { ctx.beginPath(); ctx.moveTo(-21, -44 - b); ctx.lineTo(21, -44 - b); ctx.lineWidth = 5; ctx.stroke(); ctx.lineWidth = 3; circ(-8, -45 - b, 6); fs('#8fd8ff'); circ(8, -45 - b, 6); fs('#8fd8ff'); } };

// Krax the Junk King (the rival's look)
SW.looks.junkking = (k, x, y, sc = 1) => {
  const t = T, mv = k.moving, sleep = k.mode === 'sleep', z = k.z || 0;
  const b = sleep ? Math.sin(t * 1.5) * 1.5 : Math.abs(Math.sin(t * (mv ? 10 : 2))) * (mv ? 4 : 2);
  ctx.save(); ctx.translate(x, y); ctx.scale(sc * (k.face || 1), sc); ctx.lineWidth = 3;
  shadow(0, 1, 26);
  ctx.translate(0, -z - 8 - Math.sin(t * 4) * 2);
  ctx.fillStyle = 'rgba(127,245,255,.35)'; ell(0, 4, 22, 6); ctx.fill();
  rr(-26, -8, 52, 10, 5); fs('#8b90a8');
  rr(-12, -26, 8, 20, 3); fs('#6f8a45'); rr(4, -26, 8, 20, 3); fs('#6f8a45');
  ctx.beginPath(); ctx.moveTo(-14, -24 - b); ctx.bezierCurveTo(-26, -40 - b, -18, -66 - b, 0, -66 - b); ctx.bezierCurveTo(18, -66 - b, 26, -40 - b, 14, -24 - b); ctx.closePath(); fs('#8fae5b');
  rr(-10, -46 - b, 20, 16, 4); fs('#a0673f'); ctx.fillStyle = '#ffd84d'; font(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('K', 0, -37 - b);
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(14, -52 - b); ctx.lineTo(30, -40 - b); ctx.stroke(); ctx.lineWidth = 3;
  ctx.save(); ctx.translate(33, -38 - b); ctx.rotate(sleep ? .3 : Math.sin(t * 6) * .3);
  ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI * .1, Math.PI * .9, true); ctx.lineWidth = 9; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = '#ff5d5d'; ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(-14, -52 - b); ctx.quadraticCurveTo(-28, -40 - b, -24, -28 - b); ctx.lineWidth = 5; ctx.stroke(); ctx.lineWidth = 3;
  ell(0, -80 - b, 19, 16); fs('#8fae5b');
  ctx.beginPath(); ctx.moveTo(-12, -74 - b); ctx.quadraticCurveTo(0, -62 - b, 12, -74 - b); ctx.closePath(); fs('#fff');
  ctx.beginPath(); for (let i = -8; i <= 8; i += 4) { ctx.moveTo(i, -73 - b); ctx.lineTo(i, -68 - b); } ctx.lineWidth = 1.5; ctx.stroke(); ctx.lineWidth = 3;
  if (sleep) { ctx.beginPath(); ctx.arc(2, -84 - b, 6, .2, Math.PI - .2); ctx.stroke(); }
  else { ell(2, -85 - b, 8, 7); fs('#ffe066'); ctx.fillStyle = OL; circ(4, -84 - b, 3); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -95 - b); ctx.lineTo(12, -91 - b); ctx.lineWidth = 4; ctx.stroke(); ctx.lineWidth = 3; }
  ctx.beginPath(); ctx.moveTo(-14, -92 - b); ctx.lineTo(-15, -106 - b); ctx.lineTo(-8, -99 - b); ctx.lineTo(-2, -110 - b); ctx.lineTo(4, -99 - b); ctx.lineTo(11, -106 - b); ctx.lineTo(13, -92 - b); ctx.closePath(); fs('#ffd84d');
  circ(-2, -97 - b, 2.5); fs('#ff5d5d');
  ctx.restore();
  if (sleep && sc === 1) { ctx.globalAlpha = .5 + Math.sin(T * 2) * .4; outlined('z', x + 22, y - 110 - (T * 12 % 20), 14, '#fff', 'center'); outlined('Z', x + 34, y - 128 - (T * 12 % 20), 18, '#fff', 'center'); ctx.globalAlpha = 1; }
};

// ---------------------------------------------------------------- the planet
{ // block scope keeps this planet's constants private
const FUEL = 60;
SW.planet({
  id: 'verdalis', name: 'Verdalis', title: 'The Shipwreck of Verdalis',
  seed: 7, size: { w: 3000, h: 2200 },
  globe: ['#7fcf6a', '#5cbf8a', '#5cc8e8', '#e7cdf0'],

  // ---- layout
  points: {
    crash: { x: 520, y: 1650 }, village: { x: 1550, y: 1000 }, lake: { x: 760, y: 640 }, forest: { x: 2480, y: 560 },
    crystal: { x: 2300, y: 1620 }, nibSpot: { x: 2780, y: 330 }, grob: { x: 1050, y: 800 }, shore: { x: 1020, y: 830 },
    camp: { x: 2620, y: 1820 }, grove: { x: 2480, y: 560 }, groveGate: { x: 2299, y: 646 }, garden: { x: 1300, y: 470 },
  },
  base: { ground: '#9bd56b', ground2: '#a6db74', outside: '#3f8f5c', tuft: '#6fb04f', flowers: .3,
    scatter: [['tree', .3, 28, 40], ['rock', .1, 12, 24], ['mush', .03, 16, 22]], border: 'tree' },
  regions: [
    { id: 'forest', at: 'forest', r: 650, ground: '#6fbf8a', edge: '#62b07f', spread: 470, blobs: 16, tuft: '#4c9c6c', flowers: .15, border: 'mush',
      scatter: [['mush', .62, 26, 42], ['tree', .23, 28, 38], ['rock', .08, 12, 22]], colors: { tree: ['#3c9a7a', '#2f8f78'] } },
    { id: 'crystal', at: 'crystal', r: 580, ground: '#e7cdf0', edge: '#d6b2e4', spread: 420, blobs: 16, tuft: '#c9a2d8', flowers: .15, border: 'spire',
      scatter: [['spire', .4, 20, 34], ['rock', .22, 14, 26]] },
  ],
  paths: [['crash', 'village', -120], ['village', 'shore', 60], ['village', 'groveGate', -80], ['village', 'crystal', 90]],
  plazas: [{ at: 'village', r: 165 }],
  water: [{ at: 'lake', blobs: [[0, 0, 200], [170, -30, 150], [-170, 50, 140], [70, 130, 120], [-60, -130, 130], [-230, -80, 100]], pads: [[-140, -80], [120, 60], [-60, 120], [-200, 50]] }],
  chasms: [{ id: 'gorge', at: 'camp', r: 290, floor: '#cdbb9a', entry: 'crystal' }],
  clear: [['crash', 330], ['village', 300], ['grob', 130], ['nibSpot', 90], ['grove', 360], ['garden', 220], [{ x: 1150, y: 300 }, 110], [{ x: 2130, y: 1880 }, 110]],
  // fenced areas; each gap is closed by a 'gate' prop (below)
  fences: [{ id: 'grove', at: 'grove', r: 150, gate: 'village' }, { id: 'vault', at: { at: 'camp', dx: 150, dy: 40 }, r: 62, gate: 'camp', gap: 60 }, { id: 'garden', at: 'garden', r: 85, gate: 'grob' }],
  decor: [
    { type: 'hut', at: 'village', ring: { r: 250, angles: [70, 108, 236, 266, 298] }, r: 55 },
    { type: 'stall', pos: { x: 1720, y: 1030 }, r: 50 },
    { type: 'tent', pos: { at: 'camp', dx: -30, dy: 222 }, r: 50 },
    ...[[.6, 225], [-1.2, 230], [2.65, 225], [-.3, 230], [4.6, 225]].map(([a, r]) => ({ type: 'junk', pos: { at: 'camp', r, a }, r: [22, 30] })),
  ],
  ambient: [{ type: 'fireflies', at: 'forest', n: 30, spread: 500 }, { type: 'butterflies', at: 'village', n: 8, spread: 380 }, { type: 'butterflies', at: 'crash', n: 5, spread: 300 }],
  mapLabels: [['Berry grove', { at: 'grove', dy: -170 }], ['Crash site', { at: 'crash', dy: 90 }], ['Blib village', { at: 'village', dy: 180 }], ['Lake', 'lake'], ['Mushroom forest', 'forest'], ['Crystal fields', 'crystal'], ["Krax's camp", 'camp']],
  paintGround(vis) { // the crash crater and the scorch trail
    const c = at('crash'); if (!vis({ x: c.x, y: c.y, r: 500 })) return;
    ctx.fillStyle = '#c29c68'; ell(c.x + 20, c.y + 5, 150, 60); ctx.fill();
    ctx.fillStyle = '#a98353'; ell(c.x + 20, c.y + 5, 110, 40); ctx.fill();
    ctx.strokeStyle = '#b98f5e'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(c.x - 420, c.y - 320); ctx.lineTo(c.x - 80, c.y - 40); ctx.stroke();
    ctx.strokeStyle = OL; ctx.lineWidth = 3;
    const k = at('camp'); ctx.fillStyle = '#bba783'; for (let i = 0; i < 9; i++) { const a = i * 2.1, r = 60 + (i * 37) % 170; ell(k.x + Math.cos(a) * r, k.y + Math.sin(a) * r, 30, 14); ctx.fill(); }
  },

  // ---- items. money: currency; part: counts for the ship; icon/col: HUD look
  items: {
    // desc / bix: what the Backpack says about it, and what Bix thinks
    glims: { name: 'glims', icon: 'star', money: true },
    crystal: { name: 'crystal', icon: 'gem', col: '#ff9ae6', desc: 'A humming crystal from the fields in the south-east. Zib buys them for 8 glims each.', bix: 'It hums in B-flat. Rude.' },
    berry: { name: 'glowberry', icon: 'berry', col: '#7ff5ff', desc: 'A glowberry. Smells like thunder and candy. Pip wants five of them.', bix: "Don't eat it. Your helmet is closed. I checked." },
    scrap: { name: 'Hull plate', icon: 'plate', part: true, desc: 'A piece of the ship\'s hull, a little bent from the crash.', bix: "Please hold it gently. That's my elbow." },
    fuel: { name: 'Fuel Cell', icon: 'fuel', part: true, desc: 'A Fuel Cell from Zib. Only slightly used. By a volcano.', bix: 'Ooh, that tingles. Good tingles.' },
    coil: { name: 'Thruster Coil', icon: 'coil', part: true, desc: "Pip's humming coil. It hums when it's angry, and it bites.", bix: 'It bit me too. And I am a SHIP.' },
    chip: { name: 'Nav Chip', icon: 'chip', part: true, desc: 'The Nav Chip. It tells the ship where "away" is.', bix: 'With this I can find Captain Lumen. And the snack aisle.' },
    claw: { name: 'Magnet claw', icon: 'claw', key: true, desc: 'A giant magnet claw, stamped with a big K. Found next to the wreck.', bix: 'Evidence! I feel like a detective. A crashed one.' },
  },
  hud: ['glims', 'crystal', 'berry'],
  pickups: [
    { id: 'scrap', look: 'plate', item: 'scrap', n: 3, near: 'crash', rad: 300, min: 170, label: s => `Hull plate ${s.inv.scrap}/3`,
      onPick: (s, g) => { if (s.inv.scrap === 3) g.toast('All hull plates found!'); } },
    { id: 'bush', look: 'berrybush', item: 'berry', n: 4, near: 'grove', rad: 95, stays: true, c: '#7ff5ff' },
    { id: 'bush', look: 'berrybush', item: 'berry', n: 4, near: 'forest', rad: 520, min: 380, stays: true, c: '#7ff5ff' },
    { id: 'glim', look: 'glim', item: 'glims', n: 30, alongPaths: true, c: '#ffd84d', label: () => '+1 ✦' },
    { id: 'crystal', look: 'gem', item: 'crystal', n: 7, near: 'crystal', rad: 420, min: 40, c: '#ff7ad9' },
    { id: 'claw', look: 'claw', item: 'claw', n: 1, near: 'crash', rad: 260, min: 150, c: '#ff5d5d', label: () => 'A magnet claw?!',
      onPick: (s, g) => { s.f.claw = true; g.say(g.ai, ["Wait. That's not one of my parts. It's a giant magnet claw, stamped with a big K.", 'So we didn\'t just crash. Something PULLED us out of the sky. Who would do that?']); } },
  ],
  digs: [{ x: 1150, y: 1500 }, { x: 2050, y: 400 }, { x: 1900, y: 1300 }, { x: 400, y: 1100 }, { x: 2150, y: 900 }],
  ship: { pos: 'crash', ang: 1.25, parts: { scrap: 3, fuel: 1, coil: 1, chip: 1 },
    canLaunch: s => s.f.beaconOff ? null : "If we take off now, that beacon will yank us right back down. Shut it off first, {name}. I believe in you. Statistically.",
    ready: 'Hull plates, Fuel Cell, Thruster Coil, Nav Chip... all aboard! Shall we fix me up?',
    // what the ship AI says while installing the parts (the last chip unlocks a memory)
    launchTalk: (s, g) => [
      { w: g.ai, t: SW.shipSystems.report() + (SW.shipSystems.level('engine') < 2 ? ' Coil: still bitey.' : ' Coil: purring.') },
      { w: g.ai, t: 'Oh. OH. A memory file just unlocked!', f: () => g.memory('verdalis') },
      { w: g.ai, t: 'Launch day, back home. Mission control had picked a pilot for me. Very serious. Very shiny boots.' },
      { w: g.ai, t: "I... changed the name on the form to yours, {name}. I can't remember why yet. But I'm glad I did." },
      { w: g.ai, t: "Captain Lumen's call is still out there, past the rings. Let's go find them." },
    ],
    launchLine: 'Engines on! Hold on to your helmet!',
    memory: { title: 'Launch day', text: 'Mission control picked a pilot with very shiny boots. Bix changed the name on the form to yours. Why? That part is still a hole.' } },
  // ---- ship systems repaired here (see src/engine/ship.js). A patch needs the parts; a proper fix also costs the extras.
  repairs: {
    hull: { parts: { scrap: 3 }, fix: { crystal: 2 },
      patchText: "Three plates and a lot of hope. It whistles. I've named the whistle Gerald.",
      fixText: 'Crystal-glazed seams! Tough as a Blib grandma. Gerald has moved out.' },
    engine: { parts: { coil: 1, fuel: 1 }, fix: { berry: 3 },
      patchText: 'Coil in, Fuel Cell in. It hiccups, but it goes!',
      fixText: 'Glowberry juice on the coil! It stopped biting and started purring.' },
    nav: { parts: { chip: 1 }, fix: { glims: 10 },
      patchText: "Nav Chip in. Every planet is now 'probably to the left'.",
      fixText: 'Deluxe star maps, ten glims. Yes, even space has subscriptions. Worth it!' },
  },

  // ---- characters
  npcs: [
    { id: 'moru', name: 'Elder Moru', pos: { x: 1550, y: 960 }, look: { col: '#7fc6ff', acc: 'elder' } },
    { id: 'zib', name: 'Zib the Trader', pos: { x: 1720, y: 1062 }, look: { col: '#ffb347', acc: 'trader' },
      shop: { sells: { fuel: { price: FUEL } }, buys: { crystal: { price: 8 }, berry: { price: 3, keep: s => s.f.pip === 2 ? 0 : 5 } },
        poor: "That's {price} glims, friend. You've got {have}. Crystals from the south-east fields buy glims!",
        sold: 'One Fuel Cell! Only slightly used. By a volcano.', bought: 'Ooh, shiny! Pleasure doing business.' } },
    { id: 'pip', name: 'Pip', pos: { x: 1400, y: 1090 }, look: { col: '#9be15d', acc: 'farmer' } },
    { id: 'grob', name: 'Grob', pos: 'grob', look: { col: '#c39bff', acc: 'goggles' } },
    { id: 'tika', name: 'Tika', pos: { x: 1480, y: 1150 }, look: { col: '#ff8fb1', kid: true }, wander: { at: 'village', r: 180 } },
    { id: 'bo', name: 'Bo', pos: { x: 1640, y: 880 }, look: { col: '#ffe066', kid: true }, wander: { at: 'village', r: 180 } },
  ],
  companion: { id: 'nib', name: 'Nibbles', style: 'fluff', look: { col: '#ff9f43' }, pos: 'nibSpot', mode: 'lost', digs: 8,
    onTouch(s, g, c) {
      if (s.f.grob === 1) { g.setCompanion('follow'); g.sfx('squeak'); g.toast('Nibbles is following you!'); g.bubble(c, 'Squeak!'); }
      else { g.sfx('squeak'); g.bubble(c, 'Squeak? (a lost fluffball...)'); }
    } },
  rival: { id: 'krax', name: 'Krax the Junk King', style: 'junkking', home: { at: 'camp', dx: -140, dy: 160 }, mode: 'sleep', tag: '#c6ff7a',
    chase: { speed: 185, penalty: 5, timeout: 50, caughtText: 'Krax shook {n} glims out of you!',
      safe: [{ at: 'village', r: 260, why: 'blibs' }, { at: 'crash', r: 200, why: 'ship', when: s => s.inv.chip > 0 }],
      onEnd(why, s, g) {
        s.f.chase = false;
        g.bubble(g.rival, why === 'blibs' ? "Bah! Too many Blibs! This isn't over, sky-rat!" : why === 'ship' ? 'Get away from that ship... hff... hff...' : 'Hff... hff... you win... this time!', '#eaffd0');
        g.toast(why === 'blibs' ? 'The Blibs chased Krax away!' : 'Krax gave up the chase!'); g.sfx('quest');
      } } },
  patrols: [{ around: 'camp', r: 95, speed: .85, a: 0, cone: 105, spread: .42 }, { around: 'camp', r: 160, speed: -.55, a: 2.5, cone: 105, spread: .42 }],
  patrolsOff: s => !!s.f.beaconOff,
  patrolToss: { at: 'camp', r: 340, toward: 'crystal' },
  spottedText: 'ZAP! A drone tossed you out of the camp!',
  onSpotted: s => { s.f.seq_beacon = ''; },
  props: [
    { id: 'note', kind: 'note', name: "Krax's note", pos: { at: 'camp', r: 215, toward: 'crystal' } },
    { id: 'beacon', kind: 'beacon', name: 'Grabber Beacon', pos: 'camp', solid: 26, reach: 75, state: (s, o) => { o.on = !s.f.beaconOff; } },
    { id: 'sw_p', kind: 'switch', group: 'beacon', k: 'p', c: '#ff7ad9', name: 'Pink switch', pos: { at: 'camp', dx: -52, dy: 34 } },
    { id: 'sw_b', kind: 'switch', group: 'beacon', k: 'b', c: '#5ec8ff', name: 'Blue switch', pos: { at: 'camp', dx: 0, dy: 58 } },
    { id: 'sw_y', kind: 'switch', group: 'beacon', k: 'y', c: '#ffd84d', name: 'Yellow switch', pos: { at: 'camp', dx: 52, dy: 34 } },
    { id: 'stash', kind: 'chest', name: "Krax's stash", pos: { at: 'camp', dx: 78, dy: -40 }, opens: s => !!s.f.beaconOff, gives: 'chip' },
    // berry grove: push the crate onto the plate
    { id: 'g_grove', kind: 'gate', fence: 'grove', name: 'Old Blib gate', plates: ['p_grove'], opened: 'The old Blib gate creaks open!', ex: "An old Blib gate, stuck shut. There's a stone plate on the ground nearby... something heavy might open it." },
    { id: 'p_grove', kind: 'plate', name: 'Stone plate', pos: { x: 2290, y: 745 } },
    { id: 'c_grove', kind: 'crate', name: 'Crate', pos: { x: 2175, y: 600 } },
    // Krax's vault (optional): a crate on one plate, Nibbles on the other
    { id: 'g_vault', kind: 'gate', fence: 'vault', name: "Krax's vault", plates: ['p_v1', 'p_v2'], opened: "Krax's vault is open!", ex: 'Krax\'s vault. Two plates, two heavy things. A crate... and something fluffy?' },
    { id: 'p_v1', kind: 'plate', name: 'Vault plate', pos: { at: 'camp', dx: 40, dy: 150 } },
    { id: 'p_v2', kind: 'plate', name: 'Vault plate', pos: { at: 'camp', dx: 150, dy: 150 } },
    { id: 'c_vault', kind: 'crate', name: 'Crate', pos: { at: 'camp', dx: -50, dy: 120 } },
    { id: 'hoard', kind: 'search', art: 'junk', name: "Krax's hoard", pos: { at: 'camp', dx: 160, dy: 50 }, gives: { glims: 20, crystal: 2 }, found: 'Twenty glims and two crystals, all stolen from crashed ships. Finders keepers, Krax.' },
    // camp cover: crates block searchlights, tall grass hides you
    { id: 'c_cov1', kind: 'crate', name: 'Crate', pos: { at: 'camp', dx: -120, dy: -40 } },
    { id: 'c_cov2', kind: 'crate', name: 'Crate', pos: { at: 'camp', dx: 10, dy: -135 } },
    { id: 'grass1', kind: 'cover', pos: { at: 'camp', dx: -150, dy: 60 } },
    { id: 'grass2', kind: 'cover', pos: { at: 'camp', dx: -70, dy: -150 } },
    { id: 'grass3', kind: 'cover', pos: { at: 'camp', dx: 135, dy: -95 } },
    // Grob's old garden (optional): Nibbles sits on the plate
    { id: 'g_garden', kind: 'gate', fence: 'garden', name: "Grob's garden gate", plates: ['p_garden'], opened: "Grob's garden is open!", ex: "Grob's old garden. The gate plate is small... about Nibbles-sized." },
    { id: 'p_garden', kind: 'plate', name: 'Garden plate', pos: { x: 1175, y: 610 } },
    { id: 'tackle', kind: 'search', art: 'log', name: "Grob's tackle box", pos: { at: 'garden', dx: 10, dy: 10 }, gives: { glims: 15, crystal: 1 }, found: "Grob's lost tackle box! Fifteen glims and a crystal. He'd want you to have them. Probably." },
    // things to rummage through
    { id: 'log1', kind: 'search', art: 'log', name: 'Hollow log', pos: { x: 1150, y: 1360 }, gives: { glims: 6 }, found: 'Six glims! Somebody hid their savings in a log.' },
    { id: 'log2', kind: 'search', art: 'log', name: 'Hollow log', pos: { x: 700, y: 1150 }, gives: { glims: 3, crystal: 1 } },
    { id: 'junk1', kind: 'search', art: 'junk', name: 'Junk pile', pos: { at: 'camp', dx: -215, dy: 95 }, gives: { glims: 6 } },
    { id: 'junk2', kind: 'search', art: 'junk', name: 'Ship debris', pos: { x: 300, y: 1830 }, gives: { glims: 5 }, found: 'Bits of my snack cabinet... and five glims of space change.' },
    // landmarks you can see from afar and examine
    { id: 'totem', kind: 'sign', art: 'totem', name: 'Blib totem', pos: { x: 1320, y: 860 }, solid: 18 },
    { id: 'satellite', kind: 'sign', art: 'satellite', name: 'Old wreck', pos: { x: 1150, y: 300 }, solid: 34 },
    { id: 'bigcrystal', kind: 'sign', art: 'bigcrystal', name: 'Giant crystal', pos: { x: 2130, y: 1880 }, solid: 30 },
    // launch pads: fast travel once found
    { id: 'pad_crash', kind: 'pad', name: 'Launch pad: Crash site', pos: { at: 'crash', dx: 170, dy: 130 } },
    { id: 'pad_village', kind: 'pad', name: 'Launch pad: Village', pos: { at: 'village', dx: 0, dy: 125 } },
    { id: 'pad_lake', kind: 'pad', name: 'Launch pad: Lake', pos: { x: 1130, y: 900 } },
    { id: 'pad_forest', kind: 'pad', name: 'Launch pad: Forest', pos: { x: 2150, y: 760 } },
    { id: 'pad_crystal', kind: 'pad', name: 'Launch pad: Crystal fields', pos: { at: 'crystal', dx: -70, dy: 70 } },
  ],
  puzzles: {
    beacon: { code: 'ypb', solved: s => !!s.f.beaconOff,
      onSolve(s, g) {
        s.f.beaconOff = true; g.sfx('boom'); g.shake(16); g.toast('The Grabber Beacon is down!'); g.rep(2, 'stopped the beacon');
        setTimeout(() => {
          g.setRival('awake');
          g.say(g.rival, [{ w: g.ai, t: "{name}! The beacon was COPYING Captain Lumen's distress call to lure ships. The real call is still out there, far away!" }, 'HRRK?! WHO TOUCHED MY BEACON?!', "YOU! The sky-rat from my last catch! And you're after my... MY Nav Chip!",
            { t: 'Nobody steals from the Junk King! Come here!', f: () => { g.setRival('chase'); s.f.chase = true; g.sfx('nope'); g.toast('Krax is after you! Grab the chip and run!'); } }]);
        }, 900);
      } },
  },

  // ---- story
  // spoken by the ship AI (set by: 'self' for the hero instead)
  intro: { lines: [
    'Reboot complete! Hello, {name}. It is me, Bix, your ship. Well... most of your ship.',
    'We were following a distress call from Captain Lumen, the greatest hero in the galaxy. Then every engine died at once.',
    'As if something GRABBED us. Hull plates everywhere, fuel cell cracked, thruster coil fried, nav chip... missing.',
    'Also my memory has holes in it. Big ones. Like a cheese.',
    { t: 'So. Ready to be a hero?', o: [
      { t: 'Born ready.', tone: 'cheeky', f: () => ["That's the spirit! Mostly spirit. A little bit of helmet."] },
      { t: "Let's help whoever sent that call.", tone: 'kind', f: () => ["Aww. That's why I like you. I think. Memory holes, remember?"] }] },
  ] },
  chapters: [
    { title: 'Crash Landing', done: s => s.inv.scrap >= 3 && s.f.claw && s.f.metMoru },
    { title: 'Friends of Verdalis', done: s => !!s.f.boots },
    { title: 'The Junk King', done: s => s.f.beaconOff && s.inv.chip > 0 },
    { title: 'Escape from Verdalis', done: () => false },
  ],
  // The objective shown in the banner + arrow. First matching line wins.
  goals(s, g) {
    const npc = g.npc, inside = g.inside();
    if (s.f.chase) return { t: 'RUN! Krax is after you. Get back to the village!', o: g.point('village') };
    if (s.inv.scrap < 3) return { t: `Collect hull plates around the crash (${s.inv.scrap}/3)`, o: g.nearest('scrap') };
    if (!s.f.claw) return { t: 'Something else is glinting near the crash...', o: g.nearest('claw') };
    if (!s.f.metMoru) return { t: 'Look for locals: follow the path to the village', o: npc('moru') };
    if (!s.f.pip) return { t: 'Ask Pip about the Thruster Coil', o: npc('pip') };
    if (s.f.pip === 1 && s.inv.berry < 5 && !s.f.open_g_grove && !g.nearest('bush', b => !g.prop('g_grove') || Math.hypot(b.x - 2480, b.y - 560) > 200)) return { t: "Open the old Blib gate to the berry grove (something heavy on its plate?)", o: g.prop('p_grove') };
    if (s.f.pip === 1 && s.inv.berry < 5) return { t: `Pick glowberries in the mushroom forest (${s.inv.berry}/5)`, o: g.nearest('bush') };
    if (s.f.pip === 1) return { t: 'Bring the glowberries to Pip', o: npc('pip') };
    if (!s.f.grob) return { t: 'Ask Grob at the lake about the Nav Chip', o: npc('grob') };
    if (s.f.grob === 1 && g.companion.mode === 'lost') return { t: 'Find Nibbles deep in the mushroom forest', o: g.companion };
    if (s.f.grob === 1) return { t: 'Bring Nibbles home to Grob', o: npc('grob') };
    if (!s.inv.fuel) {
      if (s.inv.glims >= FUEL) return { t: `Buy a Fuel Cell from Zib (${FUEL} ✦)`, o: npc('zib') };
      if (s.inv.glims + s.inv.crystal * 8 >= FUEL) return { t: 'Sell your crystals to Zib', o: npc('zib') };
      return { t: `Mine crystals to afford the Fuel Cell (${s.inv.glims}/${FUEL} ✦)`, o: g.nearest('crystal') };
    }
    if (!s.f.beaconOff) {
      if (!inside) return { t: `Hop over the gorge into Krax's camp (${isTouch ? 'HOP button' : 'Space'})`, o: g.point({ at: 'camp', r: 335, toward: 'crystal' }) };
      if (!s.f.read_note) return { t: "Sneak past the drones. Read Krax's note first?", o: g.prop('note') };
      return { t: 'Shut down the beacon: press the 3 switches in the right order', o: g.prop('beacon') };
    }
    if (!s.inv.chip) return { t: "Grab your Nav Chip from Krax's stash!", o: g.prop('stash') };
    return { t: 'Everything is ready: return to your ship!', o: g.ship };
  },
  // Extra quest-log lines: [text, done]
  log: s => [
    [!s.f.claw ? 'Why did my ship fall?' : !s.f.metMoru ? 'Clue: a magnet claw marked K' : !s.f.beaconOff ? "Stop Krax's Grabber Beacon" : 'Beacon shut down!', !!s.f.beaconOff],
    s.f.pip && [s.f.pip === 2 ? "Pip's glowberries" : `Pip's glowberries ${Math.min(5, s.inv.berry)}/5`, s.f.pip === 2],
    s.f.grob && [s.f.grob === 2 ? 'Nibbles found (now your pal!)' : 'Find Nibbles', s.f.grob === 2],
    s.f.read_note && !s.f.beaconOff && ['Note: not blue first; pink right after yellow', false],
    s.f.read_g_vault && ["Optional: open Krax's vault", !!s.f.open_g_vault],
    s.f.grob === 2 && ["Optional: Grob's old garden", !!s.f.open_g_garden],
    s.f.beaconOff && ['Optional: talk to Krax', !!s.f.kraxFriend],
  ],
  // Journal entries unlock when `when` turns true. kind 'lumen' = the legend, anything else = clues & notes.
  // s.f.saw_<id> is set by the engine once you have talked to or examined that thing.
  journal: [
    { id: 'j_call', kind: 'lumen', by: 'bix', title: 'The distress call', text: 'Captain Lumen, "the greatest hero in the galaxy", sent a distress call. We followed it. Then something grabbed us.', when: s => !!s.f.introDone },
    { id: 'j_moru', kind: 'lumen', by: 'moru', title: 'Moru remembers', text: 'Lumen was three meters tall, sang to the mushrooms and wrestled a moon. Or a melon.', when: s => !!s.f.metMoru },
    { id: 'j_zib', kind: 'lumen', by: 'zib', title: 'Zib keeps a tab', text: 'Lumen still owes Zib forty glims.', when: s => !!s.f.zib },
    { id: 'j_tika', kind: 'lumen', by: 'tika', title: 'Tika knows best', text: 'Lumen is a FISH. A big shiny one. Everybody knows that.', when: s => !!s.f.saw_tika },
    { id: 'j_grob', kind: 'lumen', by: 'grob', title: 'Grob has doubts', text: 'Nobody has ever met Lumen, if you ask Grob.', when: s => !!s.f.lumen_grob },
    { id: 'j_krax', kind: 'lumen', by: 'krax', title: 'Krax borrowed it', text: 'Krax never met Lumen either. The call comes from far out past the rings. He just copied it.', when: s => !!s.f.lumen_krax },
    { id: 'j_claw', kind: 'clue', by: 'bix', title: 'A magnet claw', text: 'Found by the wreck, stamped with a K. We did not just crash. Something pulled us down.', when: s => !!s.f.claw },
    { id: 'j_krax0', kind: 'clue', by: 'moru', title: 'Krax the Junk King', text: 'Since Krax built his camp in the crystal fields, ships keep falling. He strips them for scrap.', when: s => !!s.f.metMoru },
    { id: 'j_sat', kind: 'clue', by: 'bix', title: 'The old wreck', text: 'An old Star Post satellite with the same round dents as us. Krax has done this before.', when: s => !!s.f.saw_satellite },
    { id: 'j_gate', kind: 'clue', by: 'pip', title: 'Blib gates', text: 'They open when something heavy sits on their stone plate.', when: s => !!s.f.pip },
    { id: 'j_drones', kind: 'clue', by: 'grob', title: "Krax's drones", text: 'Drones zap anyone in their lights. Slip past behind them, hide in tall grass or behind crates.', when: s => !!s.f.boots },
    { id: 'j_note', kind: 'clue', by: 'bix', title: "Krax's note", text: 'Never start with BLUE. PINK goes right after YELLOW. Wrong order = ZAP.', when: s => !!s.f.read_note },
    { id: 'j_beacon', kind: 'clue', by: 'bix', title: 'The beacon was a copy', text: "The Grabber Beacon copied Lumen's call to lure ships here. The real call is still out there.", when: s => !!s.f.beaconOff },
  ],
  // Short lines the locals say in a speech bubble when you walk past
  barks: {
    moru: ['Welcome, sky-visitor.', 'Mind the spotty mushrooms.', 'Patience grows the best berries.'],
    zib: ['Shiny stuff! Get your shiny stuff!', 'Crystals? I buy crystals!', 'Psst. Fuel Cells. Barely volcanic.'],
    pip: ['Hello, bubble-head!', 'Glowberries! Glowberries!'],
    grob: ['Hrmph.', "Fish aren't biting. Hrmph."],
    tika: ['Bubble-head!', 'Can I try your helmet?', 'Can you fly? Show me!'],
    bo: ['Luck or trouble?', 'Hi, hero!', 'I can hop too! Look! ...Almost.'],
  },
  talk: {
    moru(s, g) {
      if (!s.f.metMoru) return [
        'Bzzzt! A sky-visitor! You fell out of the clouds like a burning melon.',
        'I am Moru, elder of the Blibs. Welcome to Verdalis, Wanderer.',
        { w: g.ai, t: 'Hello! I am the helmet. Well, the ship, talking through the helmet. We need a Fuel Cell, a Thruster Coil and a Nav Chip. ' + (s.f.claw ? 'And something PULLED us down. {name} found a magnet claw stamped with a K.' : 'And something grabbed us out of the sky.') },
        'Your helmet talks! How fancy.',
        (s.f.claw ? 'A K? ' : 'Grabbed? ') + 'Krax! The Junk King. Since he built his camp in the crystal fields, sky-boats keep falling. He strips them for scrap.',
        { w: g.ai, t: 'One more thing: have you heard of Captain Lumen? We followed their distress call here.' },
        'Lumen! Lumen visited when I was a sprout. Three meters tall, sang to the mushrooms, wrestled a moon. Or was it a melon...',
        'You will need friends. Zib the trader sells Fuel Cells. Pip found a humming coil. Grumpy Grob by the lake knows Krax best.',
        { t: 'Take these 10 glims. Every hero starts poor.', f: () => { s.f.metMoru = true; g.give('glims', 10); } },
      ];
      if (s.f.beaconOff && !g.missing().length) return ['The beacon is silent and your sky-boat is whole! No more ships will fall on Verdalis.', 'Go, Wanderer, and become the hero the galaxy needs. The Blibs will sing about you. Badly, but loudly.'];
      if (s.f.kraxFriend && s.f.beaconOff) return ['Krax came by to say sorry! He brought back three spoons and a hat. Not our hat, but a nice hat.', g.missing().length ? `Now finish your sky-boat, {name}. Still missing ${listify(g.missing())}.` : 'Go, {name}. The Blibs will sing about you. Badly, but loudly.'];
      if (s.f.beaconOff) return ["The sky feels lighter already. You stopped Krax's beacon! Now finish your ship, Wanderer."];
      const m = listify(g.missing());
      return [pick([`Still missing ${m}? Heroes are built one bolt at a time.`, `You still need ${m}. The Blibs believe in you. Mostly.`])];
    },
    pip(s, g) {
      if (!s.f.pip) return [
        "Oh! Hello, bubble-head! I'm Pip. I grow the tastiest glowberries on Verdalis... well, I did.",
        'Glowberries grow in the mushroom forest up north-east, and the best ones in the old Blib grove. Its gate is stuck, though.',
      'Blib gates open when something heavy sits on their stone plate. I am not heavy. I tried.',
        { t: "Bring me 5 glowberries and I'll give you the shiny coil I found. It hums when it's angry!", o: [
          { t: "Deal! I'll get them.", tone: 'kind', f: () => { s.f.pip = 1; g.sfx('quest'); g.toast('New quest: Glowberries for Pip'); return ['Yay! Watch out for the spotty mushrooms. They look at you.']; } },
          { t: 'Berries for a biting coil? Bold trade.', tone: 'cheeky', f: () => { s.f.pip = 1; g.sfx('quest'); g.toast('New quest: Glowberries for Pip'); return ['Hee! The best trades are bold. And sticky.']; } },
          { t: 'Maybe later.', f: () => ["Okay! The berries aren't going anywhere. Probably."] }] }];
      if (s.f.pip === 1 && s.inv.berry < 5) return [`You have ${s.inv.berry} of 5 glowberries. The forest is north-east, past the big mushrooms!`];
      if (s.f.pip === 1) return ['Glowberries! They smell like thunder and candy!',
        { t: "A deal is a deal. Here's the coil. Careful, it bites.", f: () => { g.take('berry', 5); s.f.pip = 2; g.give('coil'); g.rep(1, 'helped Pip'); } }];
      return [pick(['My berry pie will be famous across the galaxy. Tell everyone!', "The coil hasn't bitten you yet? Lucky!"])];
    },
    grob(s, g) {
      if (!s.f.grob) return [
        'Hrmph. Another sky-thing. Let me guess: Krax pulled you down too.',
        'He stole my Nav Chip last week. Keeps it in his stash, next to that beacon of his.',
        "I'd go get it myself, but my Nibbles ran off into the mushroom forest and I can't leave the lake. He might come back.",
        { t: "Find Nibbles and I'll lend you my Hop-Boots. They're the only way across the gorge to Krax's camp.", o: [
          { t: "I'll find Nibbles!", f: () => { s.f.grob = 1; g.sfx('quest'); g.toast('New quest: Find Nibbles'); return ["He's orange, fluffy, and very rude. He hides deep in the forest, north-east."]; } },
          { t: "I'm busy.", f: () => ['Hrmph. Busy. Everyone is always busy.'] }] }];
      if (s.f.grob === 1 && g.companion.mode === 'lost') return ['Nibbles is somewhere deep in the mushroom forest, north-east. Hurry, he gets cranky when hungry.'];
      if (s.f.grob === 1) return ['NIBBLES! You found him!', '...He bit you? Good. That means he likes you.',
        { t: "Here are the Hop-Boots. Press SPACE (or HOP) near the gorge and you'll bounce right over.", f: () => { s.f.grob = 2; s.f.boots = true; g.setCompanion('pal'); g.grantGadget('hopboots'); g.rep(1, 'found Nibbles'); } },
        "Krax's drones zap anyone caught in their lights. Watch where they look and slip past behind them.",
        "And... Nibbles won't stop staring at you. Take him along. He sniffs out buried glims. Bring him back someday. Hrmph.",
        "If he likes you, ask him to SIT on a stone plate. He used to open my old garden gate that way. Lost my tackle box in there.",
        { w: g.ai, t: "Nibbles joined us! He'll dig up treasure when you walk near it. I'll try not to be jealous." }];
      if (!s.f.lumen_grob) { s.f.lumen_grob = true; return ["Captain Lumen? Never met 'em. Nobody has, if you ask me. Hrmph."]; }
      return [pick(["Did Nibbles bite you today? Then he's happy.", "Hrmph. Krax's beacon hums all night. Someone should switch it off. Someone like you."])];
    },
    zib(s, g) { const n = g.npc('zib'), hi = s.f.zib ? 'Back again! What will it be?' : (s.f.zib = true, "Zib's Shiny Stuff! I buy crystals, 8 glims each. I sell useful things. Mostly useful. And if you see Captain Lumen, tell them they still owe me forty glims!"); return g.shop(n, hi); },
    tika: s => [!s.f.saw_tika ? 'Captain Lumen? Lumen is a FISH. A big shiny one. Everybody knows that.' : pick(['Are you from the sky? Can you fly? Can I touch your bubble head?', 'Zib once sold me a rock. It was a normal rock.', 'Captain Lumen? Lumen is a FISH. A big shiny one. Everybody knows that.', s.f.beaconOff ? "You beat Krax! You're my hero now. Sorry, Bo." : "Krax has drones that see with lights. Lights can't see behind them, silly drones!"])],
    bo: () => [pick(['Moru says sky-visitors bring luck or trouble. Which one are you?', "When I grow up I'll be a hero too! Or a mushroom.", "Krax's beacon has three buttons. He forgets the order all the time, so he writes it down!", "Krax hides behind crates when he plays hide and seek with his drones. He always wins.", 'Launch pads hop you between places! The old Blibs built them. We forgot how. Oops.'])],
    krax(s, g) {
      if (g.rival.mode === 'sleep') return [{ w: g.ai, t: 'Krax is snoring on a pile of stolen ship parts. Let us NOT wake him.' }];
      if (s.f.kraxFriend) return [pick(["Practicing my sorry. Sorry. SORRY. Sowwy. Which one sounds best?", 'The Blibs gave me a pie. A PIE. Nobody ever gave me a pie.', "Off you go, sky-friend. Find that Lumen. Tell 'em the Junk King says hi."])];
      if (!s.f.beaconOff || s.f.kraxTalk) return [pick(['Bah. Go away, sky-rat. My next beacon will be BIGGER.', "This isn't over! ...Is that a Fuel Cell? Can I have it? No? Hmph."])];
      return ['YOU! You switched off my beacon! Do you know how lonely... I mean, how much JUNK I lose every day?!',
        { t: 'Hmph?', o: [
          { t: 'Why do you grab ships, Krax?', tone: 'kind', f: () => { s.f.kraxTalk = s.f.lumen_krax = true; return [
            '...Because nobody visits the Junk King. A ship falls, I get company. For a minute. Then they fix it and leave.',
            { w: g.ai, t: 'And the distress call? Captain Lumen?' },
            "Never met any Lumen. The call just came from out past the rings. I... borrowed it. It's a good call. Very sad. Ships love it.",
            { t: '...Do you think the Blibs would let me visit? If I gave their stuff back?', o: [
              { t: 'Give it back and say sorry. They will.', tone: 'kind', f: () => { s.f.kraxFriend = true; g.saga('kraxFriend', true); g.give('glims', 10); g.rep(2, 'befriended Krax'); return ['...Fine. FINE. I will bring back the spoons.', "Here, ten glims. For the... beacon thing. Don't make it weird."]; } },
              { t: 'Maybe start with a bath.', tone: 'cheeky', f: () => { s.f.kraxFriend = true; g.saga('kraxFriend', true); g.rep(1, 'befriended Krax'); return ['A BATH?! ...Hrmph. Maybe a small one.', "Fine. I'll go say sorry to the Blibs. Clean-ish."]; } }] }]; } },
          { t: 'Your beacon was junk, Junk King.', tone: 'cheeky', f: () => { s.f.kraxTalk = true; return ['JUNK?! It was ARTISANAL junk!', 'Hmph. Come back when you want to hear about it. I might tell you. Might not.']; } }] }];
    },
    totem: () => ['The Blib totem. Three Blibs stacked up: the forest one points north-east, the crystal one south-east, the lake one north-west.', 'Somebody has carved "KRAX GO HOME" on the back.'],
    satellite: s => ['An old satellite, half buried. A sticker says "PROPERTY OF THE STAR POST".', s.f.claw ? 'Same magnet-claw dents as me. Krax has been doing this for a long time.' : "It's covered in big round dents... like something grabbed it."],
    bigcrystal: s => ['A giant crystal, humming softly. You can see it from half the planet.', s.f.beaconOff ? 'It hums a happy tune now that the beacon is off.' : 'Its hum wobbles in time with a red light blinking further south-east.'],
    note: () => [{ t: 'A greasy note, in big angry letters:' }, { t: '"BEACON SHUTDOWN (only for emergencies, which there won\'t be): Never start with BLUE. PINK goes right after YELLOW. Wrong order = ZAP!  -K"' }, { t: "Never blue first, and pink right after yellow. You can work that out. I'd do it myself, but: no fingers." }],
    beacon: s => [s.f.beaconOff ? 'The Grabber Beacon is dark and silent. No more ships will fall here.' : 'A huge Grabber Beacon, humming and pointing at the sky. So THIS pulled us down! The three switches around it must shut it off.'],
    stash: (s, g) => [s.f.beaconOff ? (s.inv.chip ? 'Empty, apart from a sock. Ew.' : 'The lock is dead. Quick, grab the chip!') : 'A heavy chest stamped with a K. The lock glows red, powered by the beacon.'],
  },
  ending: { title: "The Wanderer's journey begins!", rivalCameo: true,
    rivalShout: s => s.f.kraxFriend ? 'WAIT! You forgot your sock!' : 'STOP! That ship is MINE!',
    rivalMiss: s => s.f.kraxFriend ? 'Come back soon, sky-friend!' : 'NOOOO! My best catch!',
    lines: s => [`${heroName()} shut down Krax's Grabber Beacon, fixed the ship`, s.f.kraxFriend ? 'and even taught the Junk King to say sorry.' : 'and left Verdalis as a hero of the Blibs.', "Somewhere past the rings, Captain Lumen's call is still blinking..."] },
});
}
