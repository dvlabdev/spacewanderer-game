'use strict';
// =====================================================================
//  Gadgets carry over between planets (they live in the profile save).
//  A planet hands one out with game.grantGadget('hopboots'); later
//  planets can then design puzzles around it.
//  Add a new gadget here: { name, keyName, key, button, verb, use() }.
// =====================================================================
SW.gadgets.hopboots = {
  name: 'Hop-Boots', key: ' ', keyName: 'Space', button: 'HOP', verb: 'hop',
  // Hop ~130 px in the walking direction, over chasms and small obstacles.
  use() {
    if (pl.hop || dlg || G.state !== 'play') return;
    for (const d of [130, 110, 90, 70]) {
      const ex = pl.x + pl.dx * d, ey = pl.y + pl.dy * d;
      if (ex < 45 || ey < 45 || ex > W.w - 45 || ey > W.h - 30) continue;
      if (W.col.some(c => c.r > 0 && dist(ex, ey, c.x, c.y) < c.r + 16)) continue;
      pl.hop = { k: 0, sx: pl.x, sy: pl.y, ex, ey }; moveT = pend = null;
      snd('hop'); puff(pl.x, pl.y, '#ffffff', 6, 'dust', 60, 7); return;
    }
    snd('nope'); floatText("Can't land there!", '#fff');
  },
  // Called every frame while hopping.
  update(dt) {
    const h = pl.hop; h.k = Math.min(1, h.k + dt / .5);
    pl.x = h.sx + (h.ex - h.sx) * h.k; pl.y = h.sy + (h.ey - h.sy) * h.k; pl.z = Math.sin(h.k * Math.PI) * 60;
    if (h.k >= 1) { pl.hop = null; pl.z = 0; puff(pl.x, pl.y, '#e9d6a6', 8, 'dust', 80, 8); snd('land'); }
  },
  // Tap-to-walk into a chasm edge hops over it automatically.
  onBlocked() { if (W.col.some(c => c.chasm && dist(pl.x, pl.y, c.x, c.y) < c.r + 30)) this.use(); },
};
const ownedGadgets = () => (profile.gadgets || []).map(id => SW.gadgets[id]).filter(Boolean);
const hasGadget = id => (profile.gadgets || []).includes(id);
