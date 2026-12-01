'use strict';
// =====================================================================
//  UI module: the book (Journal, Backpack, Map, Ship), the touch stick
//  and the speech bubbles over characters. All drawn on the canvas.
//
//  Open the book with Tab, or straight to a page with J, B (or I), M, P.
//  While it is open the world is paused. 1-4 or left/right turn pages.
//
//  Planets feed it with plain data (all optional):
//    items[k].desc, items[k].bix   Backpack text (bix = what Bix thinks of it)
//    journal: [{ id, kind: 'lumen' | 'clue', title, text, by, when(s, g) }]
//    barks: { npcId: ['line', ...] }   bubbles when you walk past someone
//    ship.memory: { title, text }      the memory file this planet gives back to Bix
//  Gadgets can have desc / bix / icon too (see gadgets.js).
//  A ship systems board can plug in later as SW.shipSystems.draw(x, y, w, h).
// =====================================================================
const BOOK = [
  { id: 'journal', label: 'Journal', icon: '📖', key: 'j' },
  { id: 'backpack', label: 'Backpack', icon: '🎒', key: 'b' },
  { id: 'map', label: 'Map', icon: '🗺', key: 'm' },
  { id: 'ship', label: 'Ship', icon: '🚀', key: 'p' },
];
const HAND = "'Segoe Print','Bradley Hand','Comic Sans MS','Chalkboard SE',cursive";
const INK = '#5a4030', PAPER = '#fbf1da';
let book = null;                    // id of the open page, or null
const bookScroll = {};              // scroll offset per scrollable column
let scrollAreas = [], bagSel = 0, mapCache = null, jCheckT = 0, bookDrag = null;

function openBook(id = book || 'journal') { if (dlg || G.state !== 'play') return; book = id; moveT = pend = null; stickReset(); snd('blip'); if (id === 'journal') S.jRead = journalEntries().length; }
function closeBook() { book = null; }
function toggleBook(id) { if (book === id) closeBook(); else openBook(id); }
function turnPage(d) { const i = BOOK.findIndex(b => b.id === book); openBook(BOOK[(i + d + BOOK.length) % BOOK.length].id); }
// Keys while the book is open. Returns nothing; the game ignores other keys.
function bookKey(k) {
  if (k === 'escape' || k === 'tab' || k === 'e' || k === 'enter') return closeBook();
  const tab = BOOK.find(b => b.key === k || (k === 'i' && b.id === 'backpack')); if (tab) return toggleBook(tab.id);
  if (/^[1-4]$/.test(k)) return openBook(BOOK[+k - 1].id);
  if (k === 'arrowright' || k === 'd') return book === 'backpack' ? (bagSel++, snd('blip')) : turnPage(1);
  if (k === 'arrowleft' || k === 'a') return book === 'backpack' ? (bagSel--, snd('blip')) : turnPage(-1);
  if (k === 'arrowdown' || k === 's') { if (book === 'backpack') bagSel += 4; else for (const a of scrollAreas) bookScroll[a.sk] = (bookScroll[a.sk] || 0) + 60; }
  if (k === 'arrowup' || k === 'w') { if (book === 'backpack') bagSel -= 4; else for (const a of scrollAreas) bookScroll[a.sk] = (bookScroll[a.sk] || 0) - 60; }
}

// ---------------------------------------------------------------- layout helpers
// A column is a list of blocks { h(w) -> height, d(x, y, w) }. It clips and scrolls.
function column(x, y, w, h, blocks, sk) {
  const hs = blocks.map(b => b.h(w)), total = hs.reduce((a, b) => a + b, 0), max = Math.max(0, total - h);
  bookScroll[sk] = clamp(bookScroll[sk] || 0, 0, max);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 6, y, w + 12, h); ctx.clip();
  let cy = y - bookScroll[sk];
  blocks.forEach((b, i) => { if (cy + hs[i] > y - 2 && cy < y + h) b.d(x, cy, w); cy += hs[i]; });
  ctx.restore();
  if (max > 0) { // scroll bar, plus fade hints
    const th = Math.max(30, h * h / total), ty = y + (h - th) * bookScroll[sk] / max;
    ctx.fillStyle = 'rgba(90,64,48,.15)'; rr(x + w + 2, y, 6, h, 3); ctx.fill(); ctx.fillStyle = 'rgba(90,64,48,.5)'; rr(x + w + 2, ty, 6, th, 3); ctx.fill();
    scrollAreas.push({ x, y, w, h, sk });
  }
}
const gap = n => ({ h: () => n, d() {} });
function textBlock(t, o = {}) {
  const sz = o.size || 15, lh = sz + 6, ind = o.indent || 0;
  const lines = w => { font(sz, o.bold ? 'bold' : 'normal'); if (o.hand) ctx.font = `${o.bold ? 'bold ' : ''}${sz + 1}px ${HAND}`; return wrap(t, w - ind); };
  return { h: w => lines(w).length * lh + (o.after ?? 4), d(x, y, w) {
    const L = lines(w); ctx.fillStyle = o.col || INK; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    L.forEach((l, i) => ctx.fillText(l, x + ind, y + i * lh));
  } };
}
function headBlock(t, col = '#d64545') { return { h: () => 34, d(x, y, w) {
  ctx.font = `bold 19px ${HAND}`; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 16);
  const tw = Math.min(w, ctx.measureText(t).width + 10); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 28); for (let i = 0; i <= 12; i++) ctx.lineTo(x + tw * i / 12, y + 28 + Math.sin(i * 2.3) * 1.2); ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
} }; }
function check(x, y, done, sz = 14) { ctx.lineWidth = 2; ctx.strokeStyle = INK; rr(x, y, sz, sz, 3); fs(done ? '#7dde7d' : '#fff'); if (done) { ctx.beginPath(); ctx.moveTo(x + 3, y + sz / 2); ctx.lineTo(x + sz * .42, y + sz - 3); ctx.lineTo(x + sz - 2, y + 2); ctx.stroke(); } ctx.strokeStyle = OL; ctx.lineWidth = 3; }
function bigIcon(k, x, y, col, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); icon(k, 0, 0, col); ctx.restore(); ctx.lineWidth = 3; }

