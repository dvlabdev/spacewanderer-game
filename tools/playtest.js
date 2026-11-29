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
  await p.keyboard.press('n'); await wait(4300); await closeDlg(); await wait(300); await sh('01_start');
  await check('intro done, playing', "G.state==='play'");
  for (const it of await ev("W.items.filter(i=>i.id==='scrap'||i.id==='claw').map(i=>[i.x,i.y])")) { await ev(`pl.x=${it[0]};pl.y=${it[1]}`); await wait(120); }
  await closeDlg(); await check('3 plates + claw', "S.inv.scrap===3 && S.f.claw");
  await talk("game.npc('moru')"); await check('met Moru, chapter 2', "S.f.metMoru && chapterNow()===2 && S.inv.glims===10");
  await talk("game.npc('pip')", 1);
  for (const it of await ev("W.items.filter(i=>i.id==='bush').slice(0,5).map(i=>[i.x,i.y])")) { await ev(`pl.x=${it[0]};pl.y=${it[1]}`); await wait(120); }
  await talk("game.npc('pip')"); await check('coil from Pip', "S.inv.coil===1 && S.f.pip===2");
  await talk("game.npc('grob')", 1); await go('W.companion', 20); await wait(200); await check('Nibbles follows', "W.companion.mode==='follow'");
  await ev("W.companion.x=game.npc('grob').x;W.companion.y=game.npc('grob').y+60"); await talk("game.npc('grob')");
  await check('Hop-Boots + companion, chapter 3', "S.f.boots && hasGadget('hopboots') && W.companion.mode==='pal' && chapterNow()===3");
  for (const it of await ev("W.items.filter(i=>i.id==='crystal').map(i=>[i.x,i.y])")) { await ev(`pl.x=${it[0]};pl.y=${it[1]}`); await wait(120); }
  await sh('02_crystals');
  await talk("game.npc('zib')", 2, 1); await check('Fuel Cell bought', "S.inv.fuel===1");
  await ev("(()=>{const o=at({at:'camp',r:340,toward:'crystal'});pl.x=o.x;pl.y=o.y;const k=at('camp');const d=Math.hypot(k.x-o.x,k.y-o.y);pl.dx=(k.x-o.x)/d;pl.dy=(k.y-o.y)/d;})()"); await wait(600); await sh('03_gorge');
  await p.keyboard.press(' '); await wait(800); await check('hopped into the camp', "game.inside()");
  await talk("game.prop('note')", ); await check('read the note', "S.f.read_note");
  await ev("pl.inv=99"); await go("({x:at('camp').x,y:at('camp').y+50})", 50); await sh('04_camp');
  await ev("pressSwitch(game.prop('sw_b'))"); await check('wrong order resets', "!S.f.seq_beacon");
  for (const id of ['sw_y', 'sw_p', 'sw_b']) { await ev(`pressSwitch(game.prop('${id}'))`); await wait(150); }
  await wait(1300); await sh('05_krax'); await closeDlg(); await check('beacon down, Krax chasing', "S.f.beaconOff && W.rival.mode==='chase'");
  await go("game.prop('stash')", 20); await wait(300); await check('Nav Chip from stash', "S.inv.chip===1 && chapterNow()===4");
  await ev("pl.inv=0"); await wait(1500); await sh('06_chase');
  await go("at('village')", 100); await wait(300); await check('chase ends at village', "!S.f.chase && W.rival.mode!=='chase'");
  await ev("savePlanet()"); await check('progress saved', "!!store.get(planetKey('verdalis'))");
  await go("W.ship", 80); await p.keyboard.press('e'); await wait(1500); await ev('dlg.ch=999'); await p.keyboard.press('1');
  await wait(4300); await sh('07_launch'); await wait(5000); await sh('08_end');
  await check('ending reached, profile updated', "G.state==='end' && profile.done.verdalis && profile.repBy.verdalis>=4");
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'PLAYTHROUGH PASSED');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
