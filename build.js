// Space Wanderer build: node build.js
// Concatenates the engine and every planet into ONE playable index.html.
// Also writes dev.html, which loads the source files directly (edit + refresh, no build).
const fs = require('fs'), path = require('path');
const ENGINE = ['core', 'draw', 'world', 'dialog', 'hud', 'ui', 'gadgets', 'ship', 'things', 'dev'];   // game.js is always last. [dev hook] 'dev' = dev mode, only active with ?dev
const root = __dirname, src = p => path.join(root, 'src', p);
// Planets named NN-name.wip.js are work in progress: left out unless you build with --wip (node build.js --wip).
const WIP = process.argv.includes('--wip');
const planets = fs.readdirSync(src('planets')).filter(f => /^\d+-.+\.js$/.test(f) && (WIP || !f.endsWith('.wip.js'))).sort();  // 01-verdalis.js, 02-..., in episode order
const files = [...ENGINE.map(n => `engine/${n}.js`), ...planets.map(p => `planets/${p}`), 'engine/game.js'];
const tpl = fs.readFileSync(src('template.html'), 'utf8');
const body = files.map(f => `// ===== src/${f} =====\n` + fs.readFileSync(src(f), 'utf8').replace(/^'use strict';\n/, '')).join('\n');
fs.writeFileSync(path.join(root, 'index.html'), tpl.replace('<!--SCRIPTS-->', `<script>\n'use strict';\n${body}\n</script>`));
fs.writeFileSync(path.join(root, 'dev.html'), tpl.replace('<!--SCRIPTS-->', files.map(f => `<script src="src/${f}"></script>`).join('\n')));
const kb = (fs.statSync(path.join(root, 'index.html')).size / 1024).toFixed(1);
console.log(`Built index.html (${kb} KB): ${files.length} files, planets: ${planets.join(', ')}`);