// ---------------------------------------------------------------- the book frame
function drawBook() {
  const sm = VW < 640, bw = Math.min(VW - 16, 900), bh = Math.min(VH - (sm ? 58 : 76), 600), bx = (VW - bw) / 2, by = VH - bh - 8;
  scrollAreas = [];
  ctx.fillStyle = 'rgba(20,15,43,.6)'; ctx.fillRect(0, 0, VW, VH);
  // bookmark tabs sticking out of the top
  const tw = Math.min(150, (bw - 70) / BOOK.length);
  BOOK.forEach((b, i) => {
    const x = bx + 14 + i * (tw + 4), on = b.id === book, h = on ? 46 : 38, y = by - h + 10;
    ctx.lineWidth = 3; rr(x, y, tw, h, 12); fs(on ? PAPER : ['#ffd84d', '#ff9ae6', '#7fd3ff', '#9be15d'][i]);
    font(sm ? 18 : 15); ctx.fillStyle = OL; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sm || tw < 110 ? b.icon : `${b.icon} ${b.label}`, x + tw / 2, y + 20);
    if (b.id === 'journal' && journalEntries().length > (S.jRead || 0)) { circ(x + tw - 8, y + 6, 7); fs('#ff5d5d'); }
    uiRects.push({ x, y, w: tw, h, f: () => openBook(b.id) });
  });
  panel(bx, by, bw, bh, PAPER);
  // close button
  const cx = bx + bw - 44; ctx.lineWidth = 3; rr(cx, by - 32, 36, 36, 12); fs('#ff6b6b'); outlined('✕', cx + 18, by - 13, 18, '#fff', 'center');
  uiRects.push({ x: cx, y: by - 32, w: 36, h: 36, f: closeBook });
  const c = { x: bx + 18, y: by + 14, w: bw - 36, h: bh - 40 };
  ({ journal: drawJournal, backpack: drawBackpack, map: drawMapPage, ship: drawShipPage })[book](c, sm);
  font(12, 'normal'); ctx.fillStyle = 'rgba(90,64,48,.6)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (!toasts.length) ctx.fillText(isTouch ? 'Tap a bookmark to turn the page · ✕ to close' : 'Tab / Esc: close · 1-4 or ←/→: turn page · J B M P: jump to a page', VW / 2, by + bh - 13);
  uiRects.push({ x: bx, y: by, w: bw, h: bh, f() {} }); // taps on the paper don't fall through to the world
}
// Two columns on wide screens; one scrolling column on narrow ones.
function twoCols(c, sm, left, right, key) {
  if (sm || c.w < 600) return column(c.x, c.y, c.w - 12, c.h, [...left, gap(10), ...right], key);
  const lw = Math.floor(c.w * .48);
  column(c.x, c.y, lw - 12, c.h, left, key + 'L');
  ctx.strokeStyle = 'rgba(90,64,48,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c.x + lw + 4, c.y + 6); ctx.lineTo(c.x + lw + 4, c.y + c.h - 6); ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
  column(c.x + lw + 22, c.y, c.w - lw - 34, c.h, right, key + 'R');
}

// ---------------------------------------------------------------- Journal
function whoBy(id) { if (!id || id === 'bix') return AI; if (id === 'self') return SELF; return (W.rival && W.rival.id === id && W.rival) || W.npcs.find(n => n.id === id) || AI; }
const journalEntries = () => (W && W.P.journal || []).filter(e => e.when(S, game));
function entryBlock(e) {
  const who = whoBy(e.by), t = textBlock(e.text, { indent: 52, size: 14, after: 0 }), tt = textBlock(e.title, { indent: 52, size: 15, bold: true, after: 2 });
  return { h: w => Math.max(52, tt.h(w) + t.h(w)) + 12, d(x, y, w) { drawPortrait(who, x + 21, y + 22, 42); tt.d(x, y, w); t.d(x, y + tt.h(w), w); } };
}
function drawJournal(c, sm) {
  const P = W.P, now = chapterNow(), L = [headBlock(`${P.name}: ${P.title}`, INK)];
  P.chapters.forEach((ch, i) => {
    const n = i + 1, done = n < now || (n === now && ch.done(S, game)), cur = n === now && !done;
    L.push({ h: () => 26, d(x, y) {
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      if (n > now) { font(15, 'normal'); ctx.fillStyle = 'rgba(90,64,48,.4)'; ctx.fillText(`🔒  Chapter ${n}: ???`, x, y + 12); return; }
      check(x, y + 5, done, 15); font(15, cur ? 'bold' : 'normal'); ctx.fillStyle = cur ? '#d64545' : INK; ctx.fillText(`Chapter ${n}: ${ch.title}`, x + 24, y + 13);
    } });
    if (cur) {
      L.push(textBlock('➤ ' + goal().t, { indent: 24, size: 14, col: '#b0581f', bold: true, after: 6 }));
      for (const [t, d, kind] of questLines().slice(1)) L.push({ h: () => 22, d(x, y) { check(x + 26, y + 3, d, 13); font(13, 'normal'); ctx.fillStyle = d ? 'rgba(90,64,48,.5)' : INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText((kind === 'side' ? '' : '') + t, x + 46, y + 10); } });
      L.push(gap(6));
    }
  });
  const E = journalEntries(), R = [];
  const lumen = E.filter(e => e.kind === 'lumen'), clues = E.filter(e => e.kind !== 'lumen');
  R.push(headBlock('The Legend of Captain Lumen'));
  if (!lumen.length) R.push(textBlock('Nobody has told you about Lumen yet. Ask around!', { size: 14, col: 'rgba(90,64,48,.55)' }));
  for (const e of lumen) R.push(entryBlock(e));
  if (lumen.length > 1) R.push(textBlock(`Bix: "${lumen.length} stories, ${lumen.length} different Lumens. Heroes are like that. Or... someone made this up."`, { size: 13, col: '#2a8fa0', hand: true, after: 10 }));
  R.push(headBlock('Clues & notes', '#2a6fb0'));
  if (!clues.length) R.push(textBlock('Nothing yet. Look around, read things, poke things.', { size: 14, col: 'rgba(90,64,48,.55)' }));
  for (const e of clues) R.push(entryBlock(e));
  R.push(gap(6), textBlock(`Kind answers: ${game.tone('kind')}  ·  Cheeky answers: ${game.tone('cheeky')}  ·  Reputation here: ${S.rep || 0}`, { size: 13, col: '#c0479a' }));
  twoCols(c, sm, L, R, 'jr');
  S.jRead = E.length;
}

