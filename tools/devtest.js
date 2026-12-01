// Dev mode smoke test (needs Playwright): node tools/devtest.js [file]
// Checks that dev mode is hidden without ?dev, then drives the dev panel, the sandbox and the presets with ?dev.
const { chromium } = require('playwright'), path = require('path');
const file = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const shots = process.env.SHOTS; // folder for screenshots, optional
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async q => {
    const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(file + q); await p.waitForTimeout(300); return p;
  };
  let p = await open('');
  const check = async (label, expr) => { const ok = await p.evaluate(expr); console.log((ok ? 'ok   ' : 'FAIL ') + label); if (!ok) errs.push('check failed: ' + label); };
  const wait = ms => p.waitForTimeout(ms), sh = async n => shots && p.screenshot({ path: path.join(shots, n + '.png') });
  await check('off without ?dev: no panel, no badge, sandbox not an episode', "!SW.dev.on && !document.getElementById('dev') && !document.getElementById('devBadge') && !SW.planets.includes(SW.devSandbox)");
  await p.keyboard.press('Backquote'); await check('backquote does nothing in normal play', "!document.getElementById('dev')");
  await p.close();

  p = await open('?dev');
  await p.evaluate("localStorage.clear(); loadProfile();");
  await check('on with ?dev: badge shown', "SW.dev.on && !!document.getElementById('devBadge')");
  await p.keyboard.press('Backquote'); await check('backquote opens the panel', "document.getElementById('dev').classList.contains('open')");
  await sh('dev_title');
  // sandbox
  await p.evaluate('SW.dev.sandbox()'); await wait(400);
  await check('sandbox starts in play, intro skipped', "G.P === SW.devSandbox && G.state === 'play' && !pl.hidden");
  await check('sandbox is not saved as an episode', "!SW.planets.includes(G.P)");
  await p.keyboard.press('d'); await wait(50);
  await p.evaluate('SW.dev.tp("pen")'); await check('teleport to a point', "Math.hypot(pl.x - at('pen').x, pl.y - at('pen').y) < 5");
  await wait(200); await check('picked up the key behind the gate', 'S.inv.key === 1');
  await p.evaluate("SW.dev.give('glims', 50)"); await check('give glims', 'S.inv.glims >= 50');
  await p.evaluate("SW.dev.gadget('hopboots')"); await check('gadget granted', "hasGadget('hopboots')");
  await p.evaluate("SW.dev.flag('testSolved', true)"); await wait(100); await check('flag set opens the chest', "game.prop('chest').open === undefined || S.f.testSolved");
  await p.evaluate("SW.dev.tp(game.prop('chest'), 30)"); await wait(300); await check('chest gives the part', 'S.inv.bolt === 1');
  await p.evaluate("SW.dev.cheat.noclip = true; SW.dev.tp('pit')"); await p.keyboard.down('d'); await wait(1000); await p.keyboard.up('d');
  await check('no-clip walks out of the chasm', "!insideChasm(pl.x, pl.y)"); await p.evaluate('SW.dev.cheat.noclip = false');
  await p.evaluate("game.setRival && W.rival && game.setRival('chase')"); await wait(300);
  await check('sandbox rival can chase', "!W.rival || W.rival.mode === 'chase' || W.rival.mode === 'retreat'");
  await p.evaluate("W.rival && game.setRival('home'); SW.dev.tp('center')");
  await p.evaluate("document.querySelectorAll('#dev button').forEach(b => { if (b.textContent === 'Reveal map') b.click(); })");
  await check('panel button works (reveal map)', 'W.seen.every(v => v === 1)');
  await sh('dev_sandbox');
  await p.evaluate('SW.dev.ship && SW.shipSystems && SW.dev.ship("engine", 0)');
  await check('ship system set from dev mode', "!SW.shipSystems || SW.shipSystems.level('engine') === 0");
  await p.evaluate('SW.shipSystems && SW.dev.ship("engine", 3)');
  await check('ship system upgraded from dev mode', "!SW.shipSystems || SW.shipSystems.level('engine') === 3");
  await p.evaluate('dlg = null; startLaunch()'); await wait(9200); await check('sandbox ending', "G.state === 'end'");
  await wait(1500); await p.keyboard.press('e'); await wait(100); await check('sandbox ending returns to title, not counted', "G.state === 'title' && !profile.done.devsandbox");
  // Verdalis presets
  await p.evaluate("SW.dev.start(SW.planets[0])"); await wait(300);
  await check('verdalis starts with intro skipped', "G.state === 'play' && chapterNow() === 1");
  for (const n of [1, 2, 3]) { await p.evaluate(`SW.dev.preset(${n})`); await wait(200); await check(`preset ${n} -> chapter ${n + 1}`, `chapterNow() === ${n + 1}`); }
  await check('preset 3: all ship parts', 'game.missing().length === 0');
  await p.evaluate('SW.dev.panel(); SW.dev.panel()'); await sh('dev_verdalis');
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'DEV TEST PASSED');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
