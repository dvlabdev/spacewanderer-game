// Headless playthrough of episodes 1 and 2 (needs Playwright): node tools/playtest.js [file]
// Teleports through every quest step, checks the story flags and that each episode reaches its ending with no errors.
// Episode 2 (Frostbite Comet) starts from the Verdalis ending, so the profile (gadgets, ship, saga) carries over for real.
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
  // ---- UI module: the book pages, the touch stick, speech bubbles
  for (const [key, id] of [['j', 'journal'], ['b', 'backpack'], ['m', 'map'], ['p', 'ship']]) { await p.keyboard.press(key); await wait(150); await check(`book opens: ${id}`, `book==='${id}'`); await sh('09_book_' + id); }
  const t0 = await ev('S.t'); await wait(300); await check('book pauses the world', `S.t === ${t0}`);
  await p.keyboard.press('ArrowRight'); await wait(80); await check('arrow turns the page', "book==='journal'");
  await check('journal lists Lumen stories', "journalEntries().filter(e=>e.kind==='lumen').length >= 4");
  await p.keyboard.press('Escape'); await wait(80); await check('book closes', '!book');
  await ev("game.bubble(game.npc('moru'), 'Hello there!')"); await check('speech bubble shown', "bubbles.some(b=>b.o===game.npc('moru'))");
  const sx0 = await ev('pl.x'); await ev("stickDown(7,300,400);stickMove(7,360,400)"); await wait(400); await ev('stickUp(7)');
  await check('touch stick walks', `pl.x > ${sx0} + 40 && !stick.on`);
  await p.setViewportSize({ width: 390, height: 760 }); await ev("isTouch=true"); await wait(200); await sh('10_phone_hud');
  for (const id of ['journal', 'backpack', 'map', 'ship']) { await ev(`openBook('${id}')`); await wait(120); await sh('11_phone_' + id); }
  await ev('closeBook();isTouch=false'); await p.setViewportSize({ width: 1100, height: 700 }); await wait(150);
  // ship systems: board, gating, patch vs proper fix (src/engine/ship.js)
  await check('systems board: 5 systems, hull broken, life support patched', "SW.shipSystems.list().length===5 && SW.shipSystems.level('hull')===0 && SW.shipSystems.level('life')===1");
  await check('cannot leave with broken systems', "!SW.shipSystems.ready()");
  await check('repairs only at the ship', "!SW.shipSystems.repair('hull','patch').ok && SW.shipSystems.level('hull')===0");
  await go("W.ship", 80);
  await check('hull: quick patch', "SW.shipSystems.repair('hull','patch').ok && SW.shipSystems.level('hull')===1 && S.inv.scrap===3");
  await ev("S.inv.glims = Math.max(S.inv.glims, 12)"); const gl = await ev('S.inv.glims');
  await check('nav: proper fix costs 10 glims', `SW.shipSystems.repair('nav','fix').ok && SW.shipSystems.level('nav')===2 && S.inv.glims===${gl}-10`);
  await ev("S.inv.berry = 0");
  await check('engine: proper fix refused without glowberries', "!SW.shipSystems.repair('engine','fix').ok && SW.shipSystems.level('engine')===0");
  await check('routes list the planets', "SW.shipSystems.routes()[0].id==='verdalis' && SW.shipSystems.routes()[0].current");
  await ev("SW.planets.splice(1, 0, { id: 'testia', name: 'Testia', title: 'Test', reach: { shields: 1 } })");
  await check('next planet gates the launch (shields)', "!SW.shipSystems.ready() && SW.shipSystems.list().find(x => x.id==='shields').needed && !SW.shipSystems.routes()[1].ok");
  await ev("SW.planets.splice(1, 1)");
  await ev("openBook('ship')"); await wait(150); await sh('09b_book_ship_systems'); await check('ship page shows repair buttons', "book==='ship' && SW.shipSystems.list().some(x => x.options.some(o => o.can))"); await ev('closeBook()');
  await p.keyboard.press('e'); await wait(400); await ev('dlg.ch=999');
  const eng = await ev("page().o.findIndex(o => /Engine/.test(o.t))"); await check('board offers the engine', `${eng} >= 0`);
  await p.keyboard.press(String(eng + 1)); await wait(150); await ev('dlg.ch=999'); await p.keyboard.press('1'); await wait(150); // quick patch
  await check('engine patched from the dialog', "SW.shipSystems.level('engine')===1 && SW.shipSystems.ready()");
  for (let i = 0; i < 5 && await ev('!!dlg && !page().o'); i++) { await ev('dlg.ch=999'); await p.keyboard.press('e'); await wait(80); }
  await sh('06b_board'); await ev('dlg.ch=999'); await check('launch is the first option', "/Launch/.test(page().o[0].t)"); await p.keyboard.press('1');
  for (let i = 0; i < 12 && await ev('!!dlg'); i++) { await ev('dlg.ch=999'); await p.keyboard.press('e'); await wait(80); }
  await check('ship AI remembers', "game.remembers('verdalis') && G.state==='launch'");
  await wait(4300); await sh('07_launch'); await wait(5000); await sh('08_end');
  await check('ending reached, profile updated', "G.state==='end' && profile.done.verdalis && profile.repBy.verdalis>=4");
  await check('repairs kept in the profile', "profile.ship.hull===1 && profile.ship.nav===2 && profile.ship.engine===1 && profile.ship.shields===0");
  // ================================================================ episode 2: Frostbite Comet
  // Work in progress: only runs when the comet is in the build (node build.js --wip && node tools/playtest.js).
  if (await ev("SW.planets.some(p => p.id === 'frostbite')")) {
  await check('end screen points to the comet', "SW.planets[1].id==='frostbite'");
  await wait(1200); await p.keyboard.press('e'); await wait(4300);
  await check('comet starts with its intro', "G.P.id==='frostbite' && G.state==='intro'");
  await closeDlg(); await wait(300); await sh('20_comet_start');
  await check('comet: playing, Hop-Boots and ship carried over', "G.state==='play' && hasGadget('hopboots') && SW.shipSystems.level('nav')===2 && SW.shipSystems.level('shields')===0");
  await check('Krax befriended is remembered across planets', "game.saga('kraxFriend')===true");
  // slippery ice: you keep gliding after letting go
  await ev("(()=>{const o=at('landing');pl.x=o.x-120;pl.y=o.y;pl.vx=pl.vy=0;})()"); await wait(100);
  await p.keyboard.down('d'); await wait(600); await p.keyboard.up('d'); const gx = await ev('pl.x'); await wait(400);
  await check('ice: you glide after letting go', `pl.x > ${gx} + 25 && iceAt(pl.x, pl.y) !== 'thin'`);
  await ev("(()=>{const o=at('ship');pl.x=o.x+150;pl.y=o.y+60;pl.vx=pl.vy=0;})()"); await wait(100);
  await p.keyboard.down('d'); await wait(300); await p.keyboard.up('d'); const sx1 = await ev('pl.x'); await wait(300);
  await check('snow: you stop at once', `Math.abs(pl.x - ${sx1}) < 3`);
  // chapter 1: Granny Floe, then Gleam barges in
  await talk("game.npc('granny')"); await closeDlg();
  await check('met Granny and Gleam, chapter 2', "S.f.metGranny && S.f.metGleam && chapterNow()===2 && W.rival.mode!=='chase'"); await sh('21_gleam');
  await talk("game.npc('granny')"); await closeDlg(); await check('Heat Lamp from Granny', "hasGadget('heatlamp') && S.f.lamp");
  // Pebble: frozen companion, melted with E
  await go('W.companion', 40); await check('frozen Pebble shows Melt', "near===W.companion && verbOf(W.companion)==='Melt'");
  await p.keyboard.press('e'); await wait(200); await closeDlg();
  await check('Pebble melted and follows', "S.f.melt_pebble && W.companion.mode==='pal'");
  // the bells: Heat Lamp (F) on each, then the lullaby order
  await talk("game.prop('lullaby')"); await check('read the lullaby', 'S.f.read_lullaby');
  for (const id of ['b_low', 'b_mid', 'b_high']) { await ev(`(()=>{const b=game.prop('${id}');pl.x=b.x;pl.y=b.y+60;pl.dx=0;pl.dy=-1;})()`); await wait(80); await p.keyboard.press('f'); await wait(150); }
  await check('Heat Lamp melted all three bells', "['b_low','b_mid','b_high'].every(id => S.f['melt_'+id])"); await sh('22_bells');
  await ev("pressSwitch(game.prop('b_low'))"); await check('wrong bell order resets', "!S.f.seq_bells");
  for (const id of ['b_mid', 'b_low', 'b_high']) { await ev(`pressSwitch(game.prop('${id}'))`); await wait(120); }
  await wait(900); await closeDlg(); await check('bells rung, chapter 3', "S.f.bellsRung && chapterNow()===3");
  // the Rink: melt the crates, slide them onto the heavy plates
  for (const id of ['c_rinkA', 'c_rinkB']) { await go(`game.prop('${id}')`, 50); await p.keyboard.press('e'); await wait(150); await closeDlg(); }
  await check('crates melted', "S.f.melt_c_rinkA && S.f.melt_c_rinkB");
  const shove = async (id, dx, dy, key) => {
    await ev(`(()=>{const c=game.prop('${id}');pl.x=c.x+${dx};pl.y=c.y+${dy};pl.vx=pl.vy=0;})()`); await wait(60);
    await p.keyboard.down(key); await wait(250); await p.keyboard.up(key);
    for (let i = 0; i < 40 && await ev(`!!(game.prop('${id}').vx||game.prop('${id}').vy)`); i++) await wait(80);
    await ev("pl.vx=pl.vy=0");
  };
  await shove('c_rinkA', 44, 0, 'a'); await check('crate A slid onto its plate', "game.prop('p_rinkA').down");
  await shove('c_rinkB', 44, 0, 'a'); await check('crate B stopped at the boulder', "Math.abs(game.prop('c_rinkB').x - 920) < 8");
  await shove('c_rinkB', 0, 44, 'w'); await wait(200); await sh('23_rink');
  await check('both plates down, ice gate open', "game.prop('p_rinkB').down && S.f.open_g_fields");
  await check('Pebble is too light for heavy plates', "!SW.kinds.plate.canInteract(game.prop('p_rinkA'))");
  await talk("game.prop('pedestal')"); await check('the prism is gone: chapter 4', "S.f.saw_pedestal && chapterNow()===4");
  // the Frozen Lake: thin ice, floes, the island
  await talk("game.npc('brr')"); await check('Brr explains the lake', 'S.f.brr');
  await ev("(()=>{const o=at('shore');pl.x=o.x;pl.y=o.y+60;pl.vx=pl.vy=0;})()"); await wait(150); const gl2 = await ev('S.inv.glims');
  await ev("(()=>{const o=at('lake');pl.x=o.x;pl.y=o.y;pl.vx=pl.vy=0;})()"); await wait(600); await check('thin ice cracks under you', "pl.thinT > .3 && iceAt(pl.x,pl.y)==='thin'"); await sh('24_cracks');
  await wait(1400); await check('fell through, back on the shore, lost 2 glims', `pl.thinT===0 && iceAt(pl.x,pl.y)!=='thin' && S.inv.glims===${gl2}-2 && S.f.fell`);
  for (const [f, nx] of [['f1', 'f2'], ['f2', 'f3'], ['f3', 'island']]) { await ev(`(()=>{const o=at('${f}');pl.x=o.x;pl.y=o.y;})()`); await wait(150); await check(`on ${f}: safe, goal points to ${nx}`, `pl.thinT===0 && (q => Math.hypot(goal().o.x-q.x, goal().o.y-q.y) < 5)(at('${nx}'))`); }
  await ev("(()=>{const o=at('island');pl.x=o.x;pl.y=o.y;})()"); await wait(200);
  await go("game.prop('ib_emitter')", 45); await p.keyboard.press('e'); await wait(200); await closeDlg();
  await check('emitter melted out, chapter 5', "S.inv.emitter===1 && chapterNow()===5"); await sh('25_island');
  // the drill camp: hop the gorge, sneak, melt and pull the off-switch, grab the prism, run
  await ev("(()=>{const o=at({at:'camp',r:330,toward:'cathedral'});pl.x=o.x;pl.y=o.y;const k=at('camp');const d=Math.hypot(k.x-o.x,k.y-o.y);pl.dx=(k.x-o.x)/d;pl.dy=(k.y-o.y)/d;})()"); await wait(300);
  await ev('pl.inv = 4'); await p.keyboard.press(' '); for (let i = 0; i < 30 && !await ev('game.inside() && !pl.hop'); i++) await wait(100);
  await check('hopped into the drill camp', 'game.inside()');
  await ev('pl.inv = 99'); await go("game.prop('sw_drill')", 40); await p.keyboard.press('e'); await wait(150); await closeDlg();
  await check('off-switch melted', "S.f.melt_sw_drill && !S.f.drillOff");
  await p.keyboard.press('e'); await wait(1000); await closeDlg(); await sh('26_drill');
  await check('drill off, Polish-bots off', "S.f.drillOff && W.patrols.every(d => d.off)");
  await go("game.prop('stash')", 20); await wait(300); await check('Great Prism grabbed, Gleam chases', "S.inv.prism===1 && W.rival.mode==='chase' && S.f.chase");
  await ev('pl.inv = 0'); await wait(800);
  await go("at('cathedral')", 60); await wait(300); await check('chase ends at the Cathedral, Gleam frozen', "!S.f.chase && W.rival.mode==='stuck' && S.f.gleamStuck && game.frozen(W.rival)"); await sh('27_gleam_stuck');
  await ev("pl.x=W.rival.x;pl.y=W.rival.y+40"); await wait(150); await p.keyboard.press('e'); await wait(200);
  for (let i = 0; i < 20 && await ev('!!(dlg && !page().o)'); i++) { await p.keyboard.press('e'); await wait(40); }
  await ev('dlg && (dlg.ch=999)'); await p.keyboard.press('1'); await wait(100); await closeDlg();
  await check('Gleam melted free (kind answer), saga remembers', "S.f.gleamFreed && S.f.gleamKind && game.saga('gleam')==='respect'");
  // Mitt's shop, then the ship: shields patched or fixed, life support cocoa
  await ev('S.inv.glims += 60'); const gl3 = await ev('S.inv.glims');
  await talk("game.npc('mitt')", 1, 2, 3); await check('bought cocoa and a snowpearl from Mitt', `S.inv.cocoa===1 && S.inv.pearl>=1 && S.inv.glims===${gl3}-18`);
  await ev('S.inv.pearl = 3; S.inv.cocoa = 2'); await go('W.ship', 80);
  await check('shields: proper fix with 3 snowpearls', "SW.shipSystems.repair('shields','fix').ok && SW.shipSystems.level('shields')===2 && S.inv.pearl===0");
  await check('life support: cocoa fix', "SW.shipSystems.repair('life','fix').ok && SW.shipSystems.level('life')===2");
  await check('route to the storm planet would now be open', "SW.shipSystems.canReach({ reach: { shields: 1 } })");
  await p.keyboard.press('e'); await wait(400); await ev('dlg.ch=999'); await check('launch offered', "/Launch/.test(page().o[0].t)"); await p.keyboard.press('1');
  for (let i = 0; i < 12 && await ev('!!dlg'); i++) { await ev('dlg.ch=999'); await p.keyboard.press('e'); await wait(80); }
  await check('Bix remembers the night shift', "game.remembers('frostbite') && G.state==='launch'");
  await wait(9300); await sh('28_comet_end');
  await check('comet ending reached, profile updated', "G.state==='end' && profile.done.frostbite && profile.ship.shields===2 && profile.repBy.frostbite>=6");
  } else console.log('skip episode 2 (work in progress: build with --wip to test it)');
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'PLAYTHROUGH PASSED');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