// ---------------------------------------------------------------- Backpack
function bagList() {
  const P = W.P, L = [];
  for (const [k, it] of Object.entries(P.items)) if ((S.inv[k] || 0) > 0 && !it.money) L.push({ k, it, n: S.inv[k], need: P.ship.parts[k] });
  for (const id of profile.gadgets || []) { const gd = SW.gadgets[id]; if (gd) L.push({ k: id, it: { name: gd.name, icon: gd.icon || 'boots', col: gd.col, desc: gd.desc, bix: gd.bix }, n: 1, gadget: gd }); }
  return L;
}
function drawBackpack(c, sm) {
  const P = W.P, L = bagList(), money = Object.entries(P.items).find(([, it]) => it.money);
  if (L.length) bagSel = (bagSel % L.length + L.length) % L.length;
  const cell = sm ? 56 : 66, cols = Math.max(3, Math.min(6, Math.floor((sm || c.w < 600 ? c.w - 12 : c.w * .5) / (cell + 8)))), slots = Math.max(cols * 3, Math.ceil(L.length / cols) * cols);
  bagSel = clamp(bagSel, 0, Math.max(0, L.length - 1));
  const grid = { h: () => 40 + Math.ceil(slots / cols) * (cell + 8), d(x, y) {
    if (money) { icon(P.items[money[0]].icon, x + 10, y + 14, P.items[money[0]].col); font(17); ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`${S.inv[money[0]] || 0} ${P.items[money[0]].name}`, x + 26, y + 15); }
    for (let i = 0; i < slots; i++) {
      const gx = x + (i % cols) * (cell + 8), gy = y + 36 + (i / cols | 0) * (cell + 8), e = L[i], sel = e && i === bagSel;
      ctx.lineWidth = sel ? 4 : 2.5; ctx.strokeStyle = sel ? '#d64545' : 'rgba(90,64,48,.6)'; rr(gx, gy, cell, cell, 12);
      ctx.fillStyle = e ? (e.gadget ? '#dff6ff' : e.need ? '#fff0c9' : '#fffaf0') : 'rgba(90,64,48,.07)'; ctx.fill(); ctx.stroke(); ctx.strokeStyle = OL;
      if (!e) continue;
      bigIcon(e.it.icon, gx + cell / 2, gy + cell / 2 - 3, e.it.col, cell / 26);
      if (e.n > 1 || e.need) { const t = e.need ? `${e.n}/${e.need}` : String(e.n); font(12); const w = ctx.measureText(t).width + 10; rr(gx + cell - w - 3, gy + cell - 19, w, 16, 7); ctx.lineWidth = 2; fs(e.need && e.n >= e.need ? '#7dde7d' : '#fff'); ctx.fillStyle = OL; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, gx + cell - w / 2 - 3, gy + cell - 10); }
      if (e.gadget) outlined('★', gx + 10, gy + 10, 12, '#ffd84d', 'center');
      uiRects.push({ x: gx, y: gy, w: cell, h: cell, f: () => { bagSel = i; snd('blip'); } });
    }
  } };
  const e = L[bagSel], R = [];
  if (!e) R.push(headBlock('Empty pockets', INK), textBlock('Your backpack is empty. Bix says it echoes.', { size: 14 }));
  else {
    R.push({ h: () => 92, d(x, y) { ctx.lineWidth = 3; circ(x + 42, y + 44, 40); fs(e.gadget ? '#dff6ff' : '#fff0c9'); bigIcon(e.it.icon, x + 42, y + 44, e.it.col, 3.2);
      ctx.font = `bold 22px ${HAND}`; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(e.it.name, x + 96, y + 30);
      font(13, 'normal'); ctx.fillStyle = '#b0581f'; ctx.fillText(e.gadget ? `Gadget · ${isTouch ? 'button ' + e.gadget.button : 'key ' + e.gadget.keyName} · comes with you to every planet` : e.need ? `Ship part · ${Math.min(e.n, e.need)} of ${e.need}` : e.it.key ? 'Key item' : `You have ${e.n}`, x + 96, y + 58); } });
    R.push(textBlock(e.it.desc || 'A thing. Bix is still working out what kind.', { size: 15, after: 12 }));
    if (e.it.bix) R.push(bixSays(e.it.bix));
  }
  twoCols(c, sm, [grid], R, 'bag');
}
// Bix's comment in a little speech bubble with his face.
function bixSays(t) {
  const tb = textBlock(t, { size: 14, indent: 0, col: '#13414d', after: 0 });
  return { h: w => Math.max(64, tb.h(w - 92) + 26) + 8, d(x, y, w) {
    const h = Math.max(64, tb.h(w - 92) + 26); ctx.lineWidth = 3; circ(x + 28, y + h / 2, 26); fs('#3d2f63'); drawAIFace(x + 28, y + h / 2 + 4, .5);
    rr(x + 66, y, w - 66, h, 14); fs('#e6fdff'); ctx.beginPath(); ctx.moveTo(x + 67, y + h / 2 - 8); ctx.lineTo(x + 56, y + h / 2); ctx.lineTo(x + 67, y + h / 2 + 8); ctx.fillStyle = '#e6fdff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 66, y + h / 2 - 9); ctx.lineTo(x + 56, y + h / 2); ctx.lineTo(x + 66, y + h / 2 + 9); ctx.stroke();
    tb.d(x + 80, y + 13, w - 92);
  } };
}

