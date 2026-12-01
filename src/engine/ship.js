'use strict';
// =====================================================================
//  Ship systems: the board (hull, engine, nav, shields, life support),
//  repairs (a quick patch or a proper fix) and which planets the ship
//  can reach. Systems carry over between planets (profile.ship).
//
//  Levels: 0 broken, 1 patched, 2 fixed, 3 upgraded.
//  - A planet lists what it can repair:   repairs: { hull: { parts: { scrap: 3 }, fix: { crystal: 2 }, patchText, fixText } }
//    "parts" are the planet's part items (kept in the inventory, so game.missing() still works);
//    "fix" is the extra a proper fix costs (spent). A patch needs the parts only.
//  - A planet says what it takes to get there:   reach: { nav: 1 }  (system: minimum level)
//  - You can't leave a planet until its repairs are at least patched AND the
//    next planet's reach is met, so the main route never dead-ends.
//    Main-route planets should only ask for level 1; level 2 is for optional detours.
//  The UI's Ship screen draws from list() / routes() and calls repair(); the ship
//  dialog (talk()) gives the same choices through Bix.
// =====================================================================
SW.shipSystems = (() => {
  const SYSTEMS = [
    { id: 'hull', name: 'Hull', icon: '🛡️', start: 0, notes: [
      'More hole than hull. I can see stars. From the INSIDE.',
      "Patched. It whistles when we go fast. I've named the whistle Gerald.",
      'Smooth, sealed and shiny. Gerald has moved out.',
      'Reinforced. Asteroids bounce off and apologise.'] },
    { id: 'engine', name: 'Engine', icon: '🔥', start: 0, notes: [
      'Cold and sulking. Engines can sulk. Ask any engine.',
      'Patched. It hiccups on takeoff. Hold on to something.',
      'Purring like a giant space cat. A nice one.',
      'Boosted. We could outrun a comet. Politely.'] },
    { id: 'nav', name: 'Navigation', icon: '🧭', start: 0, notes: [
      "No idea where we are. My best guess is 'space'.",
      "Patched. Every planet is 'probably to the left'.",
      'Calibrated. I know where we are AND where the snacks are.',
      'Deep-space charts loaded. I can see the edge of the map.'] },
    { id: 'shields', name: 'Shields', icon: '✨', start: 0, notes: [
      'Offline. Our shield is currently a strongly worded sign.',
      'Patched. They flicker. Mostly on.',
      'Up and humming. Space dust, be gone.',
      'Storm-proof. Bring on the weather.'] },
    { id: 'life', name: 'Life support', icon: '💨', start: 1, notes: [
      'Off. Please hold your breath. For a while.',
      'Patched. The air smells faintly of socks. Breathable socks.',
      'Fresh air with a hint of pine. I added the pine.',
      'Luxury air. There is a tiny breeze. You deserve it.'] },
  ];
  const STATES = ['broken', 'patched', 'fixed', 'upgraded'];
  const LABELS = ['Broken', 'Patched', 'Fixed', 'Upgraded'];
  const byId = id => SYSTEMS.find(x => x.id === id);
  const local = () => (S && S.f) ? (S.f.ship = S.f.ship || {}) : {};          // this planet's repairs (saved with the planet)
  const saved = () => (profile && profile.ship) || {};                          // committed when a planet is finished
  const level = id => Math.max(saved()[id] ?? byId(id).start, local()[id] ?? -1);
  const P = () => (W && W.P) || null;
  const repairs = () => (P() && P().repairs) || {};
  const nextPlanet = () => { const i = SW.planets.indexOf(P()); return i >= 0 ? SW.planets[i + 1] : null; };
  const itemName = (k, n) => { const it = (P() && P().items[k]) || { name: k }; return it.money ? `${n} glims` : n > 1 ? `${n} ${it.name.toLowerCase().replace(/y$/, 'ie').replace(/([^s])$/, '$1s')}` : `${it.part ? 'the ' : 'a '}${it.name}`; };
  const costList = obj => Object.entries(obj || {}).map(([item, n]) => ({ item, name: itemName(item, n), n, have: (S && S.inv[item]) || 0 }));
  const short = obj => costList(obj).filter(c => c.have < c.n);
  const atShip = () => !!(W && W.ship && dist(pl.x, pl.y, W.ship.x, W.ship.y) < 260);

  // What leaving this planet takes: its own repairs patched, plus the next planet's reach.
  function needs() {
    const n = {};
    for (const id in repairs()) n[id] = 1;
    const nx = nextPlanet(); for (const [id, lv] of Object.entries((nx && nx.reach) || {})) n[id] = Math.max(n[id] || 0, lv);
    return n;
  }
  function options(id) {
    const r = repairs()[id], lv = level(id); if (!r) return [];
    const o = [], miss = short(r.parts);
    const why = c => c.length ? `Missing ${listify(c.map(x => itemName(x.item, x.n - x.have)))}` : !atShip() ? 'Go back to the ship' : '';
    if (lv < 1) o.push({ kind: 'patch', label: 'Quick patch', cost: costList(r.parts), can: !why(miss), why: why(miss) });
    if (lv < 2 && r.fix) { const m = [...miss, ...short(r.fix)]; o.push({ kind: 'fix', label: 'Proper fix', cost: [...costList(r.parts), ...costList(r.fix)], can: !why(m), why: why(m) }); }
    return o;
  }

  const api = {
    SYSTEMS, STATES, level,
    list() {
      const nd = W ? needs() : {};
      return SYSTEMS.map(x => { const lv = level(x.id); return { id: x.id, name: x.name, icon: x.icon, level: lv, state: STATES[lv], stateLabel: LABELS[lv], note: x.notes[lv], needed: lv < (nd[x.id] || 0), options: W ? options(x.id) : [] }; });
    },
    // Systems allow launch (parts and story checks are separate).
    ready() { return Object.entries(needs()).every(([id, lv]) => level(id) >= lv); },
    blocking() { // the first unmet need, worded by Bix
      for (const [id, lv] of Object.entries(needs())) if (level(id) < lv) {
        const nx = nextPlanet(), x = byId(id);
        if (repairs()[id]) return `The ${x.name.toLowerCase()} still needs fixing before we can leave.`;
        return `We can't reach ${nx ? nx.name : 'the next planet'} with the ${x.name.toLowerCase()} ${STATES[level(id)]}. We need it ${STATES[lv]}.`;
      }
      return null;
    },
    repair(id, kind) {
      const r = repairs()[id], o = options(id).find(q => q.kind === kind);
      if (!r || !o) return { ok: false, text: 'Nothing to repair there.' };
      if (!o.can) { snd('nope'); return { ok: false, text: o.why }; }
      if (kind === 'fix') for (const [k, n] of Object.entries(r.fix)) game.take(k, n);
      local()[id] = Math.max(local()[id] ?? -1, kind === 'fix' ? 2 : 1);
      const x = byId(id), text = subName((kind === 'fix' ? r.fixText : r.patchText) || x.notes[level(id)]);
      snd('quest'); toast(`${x.name}: ${LABELS[level(id)].toLowerCase()}!`);
      if (W.ship) burst(W.ship.x, W.ship.y - 40, kind === 'fix' ? '#7ff5ff' : '#ffd84d', 20);
      if (!dlg) floatText(`${AI.name}: ${text}`, '#7ff5ff'); // in the ship dialog Bix says it anyway
      return { ok: true, text };
    },
    // Planets for the map: which ones the ship can reach right now.
    routes() {
      return SW.planets.map(p => {
        const nd = Object.entries(p.reach || {}).map(([id, lv]) => ({ id, name: byId(id).name, level: lv, have: level(id) }));
        return { id: p.id, name: p.name, title: p.title, current: p === P(), done: !!(profile && profile.done[p.id]), ok: nd.every(n => n.have >= n.level), needs: nd };
      });
    },
    canReach: p => Object.entries((p && p.reach) || {}).every(([id, lv]) => level(id) >= lv),
    // One line for launch talk: "Hull patched, engine fixed, navigation patched."
    report(ids = Object.keys(repairs())) { const t = ids.map(id => `${byId(id).name} ${STATES[level(id)]}`).join(', '); return t ? t[0].toUpperCase() + t.slice(1).toLowerCase() + '.' : ''; },
    // A story reward can raise a system (e.g. an upgrade from a grateful local).
    grant(id, lv = 3) { local()[id] = Math.max(local()[id] ?? -1, lv); toast(`${byId(id).name}: ${LABELS[level(id)].toLowerCase()}!`); snd('quest'); },
    // Set a system directly (dev tools, story events like a new crash). v: 0-3 or 'broken' | 'patched' | 'fixed' | 'upgraded'.
    set(id, v) {
      const lv = typeof v === 'number' ? clamp(v | 0, 0, 3) : STATES.indexOf(v); if (!byId(id) || lv < 0) return false;
      if (S && S.f) local()[id] = lv; if (profile) { profile.ship = profile.ship || {}; profile.ship[id] = lv; saveProfile(); } return true;
    },
    // Called when a planet is finished: keep its repairs.
    commit() { if (!profile) return; profile.ship = profile.ship || {}; for (const x of SYSTEMS) profile.ship[x.id] = level(x.id); },

    // ---- the ship dialog (Check at the ship): Bix walks you through the board
    talk() {
      const Q = P(), L = api.list().filter(x => x.options.length), nd = needs();
      const fixable = L.filter(x => x.options.some(o => o.can)), ready = api.ready();
      const miss = game.missing();
      if (!fixable.length && !ready) {
        const parts = miss.length ? `still missing ${listify(miss)}` : '';
        return [{ w: AI, t: `Diagnostics: ${parts || api.blocking()}${parts ? ". I'd fetch them myself, but... no legs." : ''}` }];
      }
      const o = [];
      if (ready) o.push({ t: 'Launch!', f: () => {
        const block = Q.ship.canLaunch && Q.ship.canLaunch(S, game); if (block) return [{ w: AI, t: block }];
        const lt = Q.ship.launchTalk; return [...(lt ? lt(S, game) : []), { w: AI, t: Q.ship.launchLine || 'Engines on. Hold on to your helmet!', f: startLaunch }];
      } });
      for (const x of L) o.push({ t: `${x.icon} ${x.name}: ${x.stateLabel.toLowerCase()}${x.level < (nd[x.id] || 0) ? '' : ' (could be better)'}`, f: () => api.ask(x.id) });
      o.push({ t: 'Not yet.', f: () => null });
      const head = ready ? (miss.length ? 'We can fly! ' : (Q.ship.ready && !Object.values(local()).length ? Q.ship.ready + ' ' : 'Systems check! ')) + 'Launch, or tinker some more?'
        : Q.ship.ready && !Object.values(local()).length && !miss.length ? Q.ship.ready : 'Systems board. What shall we fix?';
      return [{ w: AI, t: head, o }];
    },
    ask(id) {
      const x = byId(id), r = repairs()[id], ops = options(id), o = [];
      for (const q of ops) {
        const extra = q.kind === 'fix' ? costList(r.fix).map(c => c.name) : [];
        o.push({ t: q.kind === 'patch' ? 'Quick patch' : `Proper fix (${listify(extra)})${q.can ? '' : ' - ' + q.why.toLowerCase()}`, f: () => {
          const res = api.repair(id, q.kind); return [{ w: AI, t: res.ok ? res.text : `${res.text}. ${pick(['Shiny things cost shiny things.', 'Come back with the goods!'])}` }, ...api.talk()];
        } });
      }
      o.push({ t: 'Back', f: () => api.talk() });
      const fixTo = r.fix ? ` A proper fix with ${listify(costList(r.fix).map(c => c.name))} lasts.` : '';
      return [{ w: AI, t: `${x.name}: ${x.notes[level(id)]}${level(id) < 1 ? ' A quick patch gets us flying.' : ''}${fixTo}`, o }];
    },
  };
  return api;
})();
