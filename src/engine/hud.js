'use strict';
// =====================================================================
//  HUD: inventory, quest log, objective banner, buttons, toasts,
//  chapter banner and the map. Everything is drawn on the canvas.
// =====================================================================
let uiRects = [], logOpen = null, showMap = false, chapT = 0;
const toasts = [];
function toast(t) { toasts.push({ t, life: 3.2 }); }
function btn(x, y, t, f, w = 38) { panel(x, y, w, 38); font(18, 'normal'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = OL; ctx.fillText(t, x + w / 2, y + 21); uiRects.push({ x, y, w, h: 38, f }); }

function questLines() {
  const P = W.P, c = chapterNow(), L = [[`Ch.${c}: ${P.chapters[c - 1].title}`, null, 'head']];
  for (const [k, n] of Object.entries(P.ship.parts)) { const it = P.items[k]; L.push([n > 1 ? `${it.name}s ${Math.min(n, S.inv[k] || 0)}/${n}` : it.name, (S.inv[k] || 0) >= n]); }
  for (const l of (P.log ? P.log(S, game) : [])) if (l) L.push([l[0], l[1], 'side']);
  return L;
}
function drawHUD() {
  const P = W.P, sm = VW < 640;
  // inventory row
  font(17); const its = (P.hud || []).map(k => [k, S.inv[k] || 0]);
  let w = 16; for (const [, n] of its) w += 30 + ctx.measureText(String(n)).width + 6;
  panel(12, 12, w, 40); let x = 28;
  for (const [k, n] of its) { const it = P.items[k]; icon(it.icon, x, 32, it.col); ctx.fillStyle = OL; font(17); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(n, x + 14, 33); x += 30 + ctx.measureText(String(n)).width + 6; }
  // quest log (collapsible; starts collapsed on phones)
  if (S.f.introDone && !(sm && dlg)) {
    let L = questLines();
    if (logOpen === null) logOpen = !sm;
    if (!logOpen) {
      const c = chapterNow(), parts = Object.entries(P.ship.parts), n = parts.filter(([k, v]) => (S.inv[k] || 0) >= v).length;
      L = [[sm ? `Ch.${c} · parts ${n}/${parts.length} ▾` : `Ch.${c}: ${P.chapters[c - 1].title}  ·  parts ${n}/${parts.length}  ▾`, null, 'head']];
    }
    const fsz = sm ? 13 : 15, lh = fsz + 8; font(fsz);
    let qw = 0; for (const l of L) qw = Math.max(qw, ctx.measureText(l[0]).width); qw += 44;
    const hasSide = L.some(l => l[2] === 'side'), qx = VW - qw - 12, qy = sm ? 60 : 12, qh = L.length * lh + 16 + (hasSide ? 6 : 0);
    panel(qx, qy, qw, qh); uiRects.push({ x: qx, y: qy, w: qw, h: qh, f: () => { logOpen = !logOpen; } });
    let y = qy + 8 + lh / 2, sep = false;
    for (const [t, done, kind] of L) {
      if (kind === 'side' && !sep) { sep = true; y += 6; ctx.fillStyle = 'rgba(43,35,64,.2)'; ctx.fillRect(qx + 12, y - lh / 2 - 3, qw - 24, 2); }
      font(fsz, kind === 'head' ? 'bold' : 'normal'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      if (kind === 'head') { ctx.fillStyle = '#d64545'; ctx.fillText('★ ' + t, qx + 12, y); }
      else { ctx.lineWidth = 2; rr(qx + 14, y - 7, 14, 14, 4); fs(done ? '#7dde7d' : '#fff'); if (done) { ctx.beginPath(); ctx.moveTo(qx + 17, y); ctx.lineTo(qx + 20, y + 4); ctx.lineTo(qx + 26, y - 4); ctx.stroke(); } ctx.fillStyle = done ? 'rgba(43,35,64,.45)' : OL; ctx.fillText(t, qx + 34, y + 1); }
      y += lh;
    }
  }
  // objective banner + controls hint
  if (G.state === 'play' && !dlg) {
    const g = goal(); font(sm ? 14 : 16); const t = '➤ ' + g.t, tw = Math.min(VW - 24, ctx.measureText(t).width + 28);
    panel(VW / 2 - tw / 2, VH - (sm ? 74 : 82), tw, 34, 'rgba(43,35,64,.85)'); ctx.fillStyle = '#ffd84d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, VW / 2, VH - (sm ? 57 : 65), VW - 40);
    const gk = ownedGadgets().map(gd => `${gd.keyName}: ${gd.verb}`).join(' · ');
    const hint = isTouch ? 'Tap to walk (far = run) · tap things to use them' : `WASD: move · Shift: run · E: use${gk ? ' · ' + gk : ''} · H: hint · M: map · Q: quests`;
    outlined(hint, VW / 2, VH - (sm ? 26 : 30), 13, '#ffffff', 'center');
  }
  // buttons
  if (G.state === 'play') {
    btn(12, 60, '🗺', () => { showMap = !showMap; });
    btn(58, 60, muted ? '🔇' : '🔊', () => { muted = !muted; });
    btn(104, 60, hintCD > 0 ? String(Math.ceil(hintCD)) : '💡', askHint);
    btn(150, 60, '🧭', toggleAssist); if (profile.assist) { ctx.strokeStyle = '#7dde7d'; ctx.lineWidth = 3; rr(150, 60, 38, 38, 14); ctx.stroke(); ctx.strokeStyle = OL; }
    if (isTouch) ownedGadgets().forEach((gd, i) => { const s = 64, x = VW - s - 16, y = VH - s - 100 - i * (s + 12); panel(x, y, s, s, '#ffd84d'); outlined(gd.button, x + s / 2, y + s / 2 + 1, 16, '#fff', 'center'); uiRects.push({ x, y, w: s, h: s, f: () => gd.use() }); });
  }
  // toasts + chapter banner
  let ty = 110; for (const t of toasts) { ctx.globalAlpha = clamp(t.life * 2, 0, 1); outlined(t.t, VW / 2, ty, 22, '#ffd84d', 'center'); ty += 34; } ctx.globalAlpha = 1;
  if (chapT > 0) {
    ctx.globalAlpha = clamp(Math.min(chapT, 3.5 - chapT) * 2.5, 0, 1);
    ctx.fillStyle = 'rgba(20,15,43,.55)'; ctx.fillRect(0, VH * .36, VW, 96);
    outlined(`CHAPTER ${S.ch}`, VW / 2, VH * .36 + 28, 16, '#bfe3ff', 'center');
    outlined(P.chapters[S.ch - 1].title, VW / 2, VH * .36 + 62, Math.min(36, VW / 14), '#ffd84d', 'center'); ctx.globalAlpha = 1;
  }
  if (showMap) drawMap();
}
function drawMap() {
  const P = W.P, s = Math.min((VW - 40) / W.w, (VH - 140) / W.h), mw = W.w * s, mh = W.h * s, mx = (VW - mw) / 2, my = (VH - mh) / 2 + 10;
  ctx.fillStyle = 'rgba(20,15,43,.55)'; ctx.fillRect(0, 0, VW, VH);
  panel(mx - 10, my - 44, mw + 20, mh + 72, '#fff4dc');
  outlined(`Map of ${P.name}`, VW / 2, my - 22, 18, '#ffd84d', 'center');
  ctx.save(); rr(mx, my, mw, mh, 8); ctx.clip();
  ctx.fillStyle = P.base.ground; ctx.fillRect(mx, my, mw, mh);
  for (const b of W.blobs) { ctx.fillStyle = b.reg.ground; circ(mx + b.x * s, my + b.y * s, b.r * s); ctx.fill(); }
  ctx.strokeStyle = (P.pathColors || [, '#ead29c'])[1]; ctx.lineWidth = Math.max(3, 40 * s);
  for (const ps of W.paths) { ctx.beginPath(); ps.forEach((p, i) => i ? ctx.lineTo(mx + p.x * s, my + p.y * s) : ctx.moveTo(mx + p.x * s, my + p.y * s)); ctx.stroke(); }
  ctx.fillStyle = '#5cc8e8'; for (const c of W.water) { circ(mx + c.x * s, my + c.y * s, c.r * s); ctx.fill(); }
  ctx.strokeStyle = '#3d2f63'; ctx.lineWidth = Math.max(3, 60 * s); for (const ch of W.chasms) { circ(mx + ch.x * s, my + ch.y * s, ch.r * s); ctx.stroke(); }
  ctx.fillStyle = 'rgba(43,35,64,.25)'; for (const d of W.decor) { circ(mx + d.x * s, my + d.y * s, Math.max(1.2, d.r * s * .7)); ctx.fill(); }
  for (const o of W.props) if (o.kind === 'pad' && S.f['pad_' + o.id]) { circ(mx + o.x * s, my + o.y * s, 5); fs('#7ff5ff'); }
  // fog: the map fills in as you explore (soft blobs over unseen cells)
  ctx.fillStyle = '#e8dcc0'; const cs = SEEN * s;
  for (let i = 0; i < W.seen.length; i++) if (!W.seen[i]) { const x = i % W.seenW, y = i / W.seenW | 0; circ(mx + (x + .5) * cs, my + (y + .5) * cs, cs * .85); ctx.fill(); }
  ctx.restore(); ctx.strokeStyle = OL; ctx.lineWidth = 3; rr(mx, my, mw, mh, 8); ctx.stroke();
  const seenAt = q => W.seen[(q.y / SEEN | 0) * W.seenW + (q.x / SEEN | 0)];
  for (const [t, p] of P.mapLabels || []) { const q = at(p); outlined(seenAt(q) ? t : '?', mx + q.x * s, my + q.y * s, 13, seenAt(q) ? '#fff' : '#bfa98a', 'center'); }
  const g = goal(); if (g.o && (profile.assist || hintT > 0)) { const p = .5 + Math.sin(T * 6) * .5; circ(mx + g.o.x * s, my + g.o.y * s, 5 + p * 3); fs('#ffd84d'); }
  else if (g.o) { ctx.strokeStyle = 'rgba(214,69,69,.6)'; ctx.setLineDash([6, 5]); circ(mx + g.o.x * s + 18 * s * Math.sin(g.o.x), my + g.o.y * s + 18 * s * Math.cos(g.o.y), 260 * s); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = OL; }
  circ(mx + pl.x * s, my + pl.y * s, 6); fs('#ff5d5d');
  font(12, 'normal'); ctx.fillStyle = OL; ctx.textAlign = 'center'; ctx.fillText('● you    ● launch pad    ◌ somewhere around here    (M or tap to close)', VW / 2, my + mh + 16);
}