// ---------------------------------------------------------------- Map (hand-drawn)
// The terrain is painted once per world into an offscreen canvas; fog, markers and you are drawn live.
function mapArt(mw, mh, s) {
  const key = `${mw | 0}x${mh | 0}x${DPR}`;
  if (mapCache && mapCache.W === W && mapCache.key === key) return mapCache.cv;
  const cv2 = document.createElement('canvas'); cv2.width = Math.ceil(mw * DPR); cv2.height = Math.ceil(mh * DPR);
  const c = cv2.getContext('2d'); c.scale(DPR, DPR); c.lineJoin = c.lineCap = 'round';
  const P = W.P, j = i => (Math.sin(i * 91.7) * 43758.5) % 1; // steady wobble, no shimmer
  const disc = (x, y, r) => { c.beginPath(); c.arc(x * s, y * s, Math.max(.5, r * s), 0, TAU); };
  c.fillStyle = PAPER; c.fillRect(0, 0, mw, mh);
  // watercolour land
  c.globalAlpha = .35; c.fillStyle = P.base.ground; c.fillRect(0, 0, mw, mh);
  for (const b of W.blobs) { c.fillStyle = b.reg.ground; disc(b.x, b.y, b.r); c.fill(); }
  c.globalAlpha = 1;
  // paths: dashed ink
  c.strokeStyle = 'rgba(122,82,48,.75)'; c.lineWidth = 2.2; c.setLineDash([7, 5]);
  for (const ps of W.paths) { c.beginPath(); ps.forEach((p, i) => i ? c.lineTo(p.x * s + j(i) * 1.5, p.y * s + j(i + 7) * 1.5) : c.moveTo(p.x * s, p.y * s)); c.stroke(); }
  c.setLineDash([]);
  // water: ink outline of the union, then wavy hatching
  c.strokeStyle = INK; c.lineWidth = 3; for (const w of W.water) { disc(w.x, w.y, w.r - 6); c.stroke(); }
  c.fillStyle = '#bfe4ec'; for (const w of W.water) { disc(w.x, w.y, w.r - 6); c.fill(); }
  c.save(); c.beginPath(); for (const w of W.water) { c.moveTo(w.x * s + (w.r - 6) * s, w.y * s); c.arc(w.x * s, w.y * s, (w.r - 6) * s, 0, TAU); } c.clip();
  c.strokeStyle = 'rgba(42,111,176,.45)'; c.lineWidth = 1.3;
  for (let y = 0; y < mh; y += 7) { c.beginPath(); for (let x = 0; x <= mw; x += 6) c.lineTo(x, y + Math.sin(x * .25 + y) * 1.6); c.stroke(); }
  c.restore();
  // ice: pale blue sheets; thin ice is darker with a dashed edge; floes are white islands
  for (const thin of [false, true]) { c.fillStyle = thin ? '#a9d2ea' : '#dcf0fb'; for (const w of W.ice) if (w.thin === thin) { disc(w.x, w.y, w.r); c.fill(); } }
  c.fillStyle = '#fbfdff'; for (const f of W.floes) { disc(f.x, f.y, f.r); c.fill(); c.stroke(); }
  // chasms: a hatched ring
  for (const ch of W.chasms) {
    c.strokeStyle = 'rgba(90,64,48,.28)'; c.lineWidth = Math.max(4, 56 * s); disc(ch.x, ch.y, ch.r); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 1.6; disc(ch.x, ch.y, ch.r - 28); c.stroke(); disc(ch.x, ch.y, ch.r + 28); c.stroke();
    const n = Math.ceil(TAU * ch.r * s / 7); c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU; c.moveTo((ch.x + Math.cos(a) * (ch.r - 24)) * s, (ch.y + Math.sin(a) * (ch.r - 24)) * s); c.lineTo((ch.x + Math.cos(a + .02) * (ch.r + 24)) * s, (ch.y + Math.sin(a + .02) * (ch.r + 24)) * s); } c.lineWidth = 1; c.stroke();
  }
  // little doodles for the scenery
  c.strokeStyle = INK; c.lineWidth = 1.3;
  W.decor.forEach((d, i) => {
    const x = d.x * s, y = d.y * s, r = clamp(d.r * s, 2.5, 9);
    c.beginPath();
    if (d.type === 'tree') { c.moveTo(x, y); c.lineTo(x, y - r); c.stroke(); c.beginPath(); c.arc(x, y - r * 1.4, r * .8, 0, TAU); c.fillStyle = 'rgba(70,140,80,.55)'; c.fill(); c.stroke(); }
    else if (d.type === 'mush') { c.moveTo(x, y); c.lineTo(x, y - r * .8); c.stroke(); c.beginPath(); c.arc(x, y - r * .8, r * .8, Math.PI, 0); c.closePath(); c.fillStyle = 'rgba(214,80,80,.5)'; c.fill(); c.stroke(); }
    else if (d.type === 'spire') { c.moveTo(x - r * .5, y); c.lineTo(x, y - r * 1.8); c.lineTo(x + r * .5, y); c.closePath(); c.fillStyle = 'rgba(200,140,230,.6)'; c.fill(); c.stroke(); }
    else if (d.type === 'rock') { c.ellipse(x, y - r * .3, r * .7, r * .45, 0, 0, TAU); c.fillStyle = 'rgba(150,140,160,.5)'; c.fill(); c.stroke(); }
    else if (d.type === 'hut') { c.moveTo(x - 6, y); c.lineTo(x - 6, y - 6); c.lineTo(x, y - 12); c.lineTo(x + 6, y - 6); c.lineTo(x + 6, y); c.closePath(); c.fillStyle = 'rgba(240,170,90,.8)'; c.fill(); c.stroke(); }
    else if (d.type === 'drift' || d.type === 'igloo') { c.arc(x, y, r * .7, Math.PI, 0); c.closePath(); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); c.stroke(); }
    else if (d.type === 'iceberg' || d.type === 'arch') { c.moveTo(x - r * .6, y); c.lineTo(x, y - r * 1.3); c.lineTo(x + r * .6, y); c.closePath(); c.fillStyle = 'rgba(150,200,235,.7)'; c.fill(); c.stroke(); }
    else if (d.type === 'post' || d.type === 'icepost') { c.arc(x, y, 1.3, 0, TAU); c.fillStyle = INK; c.fill(); }
    else { c.rect(x - 3, y - 5, 6, 5); c.fillStyle = 'rgba(160,110,70,.6)'; c.fill(); c.stroke(); }
  });
  mapCache = { W, key, cv: cv2 };
  return cv2;
}
function wobblyRect(x, y, w, h, seed = 1) {
  ctx.beginPath(); const n = 18, pts = [];
  for (let i = 0; i < n; i++) pts.push([x + w * i / n, y]); for (let i = 0; i < n; i++) pts.push([x + w, y + h * i / n]);
  for (let i = 0; i < n; i++) pts.push([x + w - w * i / n, y + h]); for (let i = 0; i < n; i++) pts.push([x, y + h - h * i / n]);
  pts.forEach(([px, py], i) => { const k = Math.sin(i * 7.7 + seed) * 2.2; i ? ctx.lineTo(px + k, py + k * .7) : ctx.moveTo(px + k, py); }); ctx.closePath();
}
function drawMapPage(c) {
  const P = W.P, top = 34, s = Math.min(c.w / W.w, (c.h - top - 22) / W.h), mw = W.w * s, mh = W.h * s, mx = c.x + (c.w - mw) / 2, my = c.y + top;
  const seen = W.seen.reduce((a, b) => a + b, 0), pct = Math.round(seen / W.seen.length * 100);
  ctx.font = `bold 22px ${HAND}`; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`Map of ${P.name}`, VW / 2, c.y + 14);
  ctx.font = `13px ${HAND}`; ctx.textAlign = 'right'; ctx.fillText(`explored ${pct}%`, mx + mw, c.y + 16);
  ctx.save(); wobblyRect(mx, my, mw, mh, 3); ctx.clip();
  ctx.drawImage(mapArt(mw, mh, s), mx, my, mw, mh);
  // fog: the paper stays blank where you haven't been
  const cs = SEEN * s; ctx.fillStyle = '#f2e2bd';
  for (let i = 0; i < W.seen.length; i++) if (!W.seen[i]) { const x = i % W.seenW, y = i / W.seenW | 0; circ(mx + (x + .5) * cs, my + (y + .5) * cs, cs * .86); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; wobblyRect(mx, my, mw, mh, 3); ctx.stroke(); ctx.strokeStyle = OL;
  const seenAt = q => W.seen[clamp(q.y / SEEN | 0, 0, 1e6) * W.seenW + clamp(q.x / SEEN | 0, 0, W.seenW - 1)];
  const X = q => mx + q.x * s, Y = q => my + q.y * s;
  // landmarks, the ship, people you've met
  for (const o of W.props) if (o.kind === 'sign' && seenAt(o)) { ctx.fillStyle = INK; star(X(o), Y(o) - 4, 6); }
  ctx.save(); ctx.translate(X(W.ship), Y(W.ship) - 6); ctx.scale(.14, .14); SW.looks.ship({ x: 0, y: 0, ang: 0, alt: 0, fl: 0, wreck: !!W.ship.wreck, landed: false }); ctx.restore(); ctx.lineWidth = 3;
  for (const n of W.npcs) if (S.f['saw_' + n.id]) { ctx.lineWidth = 1.5; ctx.strokeStyle = INK; circ(X(n), Y(n), 4); fs(n.look.col || '#fff'); }
  ctx.strokeStyle = OL;
  for (const [t, p] of P.mapLabels || []) { const q = at(p), ok = seenAt(q); ctx.font = `bold ${ok ? 14 : 13}px ${HAND}`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = PAPER; ctx.strokeText(ok ? t : '?', X(q), Y(q)); ctx.fillStyle = ok ? INK : 'rgba(90,64,48,.45)'; ctx.fillText(ok ? t : '?', X(q), Y(q)); }
  ctx.strokeStyle = OL; ctx.lineWidth = 3;
  // launch pads: tap one to travel there, if you're standing on a pad
  const onPad = W.props.find(o => o.kind === 'pad' && S.f['pad_' + o.id] && dist(pl.x, pl.y, o.x, o.y) < 110);
  for (const o of W.props) if (o.kind === 'pad' && S.f['pad_' + o.id]) {
    ctx.lineWidth = 2; ctx.strokeStyle = INK; circ(X(o), Y(o), 6); fs(o === onPad ? '#ffd84d' : '#7ff5ff'); circ(X(o), Y(o), 10 + Math.sin(T * 4) * 1.5); ctx.stroke();
    uiRects.push({ x: X(o) - 14, y: Y(o) - 14, w: 28, h: 28, f: () => {
      if (o === onPad) return;
      if (!onPad) { snd('nope'); toast('Stand on a launch pad to hop from the map'); return; }
      closeBook(); travel(o);
    } });
  }
  // the goal: an X with assist or a hint ping, otherwise a rough circle
  const g = goal();
  if (g.o && (profile.assist || hintT > 0)) { const p = 1 + Math.sin(T * 6) * .15; ctx.strokeStyle = '#d64545'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(g.o) - 7 * p, Y(g.o) - 7 * p); ctx.lineTo(X(g.o) + 7 * p, Y(g.o) + 7 * p); ctx.moveTo(X(g.o) + 7 * p, Y(g.o) - 7 * p); ctx.lineTo(X(g.o) - 7 * p, Y(g.o) + 7 * p); ctx.stroke(); }
  else if (g.o) { ctx.strokeStyle = 'rgba(214,69,69,.6)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); circ(X(g.o) + 18 * s * Math.sin(g.o.x), Y(g.o) + 18 * s * Math.cos(g.o.y), 260 * s); ctx.stroke(); ctx.setLineDash([]); }
  // you are here
  ctx.strokeStyle = '#d64545'; ctx.lineWidth = 2; circ(X(pl), Y(pl), 9 + (T * 12) % 8); ctx.globalAlpha = 1 - (T * 1.5) % 1; ctx.stroke(); ctx.globalAlpha = 1;
  ctx.strokeStyle = OL; circ(X(pl), Y(pl), 6); fs('#ff5d5d');
  // compass rose
  const rx = mx + mw - 30, ry = my + mh - 34; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(rx, ry - 20); ctx.lineTo(rx + 5, ry); ctx.lineTo(rx, ry + 16); ctx.lineTo(rx - 5, ry); ctx.closePath(); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx, ry - 20); ctx.lineTo(rx + 5, ry); ctx.lineTo(rx - 5, ry); ctx.closePath(); ctx.fillStyle = '#d64545'; ctx.fill();
  ctx.font = `bold 12px ${HAND}`; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText('N', rx, ry - 28);
  ctx.strokeStyle = OL; ctx.lineWidth = 3;
  ctx.font = `12px ${HAND}`; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText(`● you   ✕ goal (with a hint)   ◎ launch pad${onPad ? ': tap one to hop there' : ''}   ★ landmark`, VW / 2, my + mh + 14);
}

