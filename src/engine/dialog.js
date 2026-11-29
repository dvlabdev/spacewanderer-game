'use strict';
// =====================================================================
//  Dialogue. A conversation is a list of pages:
//    'plain text'                               - the speaker says it
//    { t: 'text', w: SELF }                     - someone else says it (SELF = the player)
//    { t: 'text', f: () => {...} }              - runs f when the player continues
//    { t: 'question', o: [{ t: 'answer', f: () => nextPagesOrNull }] }
//  An answer can carry a tone: { t, tone: 'kind' | 'cheeky' }. Tones are
//  counted in the profile and shape how the galaxy sees the hero.
//  {name} in any text becomes the hero's name.
//  Keep pages short: two or three lines each, never a wall of text.
// =====================================================================
const SELF = { name: 'You', look: 'astro' };
// The ship AI: the voice of the comedy and the hints. It talks through the helmet radio.
const AI = { name: 'Bix', look: 'shipai', tag: '#7ff5ff' };
const TONES = { kind: { icon: '♥', col: '#ff7ad9', label: 'kind' }, cheeky: { icon: '✌', col: '#ffb347', label: 'cheeky' } };
let dlg = null;
// Naming the hero at the start: switched off for now (set true to ask again; the rest of the code is ready).
const ASK_NAME = false;
const heroName = () => (ASK_NAME && typeof profile !== 'undefined' && profile && profile.name) || 'Wanderer';
const subName = t => t.replace(/\{name\}/g, heroName());
function say(who, pages) {
  if (!pages || !pages.length) return;
  dlg = { who, pages: pages.map(p => typeof p === 'string' ? { t: subName(p) } : { ...p, t: subName(p.t), o: p.o && p.o.map(o => ({ ...o, t: subName(o.t) })) }), i: 0, ch: 0, sel: 0 };
}
const page = () => dlg.pages[dlg.i];
function dlgAdvance() {
  const p = page();
  if (dlg.ch < p.t.length) { dlg.ch = p.t.length; return; }
  if (p.o) return dlgChoose(dlg.sel);
  const cur = dlg; if (p.f) p.f(); if (dlg !== cur) return;
  dlg.i++; dlg.ch = 0; dlg.sel = 0; if (dlg.i >= dlg.pages.length) dlg = null;
}
function dlgChoose(k) {
  const p = page(); if (!p.o || !p.o[k]) return;
  if (dlg.ch < p.t.length) { dlg.ch = p.t.length; return; }
  const who = dlg.who, opt = p.o[k], rest = dlg.pages.slice(dlg.i + 1);
  if (opt.tone) { profile.tone = profile.tone || {}; profile.tone[opt.tone] = (profile.tone[opt.tone] || 0) + 1; saveProfile(); }
  const r = opt.f ? opt.f() : null;
  if (G.state !== 'play' && G.state !== 'intro') { dlg = null; return; }
  const next = [...(r || []), ...rest]; // the answer's pages, then whatever came after the question
  if (next.length) say(who, next); else dlg = null;
}
function updateDialog(dt) {
  if (!dlg) return;
  const p = page(), before = dlg.ch | 0; dlg.ch = Math.min(p.t.length, dlg.ch + dt * 55);
  if ((dlg.ch | 0) !== before && (dlg.ch | 0) % 3 === 0) snd('blip');
}
function wrap(t, maxW) {
  const words = t.split(' '), lines = []; let cur = '';
  for (const w of words) { const test = cur ? cur + ' ' + w : w; if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
  if (cur) lines.push(cur); return lines;
}
function drawPortrait(who, cx, cy, size) {
  const sc = size / 96;
  ctx.save(); circ(cx, cy, size / 2);
  ctx.fillStyle = who.look === 'astro' ? '#bfe3ff' : who.look === 'shipai' ? '#3d2f63' : shade((who.look && who.look.col) || '#ffffff', .6); ctx.fill(); ctx.clip();
  if (who.look === 'shipai') drawAIFace(cx, cy + 4 * sc, sc);
  else if (who.look === 'astro') SW.looks.astro({ face: 1 }, cx, cy + 88 * sc, 1.25 * sc);
  else if (who.kind === 'rival') SW.looks[who.style]({ ...who, z: 0, mode: 'awake', moving: false, face: 1 }, cx - 4 * sc, cy + 80 * sc, .9 * sc);
  else SW.looks[who.style || 'blib'](who, cx, cy + 46 * sc + (who.look && who.look.kid ? -6 * sc : 0), 1.35 * sc * (who.look && who.look.kid ? 1.3 : 1), {});
  ctx.restore(); ctx.lineWidth = 4; circ(cx, cy, size / 2); ctx.stroke(); ctx.lineWidth = 3;
}
function drawDialog() {
  const p = page(), who = p.w || dlg.who, sm = VW < 640;
  const bw = Math.min(VW - 20, 760), fsz = sm ? 15 : 17, lh = fsz + 7, por = sm ? 64 : 96;
  font(fsz, 'normal'); const textW = bw - por - 50;
  const full = wrap(p.t, textW), shown = p.t.slice(0, dlg.ch | 0);
  const opts = p.o && dlg.ch >= p.t.length ? p.o : null;
  const bh = Math.max(por + 30, 46 + full.length * lh + (opts ? opts.length * (lh + 12) + 8 : 10));
  const bx = (VW - bw) / 2, by = VH - bh - 14;
  panel(bx, by, bw, bh, '#fffaf0');
  drawPortrait(who, bx + 16 + por / 2, by + 16 + por / 2, por);
  font(sm ? 14 : 16); const nm = who.name, nw = ctx.measureText(nm).width + 22;
  rr(bx + por + 30, by - 14, nw, 28, 12); fs(who.look === 'astro' ? '#ffd84d' : who.tag && typeof who.look === 'string' ? who.tag : (who.tag || (who.look && who.look.col) || '#ffd84d'));
  ctx.fillStyle = OL; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(nm, bx + por + 41, by + 1);
  font(fsz, 'normal'); ctx.fillStyle = OL; ctx.textBaseline = 'top';
  let used = 0; // wrap on the full text so lines don't jump while typing
  full.forEach((ln, i) => { const part = shown.slice(used, used + ln.length); used += ln.length + 1; ctx.fillText(part, bx + por + 34, by + 26 + i * lh); });
  if (opts) {
    let oy = by + 30 + full.length * lh + 4;
    opts.forEach((o, k) => {
      const ox = bx + por + 30, ow = bw - por - 46, oh = lh + 6;
      ctx.lineWidth = 2.5; rr(ox, oy, ow, oh, 10); fs(dlg.sel === k ? '#ffd84d' : '#f1e9ff');
      font(fsz - 1); ctx.fillStyle = OL; ctx.textBaseline = 'middle'; const tn = o.tone && TONES[o.tone], tl = tn ? (sm ? tn.icon : tn.icon + ' ' + tn.label) : '';
      ctx.fillText(`${k + 1}. ${o.t}`, ox + 12, oy + oh / 2 + 1, ow - 24 - (tn ? (sm ? 18 : 74) : 0));
      if (tn) { ctx.textAlign = 'right'; ctx.fillStyle = tn.col; font(fsz - 2); ctx.fillText(tl, ox + ow - 10, oy + oh / 2 + 1); ctx.textAlign = 'left'; }
      uiRects.push({ x: ox, y: oy, w: ow, h: oh, f: () => dlgChoose(k) });
      oy += oh + 6;
    });
    ctx.lineWidth = 3;
  } else if (dlg.ch >= p.t.length) {
    ctx.fillStyle = OL; const ay = by + bh - 16 + Math.sin(T * 6) * 3; ctx.beginPath(); ctx.moveTo(bx + bw - 30, ay - 5); ctx.lineTo(bx + bw - 18, ay - 5); ctx.lineTo(bx + bw - 24, ay + 3); ctx.fill();
  }
}
