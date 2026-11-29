// Headless playthrough of episode 1 (needs Playwright): node tools/playtest.js [file]
// Teleports through every quest step, checks the story flags and that the game reaches the ending with no errors.
const { chromium } = require('playwright'), path = require('path');
const file = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const shots = process.env.SHOTS; // folder for screenshots, optional
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(file); await p.waitForTimeout(300);
  const ev = f => p.evaluate(f), wait = ms => p.waitForTimeout(ms);
  const sh = async n => shots && p.screenshot({ path: path.join(shots, n + '.png') });
  const check = async (label, expr) => { const ok = await ev(expr); console.log((ok ? 'ok   ' : 'FAIL ') + label); if (!ok) errs.push('check failed: ' + label); };
  const closeDlg = async () => { for (let i = 0; i < 40 && await ev('!!dlg'); i++) { if (await ev('!!(dlg && page().o)')) await ev('dlg.ch=999'), await p.keyboard.press('1'); else await p.keyboard.press('e'); await wait(60); } };
  const go = async (o, dy = 40) => { await ev(`(()=>{const o=${o};pl.x=o.x;pl.y=o.y+${dy};})()`); await wait(150); };
  const talk = async (o, ...choices) => { await go(o); await p.keyboard.press('e'); for (const c of choices) { for (let i = 0; i < 20 && await ev('!!(dlg && !page().o)'); i++) { await p.keyboard.press('e'); await wait(40); } await ev('dlg && (dlg.ch=999)'); await p.keyboard.press(String(c)); await wait(80); } await closeDlg(); };
  await ev("localStorage.clear(); loadProfile();");
  await p.keyboard.press('n'); await wait(200);
  if (await ev('ASK_NAME')) { await check('asks for a name', "G.state==='name'"); await sh('00_name'); await p.keyboard.type('ada'); await p.keyboard.press('Enter'); await wait(4300); await check('hero named', "profile.name==='Ada' && SELF.name==='Ada'"); }
  else { await wait(4100); await check('no name prompt (switched off)', "G.state==='intro'"); }
  await sh('01_intro'); await closeDlg(); await wait(300); await sh('01_start');
  await check('intro choice counted a tone', "game.tone('kind') + game.tone('cheeky') === 1");
  await check('intro done, playing', "G.state==='play'");
  for (const it of await ev("W.items.filter(i=>i.id==='scrap'||i.id==='claw').map(i=>[i.x,i.y])")) { await ev(`pl.x=${it[0]};pl.y=${it[1]}`); await wait(120); }
  await closeDlg(); await check('3 plates + claw', "S.inv.scrap===3 && S.f.claw");
  await talk("game.npc('moru')"); await check('met Moru, chapter 2', "S.f.metMoru && chapterNow()===2 && S.inv.glims===10");
  await talk("game.npc('pip')", 1);
  await ev("(()=>{const c=game.prop('c_grove');pl.x=c.x-60;pl.y=c.y;})()"); await wait(100); const cx0 = await ev("game.prop('c_grove').x");
  await p.keyboard.down('d'); await wait(700); await p.keyboard.up('d'); await check('crate pushed', `game.prop('c_grove').x > ${cx0} + 30`);
  await ev("(()=>{const c=game.prop('c_grove'),q=game.prop('p_grove');c.x=c.col.x=q.x;c.y=c.col.y=q.y;pl.x=q.x;pl.y=q.y+120;})()"); await wait(300);
  await check('grove gate opens', "S.f.open_g_grove && game.prop('g_grove').cols.every(c=>c.r===0)");
  await ev("(()=>{const f=game.prop('g_grove').f;pl.x=f.x+Math.cos(f.ga)*(f.r+60);pl.y=f.y+Math.sin(f.ga)*(f.r+60);moveT={x:f.x,y:f.y};})()"); await wait(2500);
  await check('can walk through the open gate', "(f => Math.hypot(pl.x-f.x,pl.y-f.y) < 40)(game.prop('g_grove').f)"); await sh('02a_grove');
  for (const it of await ev("W.items.filter(i=>i.id==='bush').slice(0,5).map(i=>[i.x,i.y])")) { await ev(`pl.x=${it[0]};pl.y=${it[1]}`); await wait(120); }
  await talk("game.npc('pip')"); await check('coil from Pip', "S.inv.coil===1 && S.f.pip===2");
  await talk("game.npc('grob')", 1); await go('W.companion', 20); await wait(200); await check('Nibbles follows', "W.companion.mode==='follow'");
  await ev("W.companion.x=game.npc('grob').x;W.companion.y=game.npc('grob').y+60"); await talk("game.npc('grob')");
  await check('Hop-Boots + companion, chapter 3', "S.f.boots && hasGadget('hopboots') && W.companion.mode==='pal' && chapterNow()===3");
  const g0 = await ev('S.inv.glims'); await talk("game.prop('log1')"); await check('hollow log searched', `S.inv.glims === ${g0} + 6`);
  await go("game.prop('p_garden')", 60); await p.keyboard.press('e'); await wait(100); await closeDlg();
  await ev("(()=>{const c=W.companion,q=game.prop('p_garden');c.x=q.x;c.y=q.y;})()"); await wait(400);
  await check('Nibbles sits, garden opens', "W.companion.sit===game.prop('p_garden') && S.f.open_g_garden");
  await go("game.prop('p_garden')", 60); await p.keyboard.press('e'); await wait(100); await closeDlg(); await check('Nibbles comes back', '!W.companion.sit');
  await go("game.prop('pad_crash')", 0); await wait(100); await go("game.prop('pad_village')", 45); await wait(100);
  await ev("travel(game.prop('pad_crash'))"); await wait(150); await check('pads found, fast travel', "S.f.pad_pad_crash && S.f.pad_pad_village && Math.hypot(pl.x-game.prop('pad_crash').x,pl.y-game.prop('pad_crash').y)<60");
  for (const it of await ev("W.items.filter(i=>i.id==='crystal').map(i=>[i.x,i.y])")) { await ev(`pl.x=${it[0]};pl.y=${it[1]}`); await wait(120); }
  await sh('02_crystals');
  await talk("game.npc('zib')", 2, 1); await check('Fuel Cell bought', "S.inv.fuel===1");
  await ev("(()=>{const o=at({at:'camp',r:340,toward:'crystal'});pl.x=o.x;pl.y=o.y;const k=at('camp');const d=Math.hypot(k.x-o.x,k.y-o.y);pl.dx=(k.x-o.x)/d;pl.dy=(k.y-o.y)/d;})()"); await wait(600); await sh('03_gorge');
  await ev('pl.inv = 4'); // drones orbit at random: skip stealth here so the run is repeatable
  await p.keyboard.press(' '); for (let i = 0; i < 30 && !await ev('game.inside() && !pl.hop'); i++) await wait(100); await check('hopped into the camp', "game.inside()");
  await talk("game.prop('note')", ); await check('read the note', "S.f.read_note");
  await ev("pl.inv=99"); await go("({x:at('camp').x,y:at('camp').y+50})", 50); await sh('04_camp');
  await ev("pressSwitch(game.prop('sw_b'))"); await check('wrong order resets', "!S.f.seq_beacon");
  for (const id of ['sw_y', 'sw_p', 'sw_b']) { await ev(`pressSwitch(game.prop('${id}'))`); await wait(150); }
  await wait(1300); await sh('05_krax'); await closeDlg(); await check('beacon down, Krax chasing', "S.f.beaconOff && W.rival.mode==='chase'");
  await go("game.prop('stash')", 20); await wait(300); await check('Nav Chip from stash', "S.inv.chip===1 && chapterNow()===4");
  await ev("pl.inv=0"); await wait(1500); await sh('06_chase');
  await go("at('village')", 100); await wait(300); await check('chase ends at village', "!S.f.chase && W.rival.mode!=='chase'");
  for (let i = 0; i < 100 && await ev("W.rival.mode==='retreat'"); i++) await wait(100); // Krax walks home first
  await talk("W.rival", 1, 1); await check('Krax befriended', "S.f.kraxFriend");
  await ev("savePlanet()"); await check('progress saved', "!!store.get(planetKey('verdalis'))");
  await go("W.ship", 80); await p.keyboard.press('e'); await wait(1500); await ev('dlg.ch=999'); await p.keyboard.press('1');
  for (let i = 0; i < 12 && await ev('!!dlg'); i++) { await ev('dlg.ch=999'); await p.keyboard.press('e'); await wait(80); }
  await check('ship AI remembers', "game.remembers('verdalis') && G.state==='launch'");
  await wait(4300); await sh('07_launch'); await wait(5000); await sh('08_end');
  await check('ending reached, profile updated', "G.state==='end' && profile.done.verdalis && profile.repBy.verdalis>=4");
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'PLAYTHROUGH PASSED');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