// ---------------------------------------------------------------- Ship
// Where each part sits on the ship drawing (ship-local coordinates), in parts order.
const SHIP_SLOTS = [[-34, 4], [24, 44], [0, 70], [0, -12], [0, -76], [46, 62]];
function bixMood() {
  const P = W.P, parts = Object.entries(P.ship.parts), have = parts.reduce((a, [k, n]) => a + Math.min(n, S.inv[k] || 0), 0), need = parts.reduce((a, [, n]) => a + n, 0), m = game.missing();
  if (!m.length) {
    const block = (SW.shipSystems && !SW.shipSystems.ready() && SW.shipSystems.blocking()) || (P.ship.canLaunch && P.ship.canLaunch(S, game));
    return subName(block || "Every part is aboard and my systems can fly! Come to the ship. I've been practising my whoosh.");
  }
  if (!have) return 'Status: a very expensive lawn ornament. With feelings.';
  return `I feel about ${Math.round(have / need * 100)}% like a spaceship. Still missing ${listify(m)}.`;
}
function drawShipPage(c, sm) {
  const P = W.P, parts = Object.entries(P.ship.parts);
  const shipBlock = { h: w => Math.min(330, w * .9), d(x, y, w) {
    const h = Math.min(330, w * .9), sc = h / 260, cx = x + w / 2, cy = y + h / 2 + 4;
    ctx.strokeStyle = 'rgba(42,111,176,.18)'; ctx.lineWidth = 1; for (let gx = x; gx < x + w; gx += 18) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke(); } for (let gy = y; gy < y + h; gy += 18) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); SW.looks.ship({ x: 0, y: 0, ang: 0, alt: 0, fl: 0, wreck: game.missing().length > 0, landed: false }); ctx.restore();
    // each label goes on the side of its slot, stacked top to bottom in slot order, so the lines don't cross
    const slots = parts.map(([k], i) => (P.ship.slots && P.ship.slots[k]) || SHIP_SLOTS[i % SHIP_SLOTS.length]);
    const side = slots.map((sl, i) => sl[0] < 0 || (sl[0] === 0 && i % 2 === 0)), rows = n => Math.max(1, n - 1);
    parts.forEach(([k, n], i) => {
      const it = P.items[k], have = Math.min(n, S.inv[k] || 0), ok = have >= n, sl = slots[i], left = side[i];
      const mates = slots.map((q, j) => j).filter(j => side[j] === left).sort((a, b) => slots[a][1] - slots[b][1]), row = mates.indexOf(i);
      const px = cx + sl[0] * sc, py = cy + sl[1] * sc, lx = left ? x + 4 : x + w - 4, ly = y + 30 + (mates.length > 1 ? row * (h - 60) / rows(mates.length) : (h - 60) / 2);
      ctx.strokeStyle = ok ? '#2f9e5a' : '#d64545'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(left ? lx + 104 : lx - 104, ly); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = OL; circ(px, py, 5); fs(ok ? '#7dde7d' : '#ff6b6b');
      const t = n > 1 ? `${it.name}s ${have}/${n}` : it.name; font(12); const bw = Math.max(104, ctx.measureText(t).width + 34), bx2 = left ? lx : lx - bw;
      ctx.lineWidth = 2.5; rr(bx2, ly - 13, bw, 26, 9); fs(ok ? '#e2f8e6' : '#fff'); icon(it.icon, bx2 + 13, ly, it.col);
      ctx.fillStyle = ok ? '#2f6e45' : OL; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, bx2 + 26, ly + 1);
    });
    ctx.lineWidth = 3; ctx.strokeStyle = OL;
  } };
  const L = [headBlock(game.missing().length || (SW.shipSystems && !SW.shipSystems.ready()) ? 'Your ship: grounded' : 'Your ship: ready to fly', INK), shipBlock, textBlock(SW.shipSystems ? 'Bring the parts to the ship, then repair each system below (or ask Bix at the ship).' : 'Parts you carry count as aboard. Bix installs them when you take off.', { size: 12, col: 'rgba(90,64,48,.6)' })];
  const R = [headBlock('Bix says', '#2a8fa0'), bixSays(bixMood()), gap(6), headBlock("Bix's memory files", '#7a4fc0')];
  SW.planets.forEach((p, i) => {
    const m = p.ship && p.ship.memory, got = profile.memories.includes(p.id);
    R.push(got && m ? textBlock(`File ${i + 1} · ${m.title}: ${m.text}`, { size: 14, after: 8 }) : textBlock(`File ${i + 1} · ▒▒▒▒ corrupted ▒▒▒▒`, { size: 14, col: 'rgba(90,64,48,.4)', after: 8 }));
  });
  R.push(textBlock('More files are out there, past the rings.', { size: 13, col: 'rgba(90,64,48,.5)', hand: true, after: 10 }));
  R.push(headBlock('Systems', '#2a6fb0'));
  // The systems board comes from ship.js (SW.shipSystems.list()); without it, a placeholder.
  if (SW.shipSystems && SW.shipSystems.list) for (const sy of SW.shipSystems.list()) R.push(systemBlock(sy));
  else R.push({ h: () => 92, d(x, y, w) {
    ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(90,64,48,.45)'; ctx.lineWidth = 2; rr(x, y, w, 84, 12); ctx.stroke(); ctx.setLineDash([]);
    font(13, 'normal'); ctx.fillStyle = 'rgba(90,64,48,.6)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('Hull · Engine · Navigation · Shields · Life support', x + 14, y + 22);
    ctx.fillText('Bix: "Full diagnostics coming soon. I\'m shy about my insides."', x + 14, y + 52, w - 28);
    ctx.strokeStyle = OL; ctx.lineWidth = 3;
  } });
  if (SW.shipSystems && SW.shipSystems.routes) { // where the ship can fly next
    const rt = SW.shipSystems.routes().filter(r => !r.current);
    if (rt.length) R.push(gap(6), headBlock('Star routes', '#7a4fc0'));
    for (const r of rt) R.push(textBlock(`${r.done ? '✓' : r.ok ? '➤' : '🔒'} ${r.name}: ${r.title}${!r.ok && r.needs && r.needs.length ? '  ·  needs ' + r.needs.map(n => `${n.name} ${n.have}/${n.level}`).join(', ') : ''}`, { size: 13, col: r.ok ? INK : 'rgba(90,64,48,.55)', after: 6 }));
  }
  twoCols(c, sm, L, R, 'ship');
}

