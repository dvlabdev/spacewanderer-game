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
SW.art.crater = { k: 0, draw() {} }; // painted by paintGround below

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
const FUEL = 50;
SW.planet({
  id: 'verdalis', name: 'Verdalis', title: 'The Shipwreck of Verdalis',
  seed: 7, size: { w: 3000, h: 2200 },
  globe: ['#7fcf6a', '#5cbf8a', '#5cc8e8', '#e7cdf0'],

  // ---- layout
  points: {
    crash: { x: 520, y: 1650 }, village: { x: 1550, y: 1000 }, lake: { x: 760, y: 640 }, forest: { x: 2480, y: 560 },
    crystal: { x: 2300, y: 1620 }, nibSpot: { x: 2780, y: 330 }, grob: { x: 1050, y: 800 }, shore: { x: 1020, y: 830 },
    camp: { x: 2620, y: 1820 },
  },
  base: { ground: '#9bd56b', ground2: '#a6db74', outside: '#3f8f5c', tuft: '#6fb04f', flowers: .3,
    scatter: [['tree', .3, 28, 40], ['rock', .1, 12, 24], ['mush', .03, 16, 22]], border: 'tree' },
  regions: [
    { id: 'forest', at: 'forest', r: 650, ground: '#6fbf8a', edge: '#62b07f', spread: 470, blobs: 16, tuft: '#4c9c6c', flowers: .15, border: 'mush',
      scatter: [['mush', .62, 26, 42], ['tree', .23, 28, 38], ['rock', .08, 12, 22]], colors: { tree: ['#3c9a7a', '#2f8f78'] } },
    { id: 'crystal', at: 'crystal', r: 580, ground: '#e7cdf0', edge: '#d6b2e4', spread: 420, blobs: 16, tuft: '#c9a2d8', flowers: .15, border: 'spire',
      scatter: [['spire', .4, 20, 34], ['rock', .22, 14, 26]] },
  ],
  paths: [['crash', 'village', -120], ['village', 'shore', 60], ['village', 'forest', -80], ['village', 'crystal', 90]],
  plazas: [{ at: 'village', r: 165 }],
  water: [{ at: 'lake', blobs: [[0, 0, 200], [170, -30, 150], [-170, 50, 140], [70, 130, 120], [-60, -130, 130], [-230, -80, 100]], pads: [[-140, -80], [120, 60], [-60, 120], [-200, 50]] }],
  chasms: [{ id: 'gorge', at: 'camp', r: 290, floor: '#cdbb9a', entry: 'crystal' }],
  clear: [['crash', 330], ['village', 300], ['grob', 130], ['nibSpot', 90]],
  decor: [
    { type: 'hut', at: 'village', ring: { r: 250, angles: [70, 108, 236, 266, 298] }, r: 55 },
    { type: 'stall', pos: { x: 1720, y: 1030 }, r: 50 },
    { type: 'tent', pos: { at: 'camp', dx: -30, dy: 222 }, r: 50 },
    ...[[.6, 225], [-1.2, 230], [2.65, 225], [-.3, 230], [4.6, 225]].map(([a, r]) => ({ type: 'junk', pos: { at: 'camp', r, a }, r: [22, 30] })),
  ],
  ambient: [{ type: 'fireflies', at: 'forest', n: 30, spread: 500 }],
  mapLabels: [['Crash site', { at: 'crash', dy: 90 }], ['Blib village', { at: 'village', dy: 180 }], ['Lake', 'lake'], ['Mushroom forest', 'forest'], ['Crystal fields', 'crystal'], ["Krax's camp", 'camp']],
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
    glims: { name: 'glims', icon: 'star', money: true },
    crystal: { name: 'crystal', icon: 'gem', col: '#ff9ae6' },
    berry: { name: 'glowberry', icon: 'berry', col: '#7ff5ff' },
    scrap: { name: 'Hull plate', part: true },
    fuel: { name: 'Fuel Cell', part: true },
    coil: { name: 'Thruster Coil', part: true },
    chip: { name: 'Nav Chip', part: true },
    claw: { name: 'Magnet claw', key: true },
  },
  hud: ['glims', 'crystal', 'berry'],
  pickups: [
    { id: 'scrap', look: 'plate', item: 'scrap', n: 3, near: 'crash', rad: 300, min: 170, label: s => `Hull plate ${s.inv.scrap}/3`,
      onPick: (s, g) => { if (s.inv.scrap === 3) g.toast('All hull plates found!'); } },
    { id: 'bush', look: 'berrybush', item: 'berry', n: 8, near: 'forest', rad: 480, min: 60, stays: true, c: '#7ff5ff' },
    { id: 'crystal', look: 'gem', item: 'crystal', n: 7, near: 'crystal', rad: 420, min: 40, c: '#ff7ad9' },
    { id: 'claw', look: 'claw', item: 'claw', n: 1, near: 'crash', rad: 260, min: 150, c: '#ff5d5d', label: () => 'A magnet claw?!',
      onPick: (s, g) => { s.f.claw = true; g.say(g.self, ["Wait. This isn't from my ship. It's a giant magnet claw, stamped with a big K.", 'So my ship didn\'t just crash. Something PULLED it out of the sky. Who would do that?']); } },
  ],
  digs: [{ x: 1150, y: 1500 }, { x: 2050, y: 400 }, { x: 1900, y: 1300 }, { x: 400, y: 1100 }, { x: 2150, y: 900 }],
  ship: { pos: 'crash', ang: 1.25, parts: { scrap: 3, fuel: 1, coil: 1, chip: 1 },
    canLaunch: s => s.f.beaconOff ? null : 'If I take off now, that beacon will just yank me down again. I have to shut it off first.',
    ready: 'Hull plates, Fuel Cell, Thruster Coil, Nav Chip... everything is here. Time to fix this bird!' },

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
      if (s.f.grob === 1) { g.setCompanion('follow'); g.sfx('squeak'); g.toast('Nibbles is following you!'); g.float('Squeak!', '#ffb347', c); }
      else { g.sfx('squeak'); g.float('Squeak? (a lost fluffball...)', '#ffb347', c); }
    } },
  rival: { id: 'krax', name: 'Krax the Junk King', style: 'junkking', home: { at: 'camp', dx: -140, dy: 160 }, mode: 'sleep', tag: '#c6ff7a',
    chase: { speed: 185, penalty: 5, timeout: 50, caughtText: 'Krax shook {n} glims out of you!',
      safe: [{ at: 'village', r: 260, why: 'blibs' }, { at: 'crash', r: 200, why: 'ship', when: s => s.inv.chip > 0 }],
      onEnd(why, s, g) {
        s.f.chase = false;
        g.float(why === 'blibs' ? "Bah! Too many Blibs! This isn't over, sky-rat!" : why === 'ship' ? 'Get away from that ship... hff... hff...' : 'Hff... hff... you win... this time!', '#c6ff7a', g.rival);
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
  ],
  puzzles: {
    beacon: { code: 'ypb', solved: s => !!s.f.beaconOff,
      onSolve(s, g) {
        s.f.beaconOff = true; g.sfx('boom'); g.shake(16); g.toast('The Grabber Beacon is down!'); g.rep(2, 'stopped the beacon');
        setTimeout(() => {
          g.setRival('awake');
          g.say(g.rival, ['HRRK?! WHO TOUCHED MY BEACON?!', "YOU! The sky-rat from my last catch! And you're after my... MY Nav Chip!",
            { t: 'Nobody steals from the Junk King! Come here!', f: () => { g.setRival('chase'); s.f.chase = true; g.sfx('nope'); g.toast('Krax is after you! Grab the chip and run!'); } }]);
        }, 900);
      } },
  },

  // ---- story
  intro: { lines: [
    'Ugh... my poor ship. Hull plates everywhere, the fuel cell cracked, the thruster coil fried, the nav chip toast.',
    'And the weirdest part: every engine died at once, as if something grabbed the ship and yanked it down.'] },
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
  ],
  talk: {
    moru(s, g) {
      if (!s.f.metMoru) return [
        'Bzzzt! A sky-visitor! You fell out of the clouds like a burning melon.',
        'I am Moru, elder of the Blibs. Welcome to Verdalis, Wanderer.',
        { w: g.self, t: 'My ship is wrecked. I need a Fuel Cell, a Thruster Coil and a Nav Chip. ' + (s.f.claw ? 'And something PULLED me down. I found this magnet claw stamped with a K.' : 'And my engines died all at once, like something grabbed me.') },
        (s.f.claw ? 'A K? ' : 'Grabbed? ') + 'Krax! The Junk King. Since he built his camp in the crystal fields, sky-boats keep falling. He strips them for scrap.',
        'You will need friends. Zib the trader sells Fuel Cells. Pip found a humming coil. Grumpy Grob by the lake knows Krax best.',
        { t: 'Take these 10 glims. Every hero starts poor.', f: () => { s.f.metMoru = true; g.give('glims', 10); } },
      ];
      if (s.f.beaconOff && !g.missing().length) return ['The beacon is silent and your sky-boat is whole! No more ships will fall on Verdalis.', 'Go, Wanderer, and become the hero the galaxy needs. The Blibs will sing about you. Badly, but loudly.'];
      if (s.f.beaconOff) return ["The sky feels lighter already. You stopped Krax's beacon! Now finish your ship, Wanderer."];
      const m = listify(g.missing());
      return [pick([`Still missing ${m}? Heroes are built one bolt at a time.`, `You still need ${m}. The Blibs believe in you. Mostly.`])];
    },
    pip(s, g) {
      if (!s.f.pip) return [
        "Oh! Hello, bubble-head! I'm Pip. I grow the tastiest glowberries on Verdalis... well, I did.",
        'Wild glowberries grow in the mushroom forest up north-east, but my legs are too short for the big mushrooms.',
        { t: "Bring me 5 glowberries and I'll give you the shiny coil I found. It hums when it's angry!", o: [
          { t: "Deal! I'll get them.", f: () => { s.f.pip = 1; g.sfx('quest'); g.toast('New quest: Glowberries for Pip'); return ['Yay! Watch out for the spotty mushrooms. They look at you.']; } },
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
        { w: g.self, t: "Nibbles joined you! He'll dig up treasure when you walk near it." }];
      return [pick(["Did Nibbles bite you today? Then he's happy.", "Hrmph. Krax's beacon hums all night. Someone should switch it off. Someone like you."])];
    },
    zib(s, g) { const n = g.npc('zib'), hi = s.f.zib ? 'Back again! What will it be?' : (s.f.zib = true, "Zib's Shiny Stuff! I buy crystals, 8 glims each. I sell useful things. Mostly useful."); return g.shop(n, hi); },
    tika: s => [pick(['Are you from the sky? Can you fly? Can I touch your bubble head?', 'Zib once sold me a rock. It was a normal rock.', s.f.beaconOff ? "You beat Krax! You're my hero now. Sorry, Bo." : "Krax has drones that see with lights. Lights can't see behind them, silly drones!"])],
    bo: () => [pick(['Moru says sky-visitors bring luck or trouble. Which one are you?', "When I grow up I'll be a hero too! Or a mushroom.", "Krax's beacon has three buttons. He forgets the order all the time, so he writes it down!"])],
    krax: (s, g) => g.rival.mode === 'sleep' ? [{ w: g.self, t: 'Krax is snoring on a pile of stolen ship parts. Better not wake him.' }]
      : [pick(['YOU! You switched off my beacon! Do you know how much junk I lose every day?!', 'Bah. Go away, sky-rat. My next beacon will be BIGGER.', "This isn't over! ...Is that a Fuel Cell? Can I have it? No? Hmph."])],
    note: () => [{ t: 'A greasy note, in big angry letters:' }, { t: '"BEACON SHUTDOWN (only for emergencies, which there won\'t be): Never start with BLUE. PINK goes right after YELLOW. Wrong order = ZAP!  -K"' }, { t: 'Never blue first, and pink right after yellow... I can work that out.' }],
    beacon: s => [s.f.beaconOff ? 'The Grabber Beacon is dark and silent. No more ships will fall here.' : 'A huge Grabber Beacon, humming and pointing at the sky. So THIS pulled my ship down! The three switches around it must shut it off.'],
    stash: (s, g) => [s.f.beaconOff ? (s.inv.chip ? 'Empty, apart from a sock. Ew.' : 'The lock is dead. Quick, grab the chip!') : 'A heavy chest stamped with a K. The lock glows red, powered by the beacon.'],
  },
  ending: { title: "The Wanderer's journey begins!", rivalCameo: true, rivalShout: 'STOP! That ship is MINE!', rivalMiss: 'NOOOO! My best catch!',
    lines: s => ["You shut down Krax's Grabber Beacon, fixed your ship", 'and left Verdalis as a hero of the Blibs.'] },
});
}