// One row of the systems board: icon, name, level pips, state, Bix's note, repair buttons.
const SYS_COL = { broken: '#d64545', patched: '#e08a1e', fixed: '#2f9e5a', upgraded: '#2a6fb0' };
function systemBlock(sy) {
  const note = textBlock(sy.note || '', { size: 12, col: 'rgba(90,64,48,.75)', indent: 40, after: 0 }), opts = sy.options || [];
  return { h: w => 30 + note.h(w) + opts.length * 32 + 10, d(x, y, w) {
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(90,64,48,.35)'; rr(x, y, w, 30 + note.h(w) + opts.length * 32 + 2, 10); ctx.fillStyle = sy.needed && sy.state === 'broken' ? '#fff0ec' : 'rgba(255,255,255,.5)'; ctx.fill(); ctx.stroke(); ctx.strokeStyle = OL;
    font(20, 'normal'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sy.icon || '⚙', x + 20, y + 17);
    font(14); ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.fillText(sy.name + (sy.needed ? '  ·  needed here' : ''), x + 40, y + 16);
    for (let i = 0; i < 3; i++) { ctx.lineWidth = 1.5; ctx.strokeStyle = INK; rr(x + w - 128 + i * 14, y + 10, 11, 11, 3); fs(i < sy.level ? SYS_COL[sy.state] || '#7dde7d' : '#fff'); }
    font(12); ctx.fillStyle = SYS_COL[sy.state] || INK; ctx.textAlign = 'right'; ctx.fillText(sy.stateLabel || sy.state, x + w - 8, y + 16, 80);
    note.d(x, y + 26, w - 8);
    let oy = y + 30 + note.h(w);
    for (const op of opts) {
      const cost = (op.cost || []).map(c => `${c.name.replace(/^(\d+|an?|the)\s+/i, '')} ${Math.min(c.have, c.n)}/${c.n}`).join(', '), t = `${op.kind === 'fix' ? '🔧' : '🩹'} ${op.label}${cost ? '  (' + cost + ')' : ''}`;
      ctx.lineWidth = 2.5; ctx.strokeStyle = OL; rr(x + 40, oy, w - 50, 26, 9); fs(op.can ? (op.kind === 'fix' ? '#d8f3ff' : '#fff2c4') : '#eee6d6');
      font(12, op.can ? 'bold' : 'normal'); ctx.fillStyle = op.can ? OL : 'rgba(43,35,64,.45)'; ctx.textAlign = 'left'; ctx.fillText(op.can ? t : `${t} · ${op.why || ''}`, x + 50, oy + 14, w - 70);
      uiRects.push({ x: x + 40, y: oy, w: w - 50, h: 26, f: () => { const r = SW.shipSystems.repair(sy.id, op.kind); if (r && r.text) toast(r.text); if (!r || !r.ok) snd('nope'); } });
      oy += 32;
    }
    ctx.lineWidth = 3;
  } };
}

// ---------------------------------------------------------------- touch stick
// Touch: drag anywhere on the world to walk with a floating stick; a quick tap still walks/uses.
const stick = { id: null, on: false, sx: 0, sy: 0, bx: 0, by: 0, kx: 0, ky: 0, x: 0, y: 0 };
const STICK_R = 60;
function stickReset() { stick.id = null; stick.on = false; stick.x = stick.y = 0; }
function stickDown(id, x, y) { Object.assign(stick, { id, on: false, sx: x, sy: y, bx: x, by: y, kx: x, ky: y, x: 0, y: 0 }); }
function stickMove(id, x, y) {
  if (stick.id !== id) return;
  let dx = x - stick.bx, dy = y - stick.by, d = Math.hypot(dx, dy);
  if (!stick.on && d > 16) { stick.on = true; moveT = pend = null; }
  if (!stick.on) return;
  if (d > STICK_R) { stick.bx = x - dx / d * STICK_R; stick.by = y - dy / d * STICK_R; dx = x - stick.bx; dy = y - stick.by; d = STICK_R; } // the base follows the thumb
  stick.kx = x; stick.ky = y; const m = d / STICK_R; stick.x = m < .2 ? 0 : dx / d * m; stick.y = m < .2 ? 0 : dy / d * m;
}
function stickUp(id) { if (stick.id !== id) return false; const tap = !stick.on; const sx = stick.sx, sy = stick.sy; stickReset(); if (tap) worldTap(sx, sy); return true; }
function drawStick() {
  if (!stick.on) return;
  ctx.globalAlpha = .55; ctx.lineWidth = 3; circ(stick.bx, stick.by, STICK_R); fs('rgba(255,250,240,.35)');
  ctx.globalAlpha = .85; circ(stick.bx + stick.x * STICK_R, stick.by + stick.y * STICK_R, 26); fs(Math.hypot(stick.x, stick.y) > .85 ? '#ffd84d' : '#fffaf0'); ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- speech bubbles
// bubble(entity, text, { col, life, radio }) shows a comic bubble over someone's head.
// Bix talks over the radio: his bubbles sit over the player with a zigzag tail.
const bubbles = [];
function bubble(o, t, opt = {}) {
  if (!o || !t) return; t = subName(t);
  for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].o === o) bubbles.splice(i, 1);
  bubbles.push({ o, t, col: opt.col || '#fffaf0', life: opt.life || clamp(1.6 + t.length * .06, 2.2, 6), age: 0, radio: !!opt.radio });
}
const bixBubble = t => bubble(pl, t, { col: '#e6fdff', radio: true });
function headY(o) {
  if (o.tagY) return o.tagY - 10;
  if (o === pl) return 88 + (pl.z || 0);
  return ({ companion: 48, rival: 122 + (o.z || 0), ship: 110 })[o.kind] || (o.look && o.look.kid ? 62 : 82);
}
function updateBubbles(dt) {
  for (const b of bubbles) { b.age += dt; b.life -= dt; } for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].life <= 0) bubbles.splice(i, 1);
  if (G.state !== 'play' || dlg || book) return;
  // barks: locals say something when you walk past (not too often)
  const B = W.P.barks; if (!B) return;
  W.barkT = (W.barkT || 0) - dt; if (W.barkT > 0) return;
  for (const n of W.npcs) {
    const lines = B[n.id]; if (!lines || (n.barkT || 0) > T) continue;
    const d = dist(pl.x, pl.y, n.x, n.y); if (d > 210 || d < 60) continue;
    bubble(n, pick(lines)); n.barkT = T + 16 + Math.random() * 10; W.barkT = 3.5; snd('blip'); return;
  }
}
function drawBubbles() {
  for (const b of bubbles) {
    const o = b.o, pop = Math.min(1, b.age * 6), a = clamp(b.life * 3, 0, 1), sm = VW < 640;
    font(sm ? 14 : 15, 'normal'); const lines = wrap(b.t, 210), w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 24, h = lines.length * 20 + 14;
    const x = o.x, y = o.y - headY(o) - 14;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(.6 + pop * .4, .6 + pop * .4); ctx.lineWidth = 3; ctx.strokeStyle = b.radio ? '#2a8fa0' : OL;
    rr(-w / 2, -h, w, h, 12); ctx.fillStyle = b.col; ctx.fill(); ctx.stroke();
    ctx.beginPath(); // tail
    if (b.radio) { ctx.moveTo(-6, -2); ctx.lineTo(2, 6); ctx.lineTo(-3, 9); ctx.lineTo(4, 16); ctx.stroke(); outlined('📡', -w / 2 + 2, -h + 2, 13, '#fff', 'center'); }
    else { ctx.moveTo(-8, -1.5); ctx.lineTo(0, 12); ctx.lineTo(8, -1.5); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, 12); ctx.lineTo(8, 0); ctx.stroke(); }
    font(sm ? 14 : 15, 'normal'); ctx.fillStyle = b.radio ? '#13414d' : OL; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, 0, -h + 17 + i * 20));
    ctx.restore(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
  }
}

// ---------------------------------------------------------------- once a frame
function updateUI(dt) {
  if (!W || !S) return;
  updateBubbles(dt);
  if (G.state !== 'play') return;
  jCheckT -= dt; if (jCheckT > 0) return; jCheckT = .5;
  const E = journalEntries(); S.jKnown = S.jKnown ?? E.length;  // don't announce entries from an old save
  if (E.length > S.jKnown) { const e = E[E.length - 1]; toast(`📖 Journal: ${e.title}`); S.jKnown = E.length; }
}
