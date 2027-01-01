// Broke Astro Miner Simulator rules: pure and seeded (no DOM, no drawing), so every requirement is measured headless and the server can run the same file.
export const PROTO = 3;   // the shared arena's version: a server that says a higher number than the page knows makes the page offer a reload
export const W = 2840, H = 2840, DT = 1 / 60;   // 18 % wider than before: the extra room is the middle (two giants) and the rim
export const RULES = {};   // other worlds hang their own ground rules here by name (w.world; see themes.js): none is set in space
export const BAR = 10, PICK = 16, MAGNET = 90, ROCKS = 54, GEM_LIFE = 90;
export const STATS = ['shield', 'energy', 'speed', 'turn', 'damage', 'fire'];
// ship classes: a gun is [sideways offset, angle, damage share, bolt speed]; one volley costs `cost` energy
export const CLASSES = {
  cinder: {name: 'Rustbucket', tier: 1, hull: 60, r: 12, half: 17, pace: 1, cost: 8, next: ['kite', 'maul', 'mole', 'needle', 'blunder'], regen: 20, drill: 1, hold: BAR, about: 'one bolt', guns: [[0, 0, 1, 520]],
    shape: [[16, 0], [-12, 10], [-6, 0], [-12, -10]]},
  kite: {name: 'Skimmer', tier: 2, hull: 95, r: 15, half: 24, pace: 1.12, cost: 11, next: ['heron', 'hornet'], regen: 42, drill: .97, hold: 6, about: 'quick, twin bolts', guns: [[-8, 0, .85, 580], [8, 0, .85, 580]],
    shape: [[20, 0], [2, 5], [-8, 18], [-14, 15], [-8, 3], [-14, 0], [-8, -3], [-14, -15], [-8, -18], [2, -5]]},
  maul: {name: 'Bruiser', tier: 2, hull: 135, r: 17, half: 28, pace: .98, cost: 14, next: ['bastion', 'disco'], regen: 54, drill: 1, hold: 6, about: 'tough, one heavy slug', guns: [[0, 0, 1.8, 430]],
    shape: [[14, 6], [18, 11], [-2, 14], [-16, 11], [-12, 0], [-16, -11], [-2, -14], [18, -11], [14, -6]]},
  heron: {name: 'Gunfan', tier: 3, hull: 150, r: 18, half: 32, pace: 1.15, cost: 14, next: [], regen: 70, drill: 1.25, hold: 44, about: 'three-way fan', guns: [[0, -.16, .8, 600], [0, 0, 1, 600], [0, .16, .8, 600]],
    shape: [[26, 0], [6, 4], [2, 22], [-6, 24], [-6, 6], [-18, 9], [-13, 0], [-18, -9], [-6, -6], [-6, -24], [2, -22], [6, -4]]},
  bastion: {name: 'Tin fortress', tier: 3, hull: 168, r: 22, half: 38, pace: .95, cost: 22, next: [], regen: 85, drill: 2.2, hold: 44, about: 'armoured, two slugs and a tail gun', guns: [[-12, 0, 1.1, 440], [12, 0, 1.1, 440], [0, Math.PI, 1.2, 440]],
    shape: [[20, 8], [20, 16], [-4, 22], [-20, 16], [-24, 0], [-20, -16], [-4, -22], [20, -16], [20, -8], [6, 0]]},
  // the rest of the yard (12-30). rate: how much slower (or faster) than the usual gun, life: how long a bolt flies, keep: how close it likes to fight,
  // ore: what its bolts do to rock when that is not its drill, pierce: how many rocks a bolt goes through, seek: how hard it steers after a ship, pull: how much wider its magnet reaches. Weights come from checks/ship-balance.mjs
  mole: {name: 'Digger', tier: 2, hull: 170, r: 17, half: 27, pace: .98, cost: 9, next: ['crab', 'bastion'], regen: 46, drill: 1.6, pull: 1.4, hold: 14, about: 'mines fast, wide magnet, small gun', guns: [[0, 0, 1.27, 500]],
    shape: [[20, 0], [10, 9], [-2, 13], [-15, 12], [-13, 0], [-15, -12], [-2, -13], [10, -9]]},
  needle: {name: 'Long Shot', tier: 2, hull: 120, r: 14, half: 29, pace: 1.04, cost: 22, next: ['rail', 'heron'], regen: 46, drill: .9, ore: 1.05, hold: 6, rate: 2.3, life: .85, keep: 330, about: 'slow gun, very long reach', guns: [[0, 0, 3.6, 860]],
    shape: [[29, 0], [8, 3], [-4, 9], [-14, 12], [-10, 3], [-18, 0], [-10, -3], [-14, -12], [-4, -9], [8, -3]]},
  blunder: {name: 'Blunderbus', tier: 2, hull: 180, r: 17, half: 27, pace: 1.06, cost: 15, next: ['disco', 'hornet'], regen: 50, drill: 1, ore: .66, hold: 6, rate: 1.5, life: .54, keep: 90, about: 'five pellets, best up close', guns: [[0, -.24, .79, 520], [0, -.12, .79, 540], [0, 0, .79, 560], [0, .12, .79, 540], [0, .24, .79, 520]],
    shape: [[17, 10], [14, 13], [-16, 13], [-18, 8], [-18, -8], [-16, -13], [14, -13], [17, -10]]},
  hornet: {name: 'Hornet', tier: 3, hull: 160, r: 17, half: 30, pace: 1.12, cost: 15, next: [], regen: 72, drill: 1.2, ore: 1.52, hold: 44, rate: 1.35, life: 1.7, seek: 3.6, keep: 260, about: 'stings that follow their target', guns: [[-10, -.16, 1.52, 430], [10, .16, 1.52, 430]],
    shape: [[24, 0], [12, 7], [6, 22], [-6, 20], [-2, 7], [-24, 3], [-24, -3], [-2, -7], [-6, -20], [6, -22], [12, -7]]},
  disco: {name: 'Disco Ball', tier: 3, hull: 160, r: 21, half: 26, pace: 1.02, cost: 20, next: [], regen: 80, drill: 1.4, ore: 3.8, hold: 44, rate: 1.6, life: .8, keep: 110, about: 'shoots all ways at once', guns: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [0, k * Math.PI / 4, k ? .74 : 1.5, 470]),
    shape: [[24, 0], [17, 17], [0, 24], [-17, 17], [-24, 0], [-17, -17], [0, -24], [17, -17]]},
  rail: {name: 'Gold Toothpick', tier: 3, hull: 152, r: 16, half: 36, pace: 1.06, cost: 34, next: [], regen: 78, drill: 1.1, ore: 2.1, hold: 44, rate: 2.7, life: .8, pierce: 3, keep: 360, about: 'one huge bolt, goes through rocks', guns: [[0, 0, 4.3, 1000]],
    shape: [[36, 0], [10, 4], [2, 14], [-16, 16], [-12, 5], [-24, 0], [-12, -5], [-16, -16], [2, -14], [10, -4]]},
  crab: {name: 'Money Grabber', tier: 3, hull: 185, r: 22, half: 32, pace: .97, cost: 16, next: [], regen: 80, drill: 2.2, ore: 2.7, pull: 1.5, hold: 60, about: 'eats rocks whole, huge magnet', guns: [[-13, 0, .76, 480], [13, 0, .76, 480]],
    shape: [[28, 8], [30, 16], [18, 21], [4, 17], [-18, 19], [-22, 0], [-18, -19], [4, -17], [18, -21], [30, -16], [28, -8], [12, 0]]},
};
export const cap = (s) => CLASSES[s.cls].tier + 1;
export const maxed = (s) => STATS.every((k) => s.stat[k] >= cap(s));
export function evolve(w, s, id) {
  if (!maxed(s) || !CLASSES[s.cls].next.includes(id)) return false;
  s.cls = id; for (const k of STATS) s.stat[k] = 0; refill(s); return true;
}
// technologies are a captain's for good: they survive refits and wrecks
export const TECH = {
  lodestone: {name: 'Magnet gloves', about: 'gems are pulled from further off', cost: 25, needs: []},
  lattice: {name: 'Duct-tape shields', about: 'a third more shield', cost: 35, needs: []},
  terraces: {name: 'Bunk beds', about: 'your worlds hold two more people', cost: 35, needs: []},
  longburn: {name: 'Questionable fuel', about: 'more thrust', cost: 50, needs: ['lodestone']},
  coldcells: {name: 'Thrift batteries', about: 'shots cost a quarter less energy', cost: 60, needs: ['lattice']},
  quickforge: {name: 'Unpaid overtime', about: 'your worlds work a third faster', cost: 60, needs: ['terraces']},
  charter: {name: 'Fine print', about: 'your worlds are dearer to take', cost: 80, needs: ['terraces', 'lattice']},
};
const has = (o, k) => !!o.tech && o.tech.includes(k);
export const magnet = (s) => MAGNET * (has(s, 'lodestone') ? 1.6 : 1) * (CLASSES[s.cls].pull || 1);
export const open = (s) => Object.keys(TECH).filter((k) => !has(s, k) && TECH[k].needs.every((n) => has(s, n)));
export const science = (w, s) => w.worlds.reduce((n, p) => p.owner === s.id ? n + p.pop * .04 * (1 + 1.5 * (p.levels.lab || 0)) : n, 0);
function study(w, s, dt) {
  const rate = science(w, s);
  if (!rate) return;
  if (!s.studying) s.studying = open(s)[0] || null;
  if (!s.studying) return;
  s.science += rate * dt;
  if (s.science >= TECH[s.studying].cost) { s.science -= TECH[s.studying].cost; s.tech.push(s.studying); s.studying = open(s)[0] || null; say(w, 'learned', s, s.id); }
}
// a bolt strikes anywhere along the hull: r is half its width, half is how far the nose and tail reach
export function strikes(s, b) {
  const k = CLASSES[s.cls], [dx, dy] = delta(s.x, s.y, b.x, b.y), c = Math.cos(s.a), n = Math.sin(s.a);
  return Math.hypot(Math.max(0, Math.abs(dx * c + dy * n) - (k.half - k.r)), dy * c - dx * n) < k.r + 3;
}
// speed and turn by mark: [fresh, per upgrade]. A new mark starts about where the maxed one below ended
const AGILE = [[1, .18], [1.25, .075], [1.38, .07]], AGILE_TURN = [[1, .18], [1.25, .07], [1.38, .06]];   // thrust steps are felt; turning stays inside what the refit rules allow   // every step is felt: 12% or more at every mark (RJ: 'I upgraded fully, I didn't see anything happen')
// every number a captain's ship has, with the raised stats applied
export function stats(s) {
  const v = s.stat, k = CLASSES[s.cls], big = 1 + .25 * (k.tier - 1), [base, per] = AGILE[k.tier - 1], [tbase, tper] = AGILE_TURN[k.tier - 1];
  return {hullMax: k.hull, radius: k.r, shieldMax: 40 * big * (1 + .25 * v.shield) * (has(s, 'lattice') ? 4 / 3 : 1), shieldRegen: 6 * big * (1 + .25 * v.shield),
    energyMax: 100 * big * (1 + .25 * v.energy), energyRegen: k.regen * (1 + .25 * v.energy), accel: 260 * k.pace * (base + per * v.speed) * (has(s, 'longburn') ? 1.15 : 1),
    turnRate: 3.5 * Math.sqrt(k.pace) * (tbase + tper * v.turn), damage: 10 * (1 + .15 * v.damage), cooldown: .28 * (k.rate || 1) / (1 + .12 * v.fire), cost: k.cost * (has(s, 'coldcells') ? .75 : 1)};
}
export const SHIELD_WAIT = 3, MEND_WAIT = 10, MEND = 2;
export function refill(s) { const m = stats(s); s.hp = m.hullMax; s.shield = m.shieldMax; s.energy = m.energyMax; }
const say = (w, k, o, by, r) => {   // r: how big the thing was, for a burst
  w.events.push({k, x: o.x, y: o.y, by, r, ...(o.n !== undefined && o.lock !== undefined ? {n: o.n, lock: o.lock} : {})});
  if ((k === 'break' || k === 'carve') && by != null) { const sh = w.ships.find((q) => q.id === by); if (sh) sh.broke = (sh.broke || 0) + 1; }   // events live for one step; the lesson reads this count, which stays
};
export function hurt(w, s, dmg, by = null) {
  if (s.safe > 0 || s.hp <= 0) return;
  if (by === 'scrap') dmg = Math.min(dmg, Math.max(0, s.hp + (s.shield || 0) - 2));   // the first fight can bruise, never wreck
  if (w.rts && !s.bot && w.t - (s.wrecked ?? -1e9) < AGAIN) dmg = Math.min(dmg, Math.max(0, s.hp + s.shield - 1));   // solo: nobody is wrecked twice in a row before he could get away
  say(w, 'hurt', s, s.id);
  const soak = Math.min(s.shield, dmg); s.shield -= soak; s.hp = Math.max(0, s.hp - (dmg - soak));
  s.lastBy = by || (s.calm < 5 ? s.lastBy : null); s.calm = 0; // a rock long after a fight is not the other captain's doing
}
export function spend(w, s, k) { if (!STATS.includes(k) || s.points < 1 || s.stat[k] >= cap(s)) return false; s.points--; s.stat[k]++; return true; }
// the dice live in the world (w.rs), so a world is plain data: it can be saved, sent and replayed
const rnd = (w) => (w.rs = (w.rs * 16807) % 2147483647) / 2147483647;
export const wrap = (v, m) => ((v % m) + m) % m;
// shortest way from a to b on the wrapping arena
export const delta = (ax, ay, bx, by) => [wrap(bx - ax + W / 2, W) - W / 2, wrap(by - ay + H / 2, H) - H / 2];
export const dist = (a, b) => Math.hypot(...delta(a.x, a.y, b.x, b.y));
export const toughness = (o) => o.r * .45;
export const GIANT_AT = [[-380, 0], [380, 0]];   // two giants from the first second, either side of the middle, equally far from the map's centre
function newRock(w, x, y) { return {x, y, r: 16 + rnd(w) * 34, vx: (rnd(w) - .5) * 30, vy: (rnd(w) - .5) * 30}; }
export const CLAIM = 20, REACH = 16; // you unload by flying over the world, not by passing near it
const EXTRA = ['Couch', 'Garage', 'Van', 'Tent', 'Attic', 'Shed', 'Cardboard Box', 'Sofa Bed', 'Car Park', 'Storage Unit', 'Lean-To', 'Bus Stop'];
const WORLDS = ['Overdraft', 'Pawnshop', 'Mildew', 'Sunk Cost', 'Gristle', 'Dead End', 'Escrow'];
// worlds are dealt well apart and clear of the middle, where new captains start
function dealWorlds(w) {
  const out = [];
  for (let k = 0; out.length < WORLDS.length && k < 4000; k++) {
    const p = {x: rnd(w) * W, y: rnd(w) * H};
    if (dist(p, {x: W / 2, y: H / 2}) < 320 || GIANT_AT.some((g) => dist(p, {x: W / 2 + g[0], y: H / 2 + g[1]}) < 560) || out.some((q) => dist(p, q) < (k < 3000 ? 560 : 420))) continue;
    out.push({id: 'w' + out.length, name: WORLDS[out.length], x: p.x, y: p.y, r: 34 + Math.floor(rnd(w) * 22), owner: null, claim: {}, pop: 0, stock: 0, build: 'foundry', levels: {}, cool: 0});
  }
  return out;
}
export const need = (w, s, p) => w.rts && !s.bot ? asks(p, s.id, true) : Math.ceil(price(p) * (s.bot && w.gentle ? GENTLE_CLAIM : 1)); // the solo captains are slower to pay for a world
// solo, your side: the price stands still from your first gem until the world is yours, and it is never more than TAKE_MAX
export const TAKE_MAX = 40, BANK_WAIT = 1, BACK = 45;   // BANK_WAIT: over a world with an empty hold, so long until your bank goes on paying; BACK: seconds a world taken from the leader puts on his countdown
export const asks = (p, me, rts = false) => rts ? p.fixed?.[me] ?? Math.min(TAKE_MAX, price(p)) : price(p);
export const heldBy = (w, id) => w.worlds.filter((p) => p.owner === id && !p.home).length;
const solo = (w, s) => !!w.rts && !!s && !s.bot;
export const GENTLE_CLAIM = 1.6, GENTLE_HOLD = 2;
export const price = (p) => CLAIM + 4 * Math.floor(p.pop) + (has(p, 'charter') ? 10 : 0);
export const BUILDS = {
  foundry: {name: 'Sweatshop', cost: 30, about: 'more industry'},
  battery: {name: 'Cranky gun', cost: 40, about: 'fires on strangers'},
  lab: {name: 'Garage lab', cost: 45, about: 'research'},
  yard: {name: 'Dockyard', cost: 40, about: 'a guard ship'},
};
export const MAX_LEVEL = 3;
const full = (p) => Object.keys(BUILDS).every((k) => (p.levels[k] || 0) >= MAX_LEVEL);
export const maxPop = (p) => 3 + Math.floor((p.r - 34) / 5) + (has(p, 'terraces') ? 2 : 0);
export const industry = (p) => .5 * p.pop * (1 + .35 * (p.levels.foundry || 0)) * (has(p, 'quickforge') ? 4 / 3 : 1);
export const cost = (p, k = p.build) => BUILDS[k].cost * 3 * ((p.levels[k] || 0) + 1);
// the planet as a base (solo; the page sets w.rts): gems flown home are banked, and everything is bought with them on your world.
// Engineering Bay first (it sells the ship upgrades), Gun Tower for rent day, Shipyard for guard ships and new hulls, and the planet's own stage opens the next tier.
export const BASE = {
  bay: {name: 'Engineering Bay', about: 'unlocks ship upgrades', price: [12], needs: null},
  tower: {name: 'Gun Tower', about: 'shoots repo men and raiders', price: [18, 35, 60], needs: 'bay', key: 'battery'},
  yard: {name: 'Shipyard', about: 'a guard ship, and bigger ships to buy', price: [28, 45, 70], needs: 'bay', key: 'yard'},
  planet: {name: 'Upgrade planet', about: 'opens the next tier', price: [40, 90], needs: ['bay', 'yard']},
};
export const STAGES = ['Outpost', 'Town', 'City'];
// the worlds you capture pay and each carries one gift, written on it before you take it (solo, w.rts)
export const GIFTS = {mine: {name: 'rich mine', about: 'pays double', icon: 'mine'}, gun: {name: 'gun world', about: 'a tower stands there from the start', icon: 'gun'}, dock: {name: 'dock world', about: 'one guard ship more', icon: 'dock'}, school: {name: 'school world', about: 'ship upgrades 25% cheaper', icon: 'school'}};
export const GIFT_KEYS = ['mine', 'gun', 'dock', 'school'], INCOME = 0.1;   // gems a second from every captured world (before its gift)
export const giftOf = (p) => p.home ? null : GIFT_KEYS[(parseInt(String(p.id).slice(1), 10) || 0) % 4];
export const incomeOf = (w, id) => w.worlds.filter((p) => p.owner === id && !p.home).reduce((n, p) => n + INCOME * (giftOf(p) === 'mine' ? 2 : 1), 0);
const school = (w, s) => w.worlds.some((p) => p.owner === s.id && !p.home && giftOf(p) === 'school') ? .75 : 1;
// MINER BOTS (tiny block helpers) and the HARVESTER (a scoop platform): see stepMiners
export const SCRAP = {at: [60, 75], dist: 520, out: 900, rush: 430, hold: 230, hp: 50, fireEvery: 9, wind: .5, dmg: 2.5, speed: 150, bolt: 300, side: 2, sway: 1.6, lead: 1, volley: 4, quick: 1.6, leave: 45, prize: 10, again: {wait: 25, volley: 1, side: .9, hp: 40, dmg: 2, fireEvery: 4}};   // it swings from side to side (side, sway), so it takes some aiming; it opens with a volley (quick), so even a short fight costs some shield, and then slows down: the newcomer's first fight: one weak scrap drone, shown 2 s ahead, never kills
export const MINER = {free: 2, max: 8, cost: 4, speed: 230, rest: 20, hop: .35, hp: 2, reach: 230, harvCost: 30, bankEvery: 1, drill: 1.5, harvHp: 350, harvRebuild: 20, hack: .6, pull: 60};
export const nBots = (s) => s.nbots ?? MINER.free;
export const UP = [6, 10, 16, 24], HULL = {2: 40, 3: 90}, GUARD_BACK = 25;
export const baseOf = (w, s) => homeOf(w, s) || w.worlds.find((p) => p.owner === s.id) || null;
export const stage = (p) => p?.levels.stage || 1;
// what you can spend at home: the gems still aboard and the bank are one purse, so docking and buying at once is no trap
// solo: you build on the world of yours you are parked at; away from them all, the shop is your home's
export const siteOf = (w, s) => (w.rts && w.worlds.filter((p) => p.owner === s.id && dist(p, s) < p.r + 70).sort((a, b) => dist(a, s) - dist(b, s))[0]) || baseOf(w, s);
export const atBase = (w, s) => { const p = siteOf(w, s); return !!p && dist(p, s) < p.r + 70; };
export const purse = (w, s) => (s.bank || 0) + (atBase(w, s) ? s.bar || 0 : 0);
// what is for sale right now, in the order it is shown; why says what is in the way (null: it can be bought)
export function shop(w, s, p = siteOf(w, s)) {
  const home = baseOf(w, s), out = [], bank = purse(w, s);
  if (!p) return out;
  const L = home.levels, st = stage(home), add = (id, o) => out.push({id, ...o, why: o.done ? 'done' : o.lock || (bank < o.cost ? `${o.cost - bank} more gems` : null)});
  const have = (k) => k === 'bay' ? L.bay || 0 : p.levels[BASE[k].key] || 0;   // a tower and a yard belong to the world they stand on; the bay and the planet's stage are read from home
  for (const k of p === home ? ['bay', 'tower', 'yard'] : ['tower', 'yard']) {
    const b = BASE[k], n = have(k), top = b.price.length, done = n >= top;
    add(k, {group: 'build', name: b.name, about: b.about, level: n, top, done, cost: b.price[Math.min(n, top - 1)],
      lock: b.needs && !L.bay ? 'build the Engineering Bay first' : !done && n >= st ? `needs a ${STAGES[n]}` : null});
  }
  if (p === home) add('planet', {group: 'build', name: st < 3 ? `Grow into a ${STAGES[st]}` : STAGES[2], about: BASE.planet.about, level: st, top: 3, done: st >= 3, cost: BASE.planet.price[Math.min(st - 1, 1)],
    lock: !L.bay ? 'build the Engineering Bay first' : st === 2 && !L.yard ? 'build a Shipyard first' : null});
  for (const k of STATS) {
    const n = s.stat[k], top = cap(s);
    add('up:' + k, {group: 'ship', name: k[0].toUpperCase() + k.slice(1), level: n, top, done: n >= top, cost: Math.ceil(UP[Math.min(n, 3)] * CLASSES[s.cls].tier * school(w, s)), lock: L.bay ? null : 'needs the Engineering Bay'});
  }
  add('bot', {group: 'ship', name: 'Miner bot', about: 'hops out while you hold MINE and hauls gems', level: nBots(s), top: MINER.max, done: nBots(s) >= MINER.max, cost: MINER.cost, lock: L.bay ? null : 'needs the Engineering Bay'});
  add('harvester', {group: 'build', name: 'Harvester', about: 'set it down by a rock: its bots mine and bank for you', done: !!(s.carryHarv || w.harvs.some((h) => h.by === s.id)), cost: MINER.harvCost, lock: !L.bay ? 'build the Engineering Bay first' : null});
  for (const id of CLASSES[s.cls].next) {
    const c = CLASSES[id];
    add('ship:' + id, {group: 'hull', name: c.name, about: c.about, done: false, cost: HULL[c.tier], lock: !L.yard ? 'needs a Shipyard' : st < c.tier ? `needs a ${STAGES[c.tier - 1]}` : null});
  }
  return out;
}
export function buy(w, s, id) {
  const p = siteOf(w, s), it = shop(w, s, p).find((q) => q.id === id);
  if (!it || it.why || s.hp <= 0) return false;
  { const hand = atBase(w, s) ? Math.min(s.bar || 0, it.cost) : 0; if (hand) { s.bar -= hand; s.delivered = 1; s.brought = (s.brought || 0) + hand; } s.bank = (s.bank || 0) - (it.cost - hand); }   // from the hand first, then from the bank
  if (id.startsWith('up:')) s.stat[id.slice(3)]++;
  else if (id.startsWith('ship:')) { s.cls = id.slice(5); refill(s); s.safe = Math.max(s.safe || 0, 3.2); }   // nothing can hit you while the new hull turns in front of the camera
  else if (id === 'bot') s.nbots = nBots(s) + 1;
  else if (id === 'harvester') s.carryHarv = 1;
  else if (id === 'planet') { p.levels.stage = stage(p) + 1; p.r += 7; }
  else { const k = id === 'bay' ? 'bay' : BASE[id].key; p.levels[k] = (p.levels[k] || 0) + 1; if (id === 'yard') { launch(w, p); s.safe = Math.max(s.safe || 0, 2); } }   // nothing hits you while the camera looks at the new guard
  w.events.push({k: 'built', x: p.x, y: p.y, by: s.id, what: id, text: id.startsWith('up:') ? `${it.name} upgraded` : id.startsWith('ship:') ? `You fly a ${it.name} now` : id === 'planet' ? `${p.name} is a ${STAGES[stage(p) - 1]} now` : id === 'bot' ? `Miner bot ${nBots(s)} of ${MINER.max}` : id === 'harvester' ? 'Harvester built: carry it to a rock and PLACE it' : `${it.name} ${p.levels[id === 'bay' ? 'bay' : BASE[id].key]} is up on ${p.name}`});
  return true;
}
export function newWorld(seed = 1) {
  const w = {seed, rs: (seed % 2147483646) || 1, t: 0, refill: 5, rocks: [], ships: [], gems: [], shots: [], drones: [], miners: [], harvs: [], scraps: [], nd: 0, nm: 0, events: []};
  for (let i = 0; i < 70; i++) { const o = newRock(w, rnd(w) * W, rnd(w) * H); if (GIANT_AT.every((g) => dist(o, {x: W / 2 + g[0], y: H / 2 + g[1]}) > 400)) w.rocks.push(o); }
  w.worlds = dealWorlds(w); w.giants = []; w.gn = 0;
  for (const g of GIANT_AT) makeGiant(w, W / 2 + g[0], H / 2 + g[1]);
  return w;
}
export function addShip(w, id) { const s = {id, x: W / 2, y: H / 2, vx: 0, vy: 0, a: 0, bar: 0, points: 0, cls: 'cinder', tech: [], science: 0, studying: null, stat: Object.fromEntries(STATS.map((k) => [k, 0]))}; refill(s); Object.assign(s, {calm: 9, safe: 3, down: 0, kills: 0, deaths: 0}); clearSpawn(w, s); w.ships.push(s); if (w.winner) s.late = true; catchUp(w, s); claimHome(w, s); return s; }
// every captain starts with a small home world: crystals are carried back to it, and a wreck costs the cargo, not the world
export const GEM_STOCK = 6, HOME_POP = 2, JOIN_SAFE = 30;
export const homeOf = (w, s) => w.worlds.find((p) => p.home === s.id && p.owner === s.id) || null;
function claimHome(w, s) {
  if (w.noHome) return; // old rules, for the checks that measure something else
  if (!w.worlds.length) return;
  // a small home world of its own, away from every other world and ship (the seven big worlds are still all there to be claimed)
  let best = null, far = -1;
  for (let k = 0; k < 60; k++) { const c = {x: rnd(w) * W, y: rnd(w) * H}; if ((w.giants || []).some((G) => dist(G, c) < 520)) continue; const d = Math.min(...w.worlds.map((p) => dist(p, c)), ...w.ships.map((q) => dist(q, c) * .8)); if (d > far) { far = d; best = c; } }
  const n = w.nw = (w.nw ?? w.worlds.length - 1) + 1, p = {id: 'w' + n, name: 'Crashpad ' + (n - WORLDS.length + 1), x: best.x, y: best.y, r: 34, owner: s.id, home: s.id, claim: {}, pop: HOME_POP, stock: 0, build: 'foundry', levels: {}, cool: 0};
  w.worlds.push(p); s.founded = true; s.joinT = w.t; safeBelt(w, p); s.safe = Math.max(s.safe, w.t > 60 ? JOIN_SAFE : 3); beside(w, s, p);
}
// the quiet field: a small belt of small and medium rocks round each home, the sure way to earn (about a third of a giant's gems per minute)
const beltRock = (w, p) => { const a = rnd(w) * 6.2832, d = p.r + 190 + rnd(w) * 130; return {x: wrap(p.x + Math.cos(a) * d, W), y: wrap(p.y + Math.sin(a) * d, H), r: 13 + rnd(w) * 14, vx: (rnd(w) - .5) * 6, vy: (rnd(w) - .5) * 6, safe: p.id, rich: 2}; };
function safeBelt(w, p) { for (let i = 0; i < 7; i++) w.rocks.push(beltRock(w, p)); }
// a rock cut from the quiet field grows back after a few seconds, so the sure income never runs dry
function stepBelts(w) {
  for (const p of w.worlds) if (p.home && (!p.beltAt || w.t >= p.beltAt) && w.rocks.filter((o) => o.safe === p.id).length < 7) { const o = beltRock(w, p); if (w.ships.every((q) => dist(q, o) > 120)) { w.rocks.push(o); p.beltAt = w.t + 6; } }
}
// GIANTS: a core and rings of big sections, each a rock in itself, held together by necks; cut a section away and what no longer hangs on the core breaks off
function makeGiant(w, x, y) {
  const id = 'g' + w.gn++, G = {id, x, y, vx: (rnd(w) - .5) * 5, vy: (rnd(w) - .5) * 5, a: rnd(w) * 6.28, spin: (rnd(w) < .5 ? -1 : 1) * .035, parts: []};
  const add = (n, gx, gy, r, o = {}) => { const q = {id: id + 'p' + n, x, y, r, r0: r, vx: 0, vy: 0, g: id, gx, gy, link: [], hp: r * .45 * (o.core ? 12 : 9), ...o}; /* shots chip a section far more slowly than a plain rock */ G.parts.push(q); w.rocks.push(q); return q; };
  const core = add(0, 0, 0, 62, {core: true, rich: 220, open: w.gn > 1 ? 3 : 4, lock: w.gn > 1 ? 300 : 190});   // the second giant's core opens only when five of the six inner sections are gone: it lasts longer without any hit taking more effort
  const ring = []; core.shell = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + .3, q = add(1 + i, Math.cos(a) * 112, Math.sin(a) * 112, 50 + rnd(w) * 10, {rich: 15}); ring.push(q); core.shell.push(q.id); q.link.push(core.id); core.link.push(q.id); }
  ring.forEach((q, i) => { const n = ring[(i + 1) % 6]; if (i % 2 === 0) { q.link.push(n.id); n.link.push(q.id); } });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + .3 + .52, p1 = ring[i], p2 = ring[(i + 1) % 6], q = add(7 + i, Math.cos(a) * 205, Math.sin(a) * 205, 44 + rnd(w) * 10, {rich: 15}); for (const p of [p1, p2]) { q.link.push(p.id); p.link.push(q.id); } }
  const c = Math.cos(G.a), sn = Math.sin(G.a); for (const o of G.parts) { o.x = wrap(G.x + o.gx * c - o.gy * sn, W); o.y = wrap(G.y + o.gx * sn + o.gy * c, H); }
  if (w.carve) { ring[0].carve = {seed: (w.gn - 1) * 977 + 13, seq: 0}; ring[0].hits = []; }   // B1b: ONE section per giant is cut for real (core/carve): the beam's hit points ride along as whole numbers, in order
  w.giants.push(G); return G;
}
export const shelled = (w, o) => !!o.shell && (w.t < (o.lock || 0) || o.shell.filter((id) => w.rocks.some((q) => q.id === id)).length >= (o.open ?? 3));   // the core is armoured until the shell round it is opened (sections gone) and never before its lock time (first giant 3 min, second 5.5 min)
export const shellLeft = (w, o) => Math.max(0, o.shell.filter((id) => w.rocks.some((q) => q.id === id)).length - ((o.open ?? 3) - 1));   // rocks still to cut before the core opens
// SOLO: no rock comes to rest on a world. One that lay over your home kept you from landing and ground you to death there (12-30: a home was covered for up to 138 s); now it slides off to the side.
function clearGround(w, dt) {
  const off = (o, p, need) => { const [dx, dy] = delta(p.x, p.y, o.x, o.y), d = Math.hypot(dx, dy) || 1; if (d >= need) return; const nx = dx / d, ny = dy / d, v = o.vx * nx + o.vy * ny; if (v < 0) { o.vx -= v * nx; o.vy -= v * ny; } o.x = wrap(o.x + nx * 40 * dt, W); o.y = wrap(o.y + ny * 40 * dt, H); };
  for (const p of w.worlds) { for (const o of w.rocks) if (!o.g) off(o, p, p.r + o.r + 34); if (p.home) for (const G of w.giants || []) off(G, p, p.r + 300); }
}
function stepGiants(w, dt) {
  for (const G of w.giants) {
    G.a += G.spin * dt; for (const o of G.parts) if (!o.free) o.ang = G.a; G.x = wrap(G.x + G.vx * dt, W); G.y = wrap(G.y + G.vy * dt, H);
    const live = new Set(w.rocks), alive = G.parts.filter((o) => live.has(o) && !o.free), byId = new Map(alive.map((o) => [o.id, o]));
    const core = alive.find((o) => o.core), reach = new Set();
    if (core) { const st = [core]; while (st.length) { const o = st.pop(); if (reach.has(o)) continue; reach.add(o); for (const k of o.link) { const q = byId.get(k); if (q && !reach.has(q)) st.push(q); } } }
    let cracked = 0;
    for (const o of alive) if (!reach.has(o)) {   // no neck to the core any more: it breaks off with a crack, drifts away, and can be mined on
      o.free = true; delete o.g; const [dx, dy] = delta(G.x, G.y, o.x, o.y), d = Math.hypot(dx, dy) || 1;
      o.vx = G.vx + dx / d * 26 - dy / d * G.spin * d; o.vy = G.vy + dy / d * 26 + dx / d * G.spin * d; o.fromG = G.id; cracked++;
      say(w, 'crack', {x: o.x, y: o.y});
    }
    if (cracked && !core) say(w, 'gbreak', {x: G.x, y: G.y});
    G.parts = G.parts.filter((o) => live.has(o));
    const c = Math.cos(G.a), sn = Math.sin(G.a);
    for (const o of G.parts) if (!o.free) { o.x = wrap(G.x + o.gx * c - o.gy * sn, W); o.y = wrap(G.y + o.gx * sn + o.gy * c, H); o.vx = G.vx - G.spin * (o.gx * sn + o.gy * c); o.vy = G.vy + G.spin * (o.gx * c - o.gy * sn); }
  }
  w.giants = w.giants.filter((G) => G.parts.some((o) => !o.free));
}
// where the ore is: a giant counts as the sum of its sections, a loose rock as itself; the arrow points at the biggest
export const gemsIn = (o) => (o.rich || 0) + 1 + Math.floor((o.r0 ?? o.r) / 30);
export function deposits(w) {
  const out = (w.giants || []).map((G) => ({id: G.id, x: G.x, y: G.y, gems: w.rocks.reduce((n, o) => n + (o.g === G.id ? gemsIn(o) : 0), 0), giant: true, name: 'GIANT ROCK'}));
  for (const o of w.rocks) if (!o.g && !o.spire && (o.r0 ?? o.r) >= 40) out.push({id: 'r' + Math.round(o.x) + ',' + Math.round(o.y), x: o.x, y: o.y, gems: gemsIn(o), name: 'BIG ROCK'});
  return out.sort((a, b) => b.gems - a.gems);
}
const wrapd = (d, n) => ((d + n * 1.5) % n) - n / 2;
function beside(w, s, p) { // a spot just off the world, clear of rocks
  const you = !String(s.id).startsWith('bot'), r0 = rnd(w), a0 = you ? -(.2 + r0 * .6) * Math.PI : r0 * 6.2832, turn = (k) => you ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .5236 : k * .5236, at = (k) => [wrap(p.x + Math.cos(a0 + turn(k)) * (p.r + 46), W), wrap(p.y + Math.sin(a0 + turn(k)) * (p.r + 46), H)]; // up from the world: its label is below
  const gap = (x, y) => Math.min(1e9, ...w.rocks.map((o) => dist({x, y}, o) - o.r));
  let k = 0, best = -1; for (let t = 0; t < 12; t++) { const [qx, qy] = at(t), g = gap(qx, qy) - (you && Math.abs(wrapd(qx - p.x, W)) < 75 && wrapd(qy - p.y, H) > p.r * .5 && wrapd(qy - p.y, H) < p.r + 50 ? 500 : 0); if (g > best) { best = g; k = t; } if (g > 70) { k = t; break; } }
  [s.x, s.y] = at(k); s.vx = s.vy = 0;
}
// late arrivals are not fed to a fleet: they are issued a mark below the strongest ship in the match
export const power = (s) => CLASSES[s.cls].tier * 10 + STATS.reduce((n, k) => n + s.stat[k], 0);
function catchUp(w, s) {
  if (w.t < 60) return;
  const top = Math.max(1, ...w.ships.filter((q) => q !== s).map((q) => CLASSES[q.cls].tier));
  const id = Object.keys(CLASSES).find((k) => CLASSES[k].tier === top - 1 && top > 1);
  if (id) { s.cls = id; refill(s); }
  s.safe = JOIN_SAFE;
}
// the first ship starts in the middle, moved aside (no dice) when a rock is on it or about to be
function clearSpawn(w, s) {
  const gap = (x, y) => Math.min(1e9, ...w.rocks.map((o) => dist({x, y}, o) - o.r));
  for (let r = 0; r <= 400; r += 40) for (let k = 0; k < (r ? 12 : 1); k++) { const x = W / 2 + r * Math.cos(k * .5236), y = H / 2 + r * Math.sin(k * .5236); if (gap(x, y) > 70) { s.x = x; s.y = y; return; } }
}
export function step(w, inputs = {}, dt = DT) {
  w.events = []; const rule = RULES[w.world];
  if (w.winner) return;
  w.t += dt;
  for (const o of w.rocks) { o.x = wrap(o.x + o.vx * dt, W); o.y = wrap(o.y + o.vy * dt, H); }
  if (w.rts && !RULES[w.world]) clearGround(w, dt);
  if (w.giants.length) stepGiants(w, dt);
  stepMiners(w, dt); stepScraps(w, dt);
  stepDeposits(w); if (w.refill < 1e8 && !(Math.round(w.t / DT) % 30)) stepBelts(w);   // (a check that switches the refill off wants a world with no new ore at all)
  if (rule) rule.step(w, inputs, dt);
  for (const s of w.ships) {
    if (s.hp <= 0) { wreck(w, s, dt); continue; }
    const i = inputs[s.id] || (s.bot ? botInput(w, s) : {});
    if (i.spend && i.spend !== s.held) spend(w, s, i.spend);
    s.held = i.spend || null;
    if (i.place) placeHarvester(w, s);
    if (i.evolve) evolve(w, s, i.evolve);
    if (i.build) order(w, s, i.build);
    if (i.make && w.rts && !s.bot) buy(w, s, i.make);
    if (i.rally && !s.rallyHeld) s.rally = !s.rally;
    s.rallyHeld = !!i.rally;
    if (i.research && i.research !== s.studying && open(s).includes(i.research)) s.studying = i.research;
    study(w, s, dt);
    const m = stats(s);
    s.safe = Math.max(0, s.safe - dt); s.calm += dt; s.bump = Math.max(0, (s.bump || 0) - dt);
    s.energy = Math.min(m.energyMax, s.energy + m.energyRegen * dt);
    if (s.calm >= SHIELD_WAIT) s.shield = Math.min(m.shieldMax, s.shield + m.shieldRegen * dt);
    if (s.calm >= MEND_WAIT) s.hp = Math.min(m.hullMax, s.hp + MEND * dt);
    if (w.rts && !s.bot) s.eye = (s.eye ?? s.a) + (wrap(s.a - (s.eye ?? s.a) + Math.PI, 2 * Math.PI) - Math.PI) * (1 - Math.exp(-dt * 4.2));
    s.a += (i.aim == null ? (i.turn || 0) : Math.max(-1, Math.min(1, (wrap(i.aim - s.a + Math.PI, 2 * Math.PI) - Math.PI) / (m.turnRate * dt)))) * m.turnRate * dt;
    s.thr = i.thrust ? 1 : 0; // drawn as an engine flame
    if (rule) rule.drive(w, s, i, m, dt); else if (i.thrust) { s.vx += Math.cos(s.a) * m.accel * dt; s.vy += Math.sin(s.a) * m.accel * dt; }
    s.cool = Math.max(0, (s.cool || 0) - dt);
    s.gun = Number.isFinite(i.gun) ? i.gun : null; // the gunner's seat: bolts leave along the gun, not the nose
    if (i.fire && !s.cool && s.energy >= m.cost) fire(w, s, m);
    s.beam = null; if (i.laser && s.energy > 6) beam(w, s, m, dt, i.soft && solo(w, s));   // soft: the page asks for a newcomer's beam
    if (w.raids && !s.bot && (i.tug || s.tug)) stepTug(w, s, i.tug, dt);
    const drag = !i.thrust && solo(w, s) ? Math.max(brake(w, s), rule ? rule.drag : 0) : rule && !(s.at && (s.bar || s.points)) ? rule.drag : !i.thrust && s.at && (s.bar || s.points) ? 4.5 : .5; // letting go over a world you can pay settles you there
    s.vx *= 1 - drag * dt; s.vy *= 1 - drag * dt; s.x = wrap(s.x + s.vx * dt, W); s.y = wrap(s.y + s.vy * dt, H);
    ram(w, s, m);
  }
  // shots fly and crack rocks: a big rock becomes two smaller ones, every break drops gems
  for (const b of w.shots) {
    if (b.seek) steer(w, b, dt);
    b.life -= dt; b.x = wrap(b.x + b.vx * dt, W); b.y = wrap(b.y + b.vy * dt, H);
    if (b.atGuard) { const d = b.life > 0 && w.drones.find((q) => q.hp > 0 && q.by !== b.by && dist(q, b) < 12); if (d) { d.hp -= b.dmg; b.life = 0; } continue; }   // meant for a guard ship: nobody else is hit
    if (b.life > 0) for (const s of w.ships) if (s.id !== b.by && s.hp > 0 && strikes(s, b)) { b.life = 0; const by = w.ships.find((q) => q.id === b.by); hurt(w, s, by?.bot && !b.auto && strong(w, s) ? b.dmg * RIVALS.gun : b.dmg, b.by); if (by && (!b.auto || by.bot && !w.rts)) by.safe = 0; if (w.rts && !b.auto) { s.shotBy = b.by; s.shotAt = w.t; } break; }
    if (b.life > 0) { const d = w.drones.find((q) => q.hp > 0 && q.by !== b.by && dist(q, b) < (q.big ? 30 : q.repo ? 15 : 9)); if (d) { d.hp -= b.dmg; b.life = 0; } }
    if (b.life > 0 && b.by !== 'scrap') { const sc = w.scraps.find((q) => dist(q, b) < 13); if (sc) { sc.hp -= b.dmg; b.life = 0; say(w, 'scraphit', sc, b.by); } }
    if (b.life > 0) { const hv = w.harvs.find((q) => q.by !== b.by && dist(q, b) < 26); if (hv) { hv.hp -= b.dmg; b.life = 0; if (!hv.alarm || w.t > hv.alarm) { hv.alarm = w.t + 4; say(w, 'halarm', hv, hv.by); } } }
    if (b.life > 0) { const mi = w.miners.find((q) => q.by !== b.by && q.st !== 'dock' && q.st !== 'dead' && dist(q, b) < 7); if (mi && rnd(w) < .45) { b.life = 0; mi.hp--; if (mi.hp <= 0) killMiner(w, mi); } }   // small and quick: most bolts fly past
    const i = w.rocks.findIndex((o) => o !== b.past && dist(o, b) < o.r);
    if (i < 0 || b.life <= 0) continue;
    const o = w.rocks[i]; if (b.pierce > 0 && !shelled(w, o)) { b.pierce--; b.past = o; } else b.life = 0;
    if (shelled(w, o)) { say(w, 'spark', {x: b.x, y: b.y}, b.by); const sh = w.ships.find((q) => q.id === b.by); if (sh && (!sh.armoured || w.t > sh.armoured + 12)) { sh.armoured = w.t; say(w, 'armor', {x: b.x, y: b.y, n: shellLeft(w, o), lock: Math.max(0, Math.ceil(o.lock - w.t))}, sh.id); } continue; }   // bolts bounce off the sealed core
    if (o.g || o.fromG) say(w, 'carve', {x: b.x, y: b.y}, b.by);   // every shot that lands on a giant's section chips it (block chips + pop)
    o.hp = (o.hp ?? toughness(o)) - (b.ore ?? b.dmg);
    if (o.hp > 0) continue;
    w.rocks.splice(i, 1); say(w, 'break', o, b.by, o.r0 ?? o.r);
    if (o.r > 22 && !o.g && !o.fromG && !o.worm) for (const side of [-1, 1]) w.rocks.push({x: o.x, y: wrap(o.y + side * o.r * .6, H), r: o.r * .6, vx: o.vx - b.vy * side * .05, vy: o.vy + b.vx * side * .05});
    for (let k = 0; k < Math.ceil(o.r / 14); k++) dropGem(w, o.x + (k - 1) * 9, o.y, (k - 1) * 14, (rnd(w) - .5) * 30, o.g || o.fromG ? 'g' : 0);
    spill(w, o);
  }
  w.shots = w.shots.filter((b) => b.life > 0);
  stepGems(w, dt);
  stepWorlds(w, dt);
  stepDrones(w, dt);
  stepRent(w, dt);
  if (w.rts) stepRivals(w);
  stepMatch(w, dt);
  // fresh rocks drift in, never on top of a ship
  if (w.t >= w.refill && w.rocks.length < ROCKS) {
    // beyond the edge of any player's screen; bot captains only need not to be hit by it
    const o = newRock(w, rnd(w) * W, rnd(w) * H);
    let nearH = false;
    if (w.harvs.length && rnd(w) < .3) { nearH = true; const h = w.harvs[Math.floor(rnd(w) * w.harvs.length)], a = rnd(w) * 6.2832, d = MINER.reach + 40 + rnd(w) * 220; o.x = wrap(h.x + Math.cos(a) * d, W); o.y = wrap(h.y + Math.sin(a) * d, H); o.vx = -Math.cos(a) * 14; o.vy = -Math.sin(a) * 14; }   // ore drifts in toward a working harvester
    const clear = w.ships.every((q) => { if (nearH) return dist(q, o) > 130; if (q.bot) return dist(q, o) > 200; const [dx, dy] = delta(q.x, q.y, o.x, o.y); return Math.abs(dx) > 950 || Math.abs(dy) > 620; });
    if (clear) { w.rocks.push(o); w.refill = w.t + 1.2 / (1 + .06 * (w.miners.filter((m) => m.st !== 'dock' && m.st !== 'dead').length + 6 * w.harvs.length)); }   // more hands, more ore comes drifting in
  }
}
// the mining laser: a held beam that bites craters out of the first rock it meets; each bite pops a gem that flies to the ship
export const LASER = {range: 250, drain: 24, bite: .12, least: 10, pull: 200, pullBots: 60};   // MINE: three times the old bite rate, gems within 200 fly to the beam's ship; it never hurts a ship
// a newcomer's beam (solo, asked for by the page while he is helped): it finds the nearest rock in front of him by itself. It turns the beam, never the ship
export const SOFT = {reach: 400, cone: 1.05};
// the crew's tug (solo, asked for by the page): comes out from home, takes a full hold aboard and brings it home, so a newcomer far out need not find the way. It carries what he mined and nothing else
export const TUG = {speed: 420, near: 55, least: 8};
function stepTug(w, s, ask, dt) {
  const h = homeOf(w, s); if (!h) { s.tug = null; return; }
  if (!s.tug) { if (!ask || s.bar < TUG.least || s.hp <= 0) return; s.tug = {x: h.x, y: h.y, vx: 0, vy: 0, n: 0, back: 0}; say(w, 'tug', h, s.id); }
  const t = s.tug; if (!t.back && (s.hp <= 0 || !s.bar)) t.back = 1;   // nothing to fetch any more
  const to = t.back ? h : s, [dx, dy] = delta(t.x, t.y, to.x, to.y), d = Math.hypot(dx, dy) || 1, v = TUG.speed; t.vx = dx / d * v; t.vy = dy / d * v; t.x = wrap(t.x + t.vx * dt, W); t.y = wrap(t.y + t.vy * dt, H);
  if (!t.back && d < TUG.near) { t.n = s.bar; s.bar = 0; t.back = 1; say(w, 'tugload', s, s.id); }
  else if (t.back && d < h.r * .7) { if (t.n) { s.bank = (s.bank || 0) + t.n; s.brought = (s.brought || 0) + t.n; s.delivered = 1; w.events.push({k: 'tughome', x: h.x, y: h.y, by: s.id, n: t.n}); } s.tug = null; }
}
export const GIANT_SECTION = 14, GIANT_CORE = 22, BOT_VS_GIANT = .7;   // a giant lasts: sections take 3.5x the bites of a plain rock, the core 6x, and a computer captain's beam cuts them at half speed (a player takes detours, a bot does not)
export const big = (o) => !!(o.core || o.g || o.fromG);
export const bitesFor = (o) => o.bitesN ? o.bitesN : big(o) ? Math.max(3, Math.ceil((o.r0 ?? o.r) / 6)) * (o.core ? GIANT_CORE : GIANT_SECTION) : Math.max(7, Math.ceil((o.r0 ?? o.r) / 2.3));   // a plain rock comes apart in 1.5 to 2 s, long enough to see it go; with a gem every third bite a miner earns what it did (165 gems a minute, 166 before)
function beam(w, s, m, dt, soft) {
  let way = s.a, reach = LASER.range;
  const straight = soft && w.rocks.some((o) => { const [dx, dy] = delta(s.x, s.y, o.x, o.y), q = dx * Math.cos(way) + dy * Math.sin(way); return q > 0 && q - o.r < LASER.range && Math.abs(dy * Math.cos(way) - dx * Math.sin(way)) < o.r; });   // what he points at himself always comes first
  if (soft && !straight) { let d = SOFT.reach; for (const o of w.rocks) { if (o.spire || o.worm || shelled(w, o)) continue; const [dx, dy] = delta(s.x, s.y, o.x, o.y), k = Math.hypot(dx, dy) - o.r, a = Math.atan2(dy, dx); if (k < d && Math.abs(wrap(a - s.a + Math.PI, 2 * Math.PI) - Math.PI) < SOFT.cone) { d = k; way = a; reach = SOFT.reach; } } }
  const c = Math.cos(way), n = Math.sin(way); let hit = null, len = reach;
  for (const o of w.rocks) {
    const [dx, dy] = delta(s.x, s.y, o.x, o.y), along = dx * c + dy * n, side = dy * c - dx * n;
    if (along < 0 || Math.abs(side) >= o.r) continue;
    const t = Math.max(0, along - Math.sqrt(o.r * o.r - side * side)); if (t < len) { len = t; hit = o; }
  }
  s.energy = Math.max(0, s.energy - LASER.drain * dt); s.beam = {len, hit: !!hit, ...(soft ? {a: way} : {})}; if (hit) { s.mineAt = {id: hit.id || null, x: hit.x, y: hit.y, r: hit.r, t: w.t}; }
  if (!hit) return;
  if (shelled(w, hit)) {   // sparks only, and once a short word why: the core is armoured until the shell is open
    s.beam.hit = true; const px = wrap(s.x + c * len, W), py = wrap(s.y + n * len, H);
    if (!s.sparkAt || w.t >= s.sparkAt) { s.sparkAt = w.t + .25; say(w, 'spark', {x: px, y: py}, s.id); }
    if (!s.armoured || w.t > s.armoured + 12) { s.armoured = w.t; say(w, 'armor', {x: px, y: py, n: shellLeft(w, hit), lock: Math.max(0, Math.ceil(hit.lock - w.t))}, s.id); }
    return;
  }
  hit.cut = (hit.cut || 0) + dt * CLASSES[s.cls].drill * (m.damage / 10) * (s.bot && (hit.g || hit.fromG) ? BOT_VS_GIANT : 1); if (hit.cut < LASER.bite) return;
  hit.cut -= LASER.bite; hit.r0 ??= hit.r; hit.holes ??= []; hit.bites = (hit.bites || 0) + 1;
  const px = wrap(s.x + c * len, W), py = wrap(s.y + n * len, H), [ox, oy] = delta(hit.x, hit.y, px, py);
  hit.holes.push({x: ox, y: oy, r: 5 + rnd(w) * 6, t: w.t}); if (hit.holes.length > 14) hit.holes.shift();
  hit.r = Math.max(LASER.least, hit.r0 * (1 - .55 * hit.bites / bitesFor(hit)));
  say(w, 'carve', {x: px, y: py}, s.id);
  if (hit.carve) carveHit(hit, px, py);
  const [gx, gy] = delta(px, py, s.x, s.y), gd = Math.hypot(gx, gy) || 1;
  if (hit.bites % (big(hit) ? 2 : 3) === 0) dropGem(w, px, py, gx / gd * 150, gy / gd * 150, hit.g || hit.fromG ? 'g' : 0); // pops out and flies to the ship
  if (hit.bites >= bitesFor(hit)) { // carved through: it crumbles, no halves
    w.rocks.splice(w.rocks.indexOf(hit), 1); say(w, 'break', hit, s.id, hit.r0);
    for (let k = 0; k < 1 + Math.floor(hit.r0 / 30); k++) dropGem(w, hit.x + (k - 1) * 8, hit.y, gx / gd * 90, gy / gd * 90, hit.g || hit.fromG ? 'g' : 0);
    spill(w, hit);
  }
}
// the beam's landing point as a hit in the section's own cell grid (15 cells across, radius 6.4): eighths of a cell, a little inside the surface, on the beam's plane
const CARVE = {size: 15, radius: 6.4, r8: 24, cap: 400};
function carveHit(o, px, py) {
  const [dx, dy] = delta(o.x, o.y, px, py), a = o.ang || 0, ca = Math.cos(a), sa = Math.sin(a), cell = (o.r0 ?? o.r) / CARVE.radius;
  let lx = (dx * ca + dy * sa) / cell, lz = (-dx * sa + dy * ca) / cell; const L = Math.hypot(lx, lz) || 1, seq = o.carve.seq + 1, frac = Math.min(1, (o.bites || 0) / bitesFor(o));
  const dep = .9 + 4 * frac, ux = lx / L, uz = lz / L, wob = 1.5 * Math.sin(seq * 2.3), up = 1.5 * Math.cos(seq * 1.7);   // deeper as the cut goes on, a little to the side and up and down so the hole widens
  lx = lx - ux * dep - uz * wob; lz = lz - uz * dep + ux * wob;
  const c = CARVE.size / 2, c8 = (v) => Math.round((v + c) * 8);
  o.carve.seq = seq; o.hits.push([seq, c8(lx), c8(up), c8(lz), CARVE.r8]); if (o.hits.length > CARVE.cap) o.hits.shift();
}
export {CARVE};
// Solo: nobody appears inside the picture. What the captain can see: the cone of the camera behind him (it turns after the ship, so s.eye lags as it does: view3d.js chasePose), and the box of the flat view
const captain = (w) => w.rts ? w.ships.find((s) => !s.bot && s.hp > 0 && !s.out) : null;
export function seen(w, x, y) {
  const s = captain(w); if (!s) return false; const [dx, dy] = delta(s.x, s.y, x, y), e = s.eye ?? s.a, f = dx * Math.cos(e) + dy * Math.sin(e) + 110, r = Math.abs(dy * Math.cos(e) - dx * Math.sin(e));
  return Math.abs(dx) < 900 && Math.abs(dy) < 520 || f > 0 && r < f * 1.2 + 60;
}
// the angle nearest to a from which all of these places round (x, y) lie outside the picture. spots(a): [[x, y], ...]
function unseen(w, a, spots) { for (let i = 0; i < 63; i++) { const q = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .1; if (!spots(q).some(([x, y]) => seen(w, x, y))) return q; } return a; }
// THE FIRST FIGHT: 60-75 s in, one weak scrap drone (solo) flies in from just outside the picture and round to where the newcomer is LOOKING (announced ahead; it shoots only when it has been in front of him for 2 s), shoots one slow red bolt every 2.2 s,
// dies to two or three bolts and pays 10 gems; fleeing or dying costs nothing (its bolts never take the last 2 points of hull, a wreck by it spills no cargo).
// Not shot down? It comes back ONCE, 25 s later at the soonest, announced again, weaker (SCRAP.again), and only while the hull is at least half full
function stepScraps(w, dt) {
  for (const s of w.ships) {
    if (s.bot || !s.founded || s.scrapDone || s.hp <= 0 || s.out) continue;
    s.scrapAt ??= SCRAP.at[0] + rnd(w) * (SCRAP.at[1] - SCRAP.at[0]) + (s.joinT || 0);
    if (w.t < s.scrapAt - 2 || s.scrapSeen) continue;
    if (s.scrapLost && s.hp < .5 * stats(s).hullMax) continue;   // hurt: it waits until you are mended
    const K = s.scrapLost ? SCRAP.again : SCRAP; s.scrapSeen = 1; const a0 = s.a + (rnd(w) - .5) * .5, far = w.rts ? SCRAP.out : SCRAP.dist, spot = (a) => [wrap(s.x + Math.cos(a) * far, W), wrap(s.y + Math.sin(a) * far, H)], a = unseen(w, a0, (q) => [spot(q)]), id = 'sc' + ++w.nm;
    w.scraps.push({id, for: s.id, x: spot(a)[0], y: spot(a)[1], vx: 0, vy: 0, a: a + Math.PI, hp: K.hp, hp0: K.hp, dmg: K.dmg, side: K.side, volley: K.volley, every: K.fireEvery, cool: 2 + SCRAP.wind, t0: w.t, shots: 0});
    say(w, 'scrapwarn', {x: w.scraps[w.scraps.length - 1].x, y: w.scraps[w.scraps.length - 1].y}, s.id); if (s.scrapLost) w.events[w.events.length - 1].again = 1;
  }
  w.scraps = w.scraps.filter((d) => {
    const s = w.ships.find((q) => q.id === d.for);
    if (d.hp <= 0) { if (s) { s.scrapDone = 1; for (let k = 0; k < 2; k++) dropGem(w, d.x + (k - .5) * 14, d.y, (k - .5) * 90, 0, 0, 5); say(w, 'scrappop', d, s.id, 14); } return false; }
    if (!s || s.hp <= 0 || w.t - d.t0 > SCRAP.leave || dist(d, s) > 1100) { if (s) { if (s.scrapLost) s.scrapDone = 1; else { s.scrapLost = 1; s.scrapSeen = 0; s.scrapAt = w.t + SCRAP.again.wait + 2; } } return false; }
    if (w.rts && !d.met) {   // solo: round to the front first
      const e = s.eye ?? s.a, [mx, my] = delta(d.x, d.y, wrap(s.x + Math.cos(e) * SCRAP.hold, W), wrap(s.y + Math.sin(e) * SCRAP.hold, H)), m = Math.hypot(mx, my) || 1, v = Math.min(SCRAP.rush, Math.max(SCRAP.speed, m * 2)); if (m < 70 || w.t - d.t0 > 9) d.met = w.t;
      d.vx = mx / m * v + s.vx * .5; d.vy = my / m * v + s.vy * .5; d.x = wrap(d.x + d.vx * dt, W); d.y = wrap(d.y + d.vy * dt, H); { const [qx, qy] = delta(d.x, d.y, s.x, s.y); d.a = Math.atan2(qy, qx); } return true;
    }
    const [dx, dy] = delta(d.x, d.y, s.x, s.y), r = Math.hypot(dx, dy) || 1, want = r > SCRAP.hold ? 1 : r < SCRAP.hold * .6 ? -.6 : 0, side = (w.rts ? Math.cos((w.t - d.met) * SCRAP.sway) : Math.sin(w.t * SCRAP.sway + d.t0)) * d.side;   // solo: it swings to both sides of the place it came to
    d.vx = (dx / r * want - dy / r * side) * SCRAP.speed; d.vy = (dy / r * want + dx / r * side) * SCRAP.speed; d.x = wrap(d.x + d.vx * dt, W); d.y = wrap(d.y + d.vy * dt, H); d.a = Math.atan2(dy, dx);
    if (r < SCRAP.hold * 1.6) s.calm = Math.min(s.calm, SHIELD_WAIT - .05);   // the shield fills again when the fight is over, so what the drone took can be seen
    d.cool -= dt; d.wind = d.cool > 0 && d.cool < SCRAP.wind;
    if (d.cool <= 0 && (s.hp + (s.shield || 0)) > .5 * (stats(s).hullMax + stats(s).shieldMax) && r < SCRAP.hold * 1.6) { d.cool = d.shots < d.volley ? SCRAP.quick : d.every; d.shots++; const ax = dx + s.vx * r / SCRAP.bolt * SCRAP.lead, ay = dy + s.vy * r / SCRAP.bolt * SCRAP.lead, al = Math.hypot(ax, ay) || 1;   // it aims ahead of a ship that drifts; turn away and the bolt goes past
      w.shots.push({x: d.x, y: d.y, vx: ax / al * SCRAP.bolt, vy: ay / al * SCRAP.bolt, life: 1.8, by: 'scrap', dmg: d.dmg}); say(w, 'scrapshot', d, s.id); }
    else if (d.cool <= 0) d.cool = .5;
    return true;
  });
}
// the miner bots: hop out one after another while the beam is on, fly to the rock being cut, hack it, take ONE gem each and carry it to the nearest of the harvester, the ship, the home world
const alive = (s) => s && s.hp > 0 && !s.out;
function gemHome(w, s, to) { if (to === 'ship' && !s.bot && s.bar >= (RULES[w.world]?.full || Infinity)) dropGem(w, s.x, s.y); else if (to === 'ship') collect(w, s); else if (to === 'home') { s.bank = (s.bank || 0) + 1; s.earned = (s.earned || 0) + 1; } }
// each bot has its own spot round the rock it works: its own angle (from the beam line, never on it), a little off the surface
function workSpot(s, m) {
  const [bx, by] = delta(s.x, s.y, m.tx, m.ty), a0 = Math.atan2(by, bx) + Math.PI, a = a0 + (((m.slot || 0) % 8) - 3.5) * .72, r = (m.tr || 20) + 12;   // behind the rock as seen from the ship, spread to both sides
  return [wrap(m.tx + Math.cos(a) * r, W), wrap(m.ty + Math.sin(a) * r, H)];
}
function stepMiners(w, dt) {
  const ships = new Map(w.ships.map((s) => [s.id, s]));
  for (const s of w.ships) {
    if (!alive(s) || !s.founded) continue;
    const mine = w.miners.filter((m) => m.by === s.id), n = nBots(s);
    if (mine.length < n && (!s.botAt || w.t >= s.botAt)) { s.botAt = w.t + (s.beam ? MINER.hop : 1); w.nm++; w.miners.push({id: 'm' + w.nm, by: s.id, x: s.x, y: s.y, vx: 0, vy: 0, st: 'dock', hp: MINER.hp, gem: 0, t: 0}); }
    if (s.carryHarv === undefined && s.harvAt === undefined) continue;
    if (s.harvDown && w.t >= s.harvDown) { s.harvDown = 0; s.carryHarv = 1; }
  }
  for (const s of w.ships) s.botsOut = 0; for (const m of w.miners) if (m.st !== 'dock' && m.st !== 'dead') { const o = ships.get(m.by); if (o) o.botsOut++; }
  const target = (m, s) => (s.mineAt && w.t - s.mineAt.t < 1.5 ? s.mineAt : null);
  for (const m of w.miners) {
    const s = ships.get(m.by), home = s && baseOf(w, s), h = w.harvs.find((q) => q.by === m.by);
    if (m.st === 'dead') { if (w.t >= m.t && alive(s)) { m.st = 'dock'; m.hp = MINER.hp; m.gem = 0; m.x = s.x; m.y = s.y; } continue; }
    if (!alive(s)) { if (m.gem) { dropGem(w, m.x, m.y, 0, 0); m.gem = 0; } m.st = 'dock'; continue; }
    const sv = Math.hypot(s.vx || 0, s.vy || 0), fly = (tx, ty, sp = Math.max(MINER.speed, 1.5 * sv + 60)) => { const [dx, dy] = delta(m.x, m.y, tx, ty), d = Math.hypot(dx, dy) || 1, v = Math.min(sp, d / dt); m.vx = dx / d * v; m.vy = dy / d * v; m.x = wrap(m.x + m.vx * dt, W); m.y = wrap(m.y + m.vy * dt, H); return d; };
    // dodge: a shot of someone else coming at it: one hop to the side, then a second of calm
    if (m.st !== 'dock' && (!m.hopT || w.t >= m.hopT)) for (const b of w.shots) { if (b.by === m.by || b.life <= 0) continue; const [dx, dy] = delta(b.x, b.y, m.x, m.y), d = Math.hypot(dx, dy); if (d < 70 && dx * b.vx + dy * b.vy > 0) { const k = (b.vx * dy - b.vy * dx) > 0 ? 1 : -1, bl = Math.hypot(b.vx, b.vy) || 1; m.x = wrap(m.x + (-b.vy / bl) * 26 * k, W); m.y = wrap(m.y + (b.vx / bl) * 26 * k, H); m.hopT = w.t + 1; say(w, 'hop', m, m.by); break; } }
    if (m.st !== 'dock' && w.ships.some((q) => q.id !== m.by && alive(q) && dist(q, m) < 16)) { killMiner(w, m); continue; }   // a ship ramming one flattens it
    if (m.st === 'dock') {   // riding on the ship; hops out while the beam works on something
      m.x = s.x; m.y = s.y; const tg = target(m, s);
      if (tg && s.beam && (!s.outAt || w.t >= s.outAt)) { const o = pickRock(w, s, m); if (o) { s.outAt = w.t + MINER.hop; m.st = 'out'; m.tx = o.x; m.ty = o.y; m.tr = o.r; m.slot = w.miners.filter((q) => q.by === m.by).indexOf(m); say(w, 'hopout', m, m.by); } }
    } else if (m.st === 'out') {
      const o = w.rocks.reduce((b, q) => { const d = dist(q, {x: m.tx, y: m.ty}); return d < 70 && (!b || d < b.d) ? {q, d} : b; }, null)?.q;   // follow the rock it was sent to; if it is gone, pick another
      if (o) { m.tx = o.x; m.ty = o.y; m.tr = o.r; } else { const n = pickRock(w, s, m); if (n) { m.tx = n.x; m.ty = n.y; m.tr = n.r; } else { m.st = 'back'; continue; } }
      const sl = workSpot(s, m); const d = fly(sl[0], sl[1]); if (d < 10) { m.st = 'mine'; m.t = MINER.hack * (h && Math.hypot(...delta(m.tx, m.ty, h.x, h.y)) < MINER.reach ? .5 : 1); }
    } else if (m.st === 'mine') {
      m.t -= dt; if (m.t <= 0) {
        const g = w.gems.reduce((best, q) => { const d = dist(q, m); return d < 110 && (!best || d < best.d) ? {q, d} : best; }, null);
        if (g) { w.gems.splice(w.gems.indexOf(g.q), 1); m.gem = 1; m.st = 'carry'; say(w, 'botgot', m, m.by); }
        else { const rock = w.rocks.reduce((best, o) => { const d = dist(o, m) - o.r; return d < 50 && (!best || d < best.d) ? {o, d} : best; }, null); if (rock) botBite(w, rock.o, m); m.t = MINER.hack * .6; if (!rock) m.st = 'back'; }
      }
    } else if (m.st === 'carry') {
      const cands = []; if (h) cands.push([h.x, h.y, 'harv']); cands.push([s.x, s.y, 'ship']); if (home) cands.push([home.x, home.y, 'home']);
      let best = null, bd = 1e9; for (const [x, y, k] of cands) { const d = Math.hypot(...delta(m.x, m.y, x, y)); if (d < bd) { bd = d; best = [x, y, k]; } }
      const d = fly(best[0], best[1]); const reach = best[2] === 'home' ? (home.r + 4) : best[2] === 'harv' ? 20 : 40;   // a bot hands its gem over a ship's length short of the ship, never on top of it
      if (d < reach) { if (best[2] === 'harv') { h.load++; s.earned = (s.earned || 0) + 1; } else gemHome(w, s, best[2]); m.gem = 0; m.total = (m.total || 0) + 1; say(w, 'handover', m, m.by); m.st = s.beam && target(m, s) ? 'out' : 'back'; }
    } else if (m.st === 'back') { if (fly(s.x, s.y) < 14) m.st = 'dock'; }
  }
  // the harvesters: bank what the bots brought, slowly, to the owner's home
  for (const h of w.harvs) {   // the scoop drills: every 1.2 s it bites the nearest rock in its ring, and the gem it frees is pulled in
    h.drillT = (h.drillT ?? 0) - dt; if (h.drillT <= 0) { h.drillT = MINER.drill; const o = w.rocks.filter((q) => dist(q, h) < MINER.reach && (q.r0 ?? q.r) >= 12 && !shelled(w, q)).sort((a, b) => dist(a, h) - dist(b, h))[0]; if (o) { botBite(w, o, {x: h.x, y: h.y, by: h.by}); h.drilling = o.x + ',' + o.y; } else h.drilling = null; }
  }
  for (const h of w.harvs) { const s = ships.get(h.by); if (!s) continue; h.bankT = (h.bankT ?? 0) - dt; if (h.load > 0 && h.bankT <= 0) { h.bankT = MINER.bankEvery; h.load--; s.bank = (s.bank || 0) + 1; } }
  w.harvs = w.harvs.filter((h) => { if (h.hp > 0) return true; const s = ships.get(h.by); for (let k = 0; k < Math.floor(h.load / 2); k++) dropGem(w, h.x + (rnd(w) - .5) * 30, h.y + (rnd(w) - .5) * 30, (rnd(w) - .5) * 80, (rnd(w) - .5) * 80); say(w, 'hdown', h, h.by); if (s) { s.harvAt = undefined; s.harvDown = w.t + MINER.harvRebuild; } return false; });
}
// each bot works its own rock: one of the four nearest to the ship (not the armoured core, not the one the beam is on for the first bot), spread by the bot's number
function pickRock(w, s, m) {
  const list = w.rocks.filter((o) => (o.r0 ?? o.r) >= 12 && !shelled(w, o) && dist(o, s) < 420).sort((a, b) => dist(a, s) - dist(b, s)).slice(0, 4);
  return list.length ? list[(+String(m.id).slice(1) || 0) % list.length] : null;
}
// a bot's own hack: it chips the rock like a weak beam
function botBite(w, o, m) {
  say(w, 'hack', {x: m.x, y: m.y}, m.by);
  o.cut = (o.cut || 0) + LASER.bite * 1.0 * (o.g || o.fromG ? BOT_VS_GIANT * 2 : 1); if (o.cut < LASER.bite) return;
  if (shelled(w, o)) return; o.cut -= LASER.bite; o.r0 ??= o.r; o.bites = (o.bites || 0) + 1; o.r = Math.max(LASER.least, o.r0 * (1 - .55 * o.bites / bitesFor(o)));
  say(w, 'carve', {x: o.x, y: o.y}, m.by); if (big(o) || o.bites % 3) dropGem(w, o.x, o.y, 0, 0, o.g || o.fromG ? 'g' : 0);
  if (o.bites >= bitesFor(o)) { w.rocks.splice(w.rocks.indexOf(o), 1); say(w, 'break', o, m.by, o.r0 ?? o.r); for (let k = 0; k < Math.floor((o.r0 ?? o.r) / 30); k++) dropGem(w, o.x + (k - 1) * 8, o.y, 0, 0, o.g || o.fromG ? 'g' : 0); spill(w, o); }
}
/** put the harvester you carry down where the ship is */
export function placeHarvester(w, s) {
  if (!s.carryHarv || !alive(s) || w.harvs.some((h) => h.by === s.id)) return false;
  const h = {id: 'h' + ++w.nm, by: s.id, x: s.x, y: s.y, hp: MINER.harvHp, hp0: MINER.harvHp, load: 0}; w.harvs.push(h); s.carryHarv = 0; s.harvAt = h.id; say(w, 'hplace', h, s.id); return true;
}
function spill(w, o) { if (o.rich) for (let k = 0; k < Math.ceil(o.rich / 5); k++) {   // rich gems are big ones worth 5 each: the pile stays a few dozen things on a phone
    const a = rnd(w) * 6.2832, d = rnd(w) * o.r * .8; dropGem(w, o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, Math.cos(a) * 70, Math.sin(a) * 70, 'g', 5); } }
// later in the match the ore spreads: big rocks across the map instead of another giant in the middle; a last giant announced for the finish
function stepDeposits(w) {
  if (w.refill >= 1e8) return;
  if (w.t > 240 && !w.giants.length && w.t >= (w.nextBig ?? 0)) {
    const big = w.rocks.filter((o) => !o.g && (o.r0 ?? o.r) >= 50).length;
    if (big < 4) for (let k = 0; k < 3; k++) { const o = newRock(w, rnd(w) * W, rnd(w) * H); o.r = o.r0 = 52 + rnd(w) * 18; if (w.worlds.every((p) => dist(p, o) > p.r + o.r + 80) && w.ships.every((q) => dist(q, o) > 260)) w.rocks.push(o); }
    w.nextBig = w.t + 75;
  }
  if (!w.raids && w.ships.length > 1 && !w.lastGiant && w.t >= LIMIT - 130) { w.lastGiant = 1; say(w, 'horn', {x: W / 2, y: H / 2}); w.giantAt = w.t + 10; }
  if (w.giantAt && w.t >= w.giantAt) { w.giantAt = 0; makeGiant(w, W / 2, H / 2); }
}
// flying into a rock: it hurts (more when faster) and throws you off
function ram(w, s, m) {
  for (const o of w.rocks) {
    const [dx, dy] = delta(o.x, o.y, s.x, s.y), d = Math.hypot(dx, dy) || 1, reach = o.r * .85 + m.radius * .8;
    if (d >= reach) continue;
    const nx = dx / d, ny = dy / d, into = -((s.vx - o.vx) * nx + (s.vy - o.vy) * ny);
    s.x = wrap(s.x + nx * (reach - d), W); s.y = wrap(s.y + ny * (reach - d), H);
    if (into <= 0) continue;
    s.vx += nx * into * 1.5; s.vy += ny * into * 1.5;
    if (w.rts && into < (RULES[w.world]?.lean ?? 60)) continue;   // solo: leaning on a rock is no crash
    if (!s.bump && !o.soft) { hurt(w, s, Math.min(25, 3 + into * .06)); s.bump = .5; }
  }
}
// SOLO, once you fly a mark 3 ship with ten upgrades (12-30, RJ: "somewhat invincible"): the rivals keep up with you. One that is far behind earns an upgrade every GROW seconds, a wrecked one comes back one mark
// smaller instead of in a Rustbucket, towers hit you harder, and every EVERY seconds the healthy ones near you come for you, two at a time, for LAST seconds, WARN seconds after you are told; their guns take GUN of the usual from such a ship, or two mark 3 rivals would end it in three seconds. Before that nothing of this happens.
export const RIVALS = {strong: 40, from: 300, grow: 25, gap: 8, every: 90, last: 40, two: 2, reach: 1500, tower: 1.5, gun: .6, warn: 4};
export const strong = (w, s) => !!w.rts && !RULES[w.world] && !!s && !s.bot && s.hp > 0 && w.t > RIVALS.from && power(s) >= RIVALS.strong;
// a ship that was just wrecked is left alone (solo: by guns, towers and guard ships alike), unless it has shot you itself since it came back (its towers and guard ships do not count)
const spared = (w, o, id) => { if (!w.rts || w.t - (o.wrecked ?? -1e9) >= MERCY) return false; const s = w.ships.find((q) => q.id === id); return !(s && s.shotBy === o.id && s.shotAt > o.wrecked + DOWN) && !w.worlds.some((p) => p.owner === id && p.id === o.at); };
function stepRivals(w) {
  const you = w.ships.find((s) => !s.bot); if (!strong(w, you) || you.out) { w.hunt = null; return; }
  if (w.t >= (w.growAt ??= w.t + RIVALS.grow)) { w.growAt = w.t + RIVALS.grow; for (const s of w.ships) if (s.bot && s.hp > 0 && power(s) < power(you) - RIVALS.gap) s.points++; }
  if (w.hunt && (w.t > w.hunt.until || w.t - (you.wrecked ?? -1e9) < MERCY)) w.hunt = null;
  if (w.t < (w.huntAt ??= w.t + RIVALS.every / 2)) return;
  w.huntAt = w.t + RIVALS.every; if (spared(w, you, null)) return;
  const fit = w.ships.filter((s) => { const m = stats(s); return s.bot && s.hp > 0 && !s.out && CLASSES[s.cls].tier > 1 && dist(s, you) < RIVALS.reach && s.hp + s.shield > .8 * (m.hullMax + m.shieldMax); }).sort((a, b) => dist(a, you) - dist(b, you)).slice(0, RIVALS.two); if (!fit.length) return;
  w.hunt = {ids: fit.map((s) => s.id), go: w.t + RIVALS.warn, until: w.t + RIVALS.warn + RIVALS.last}; w.events.push({k: 'hunt', x: fit[0].x, y: fit[0].y, by: you.id, text: fit.length > 1 ? `${fit.map((s) => s.name.replace('BOT ', '')).join(' and ')} are coming for you` : `${fit[0].name.replace('BOT ', '')} is coming for you`});
}
export const DOWN = 3, AGAIN = 18;   // seconds out of the match; and from a wreck until the next one is possible (solo, you only)
// a destroyed ship spills half of what it carried (bar plus unspent points) and some scrap, then returns small
function wreck(w, s, dt) {
  if (!s.down) {
    const n = Math.min(40, s.bar + 2 + Math.floor(s.points / 2) * hold(s));
    for (let k = 0; k < n; k++) dropGem(w, s.x, s.y, (rnd(w) - .5) * 160, (rnd(w) - .5) * 160);
    say(w, 'wreck', s, s.id, CLASSES[s.cls].r); s.bar = 0; s.points -= Math.floor(s.points / 2); s.deaths++; s.down = DOWN; s.wrecked = w.t; s.vx = s.vy = 0;
    const by = w.ships.find((q) => q.id === s.lastBy); if (by) by.kills++;
    return;
  }
  if (s.founded && !w.worlds.some((p) => p.owner === s.id)) s.out = true;
  if (s.out) return;
  s.down -= dt;
  if (s.down > 0) return;
  const tier = CLASSES[s.cls].tier; s.down = 0; s.lastBy = null;
  // a human keeps the ship and its upgrades (only the cargo is lost); computer captains still start over small, which keeps matches moving
  if (s.bot && tier > 1) { const back = strong(w, w.ships.find((q) => !q.bot)) && tier > 2 ? Object.keys(CLASSES).filter((k) => CLASSES[k].tier === tier - 1 && CLASSES[k].next.includes(s.cls))[0] : null; s.cls = back || 'cinder'; for (const k of STATS) s.stat[k] = back ? Math.min(tier - 1, s.stat[k]) : Math.min(1, Math.floor(s.stat[k] / 2)); }
  refill(s); s.calm = 9; s.safe = w.rts && !s.bot ? 5 : 3; // a first-mark ship has nothing to lose but its points: its upgrades stay
  place(w, s);
  if (s.bot && seen(w, s.x, s.y)) away(w, s);
}
// a rival whose home you are looking at comes back outside the picture, as near to it as can be, and flies in
function away(w, s) {
  const h = homeOf(w, s) || s; for (let r = 300; r <= 1300; r += 100) for (let k = 0; k < 16; k++) { const x = wrap(h.x + Math.cos(k * .3927) * r, W), y = wrap(h.y + Math.sin(k * .3927) * r, H); if (!seen(w, x, y) && w.rocks.every((o) => dist({x, y}, o) > o.r + 60)) { s.x = x; s.y = y; return; } }
}
// what the wrecked captain is told
export function deathNote(w, s) {
  const by = s.lastBy && w.ships.find((q) => q.id === s.lastBy);
  const n = Math.max(0, (s.deaths || 1) - 1), who = by?.name || 'Another captain'; // the first wreck says the classic line, then they rotate
  const rocks = ['You flew into a rock. The rock is fine.', 'A rock moved first. It did not.', 'Rock: 1. You: still broke.', 'You hit a rock at speed. Physics sends its regards.'];
  const caps = [`${who} blew up your ship. Rude.`, `${who} shot you. Nothing personal. Probably.`, `${who} wrecked you and did not even say sorry.`, `${who} cashed you in for scrap. Rude again.`];
  return by ? caps[n % caps.length] : rocks[n % rocks.length];
}
// a spot away from everyone else (the best of a few throws)
export function place(w, s) {
  const home = homeOf(w, s); if (home) { beside(w, s, home); return; }
  let best = null, far = -1;
  for (let k = 0; k < 12; k++) {
    const p = {x: rnd(w) * W, y: rnd(w) * H}, d = Math.min(1e9, ...w.ships.filter((q) => q !== s).map((q) => dist(p, q)), ...w.rocks.map((o) => dist(p, o) * 4));
    if (d > far) { far = d; best = p; }
  }
  s.x = best.x; s.y = best.y;
}
function fire(w, s, m) {
  say(w, 'shot', s, s.id);
  s.cool = m.cooldown; s.energy -= m.cost; // the launch grace ends when a shot lands on a ship (below), not when you mine
  const a = s.gun ?? s.a, c = Math.cos(a), n = Math.sin(a);
  const k = CLASSES[s.cls];
  for (const [off, ang, share, v] of k.guns)
    w.shots.push({x: wrap(s.x - n * off, W), y: wrap(s.y + c * off, H), vx: s.vx + Math.cos(a + ang) * v, vy: s.vy + Math.sin(a + ang) * v, life: k.life || 1.2, dmg: m.damage * share, ore: m.damage * share * (k.ore || k.drill), by: s.id, ...(k.pierce && {pierce: k.pierce}), ...(k.seek && {seek: k.seek})});
}
// a sting turns after the nearest enemy in front of it: ships first, then drones
function steer(w, b, dt) {
  const v = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vy, b.vx); let best = null, bd = 330;
  for (const l of [w.ships, w.drones, w.scraps]) { for (const o of l) { if ((o.id === b.by || o.by === b.by) || !(o.hp > 0) || o.safe > 0 || o.out) continue; const [dx, dy] = delta(b.x, b.y, o.x, o.y), d = Math.hypot(dx, dy); if (d < bd && (dx * b.vx + dy * b.vy) > .3 * d * v) { bd = d; best = [dx, dy]; } } if (best) break; }
  if (!best) return; const off = wrap(Math.atan2(best[1], best[0]) - a + Math.PI, 2 * Math.PI) - Math.PI, t = a + Math.max(-b.seek * dt, Math.min(b.seek * dt, off)); b.vx = Math.cos(t) * v; b.vy = Math.sin(t) * v;
}
/** how far a ship's bolts reach, and how close it likes to be */
export const reach = (cls) => { const k = CLASSES[cls]; return Math.min(460, k.guns[0][3] * (k.life || 1.2) * .92); };
export const DWELL = 1; // passing over is not paying with points
// solo: let go near a world you can pay and the ship stops ON it, however fast its engine is (a fully upgraded ship used to slide right across)
function brake(w, s) {
  if (s.at && (s.bar || s.points || s.bank && w.worlds.find((q) => q.id === s.at)?.owner !== s.id)) return Math.min(50, Math.max(4.5, Math.hypot(s.vx, s.vy) / 16));
  const v = Math.hypot(s.vx, s.vy);
  if (v > 130 && (s.bar || s.points || s.bank) && w.worlds.some((p) => { if (p.owner === s.id) return false; const [dx, dy] = delta(s.x, s.y, p.x, p.y), d = Math.hypot(dx, dy); return d < (p.r + REACH) * 1.6 && (dx * s.vx + dy * s.vy) > .7 * d * v; })) return v / 40;
  return .5;
}
// a ship in reach of a world that is not its own unloads its bar there, gem by gem, until the claim is paid
function stepWorlds(w, dt) {
  for (const s of w.ships) {
    const p = s.hp > 0 && w.worlds.find((q) => (q.owner !== s.id || s.bar && !s.bot && (w.rts || !full(q))) && dist(q, s) < q.r + REACH);
    if (!p && w.rts && !s.bot && s.bar && s.hp > 0) {   // a ship with gems aboard that drifts close to its own home is drawn in: the reach is 1.5 times as wide for the pull, so a clumsy approach still docks
      const h = homeOf(w, s); if (h) { const d = dist(h, s), near = (h.r + REACH) * 1.5; if (d < near && d > .5) { const [dx, dy] = delta(s.x, s.y, h.x, h.y), k = 150 * dt / d; if (Math.hypot(s.vx, s.vy) < 160) { s.vx += dx * k; s.vy += dy * k; } } }
    }
    s.over = p && p.id === s.at ? s.over + dt : 0; s.at = p ? p.id : null; s.unload = Math.max(0, (s.unload || 0) - dt);
    if (s.paying && s.paying !== s.at) { const q = w.worlds.find((x) => x.id === s.paying), n = q && q.owner !== s.id && q.claim[s.id]; s.paying = null; if (n && s.hp > 0) w.events.push({k: 'left', x: q.x, y: q.y, by: s.id, text: `Not yours yet: ${need(w, s, q) - n} more gems. Your ${n} are kept.`}); }
    if (solo(w, s) && (!p || p.owner === s.id || s.bar || s.points)) s.dip = 0;
    if (!p || s.unload || s.over < DWELL) continue; // crossing a world costs nothing
    if (p.owner === s.id) { if (!s.bar) continue; s.bar--; s.unload = w.rts ? .06 : .1; if (w.rts && !s.bot) { s.bank = (s.bank || 0) + 1; s.delivered = 1; s.brought = (s.brought || 0) + 1; } else p.stock += GEM_STOCK; say(w, 'pay', p, s.id); continue; } // crystals brought home go into the base's project
    if (!s.bar && homeless(w, s) && s.bank > 0) { s.bank--; s.bar = 1; }   // nowhere to spend the bank: it pays for a world to live on
    if (!s.bar && s.points) { s.points--; s.bar = hold(s); } // stay, and a point not spent yet is gems again
    if (!s.bar && s.bank > 0 && solo(w, s) && (s.dip = (s.dip || 0) + dt) >= BANK_WAIT) { s.bank--; s.bar = 1; }   // the hold is empty: after a clear beat the bank goes on paying
    if (!s.bar) continue;
    if (solo(w, s)) { (p.fixed ||= {})[s.id] ??= asks(p, s.id, true); s.paying = p.id; }
    s.bar--; s.unload = s.bot && w.gentle ? .2 : solo(w, s) ? .06 : .1; p.claim[s.id] = (p.claim[s.id] || 0) + 1; (p.paid ||= {})[s.id] = w.t;
    say(w, 'pay', p, s.id);
    if (p.owner && p.claim[s.id] === 1) say(w, 'threat', p, p.owner); // the owner hears that someone has started
    if (p.claim[s.id] >= need(w, s, p)) {
      say(w, 'claim', p, s.id);
      for (const [id, n] of Object.entries(p.claim)) if (id !== s.id && n && !solo(w, w.ships.find((q) => q.id === id))) w.events.push({k: 'lost', x: p.x, y: p.y, by: id, text: `${s.name || 'A captain'} claimed ${p.name}: the ${n} gems you paid are lost`});
      if (p.owner) w.events.push({k: 'lost', x: p.x, y: p.y, by: p.owner, text: `${s.name || 'A captain'} took ${p.name}`});
      if (solo(w, s) && w.lead && w.lead.id === p.owner && !p.home) { const left = Math.min(HOLD_RIVAL, w.lead.left + BACK); w.events.push({k: 'respite', x: p.x, y: p.y, by: s.id, n: Math.round(left - w.lead.left)}); w.lead.left = left; }   // every world taken from the leader pushes his countdown back
      { const kept = w.rts ? Object.entries(p.claim).filter(([id, n]) => id !== s.id && n && solo(w, w.ships.find((q) => q.id === id))) : []; take(p, s); if (p.fixed) delete p.fixed[s.id]; for (const [id, n] of kept) p.claim[id] = n; }   // what you paid stays paid, whoever holds the world by then
      if (s.paying) s.paying = null; if (s.lostHome) { if (s.lostHome === p.id) { p.home = s.id; p.gifted = 1; } s.lostHome = null; }   // your old home is your home again
    }
  }
  for (const p of w.worlds) { fade(w, p); if (p.owner) colony(w, p, dt); }
}
// a claim nobody adds to stops being a threat after a while and later drains away, gem by gem;
// one whose captain has left or is out of the match is gone at once
export const QUIET = 45, KEPT = 90, DRAIN = 1;
const idle = (w, p, id) => w.t - (p.paid?.[id] ?? w.t);
function fade(w, p) {
  for (const id in p.claim) {
    const s = w.ships.find((q) => q.id === id);
    if (!s || s.out) { delete p.claim[id]; if (p.fixed) delete p.fixed[id]; continue; }
    const at = ((p.paid ||= {})[id] ??= w.t);
    if (w.t - at < KEPT || solo(w, s)) continue;   // solo: what you paid is kept for the whole match, so a world can be paid in as many trips as you like
    p.paid[id] = at + DRAIN; if (--p.claim[id] <= 0) delete p.claim[id];
  }
}
// a world changes hands: half its people are left, the buildings stand
function take(p, s) { p.gifted = 0; p.inc = 0; p.home = null; p.owner = s.id; p.claim = {}; p.pop = Math.max(1, p.pop / 2); p.stock = 0; p.levels.yard = 0; delete p.levels.bay; delete p.levels.stage; s.founded = true; }
function colony(w, p, dt) {
  p.tech = w.ships.find((s) => s.id === p.owner)?.tech || [];
  p.pop = Math.min(maxPop(p), p.pop + dt / 25);
  const human = w.rts && w.ships.find((s) => s.id === p.owner && !s.bot);
  if (human && !p.home) {   // a captured world: its gift on the day you take it, then it pays by itself
    if (!p.gifted) {
      p.gifted = 1; const g = giftOf(p);
      if (g === 'gun') p.levels.battery = Math.max(1, p.levels.battery || 0);
      if (g === 'dock') { p.levels.yard = Math.max(1, p.levels.yard || 0); launch(w, p); }
      w.events.push({k: 'gift', x: p.x, y: p.y, by: human.id, gift: g, text: `${p.name}: ${GIFTS[g].name}, ${GIFTS[g].about}`});
    }
    p.inc = (p.inc || 0) + dt * INCOME * (giftOf(p) === 'mine' ? 2 : 1);
    if (p.inc >= 1) { const n = Math.floor(p.inc); p.inc -= n; human.bank = (human.bank || 0) + n; w.events.push({k: 'income', x: p.x, y: p.y, by: human.id, n}); }
  }
  if (human) { // your worlds build what you buy, nothing by themselves; a lost guard ship is replaced
    const short = (p.levels.yard || 0) - w.drones.filter((d) => d.home === p.id && !d.repo).length;
    if (short > 0 && (p.refit = (p.refit ?? (w.raids ? GUARD.back : GUARD_BACK)) - dt) <= 0) { launch(w, p); p.refit = w.raids ? GUARD.back : GUARD_BACK; }
  } else {
  if ((p.levels[p.build] || 0) >= MAX_LEVEL) p.build = Object.keys(BUILDS).find((k) => (p.levels[k] || 0) < MAX_LEVEL) || p.build;
  if ((p.levels[p.build] || 0) < MAX_LEVEL) {
    p.stock += industry(p) * dt;
    if (p.stock >= cost(p)) { p.stock -= cost(p); p.levels[p.build] = (p.levels[p.build] || 0) + 1; if (p.build === 'yard') launch(w, p); w.events.push({k: 'built', x: p.x, y: p.y, by: p.owner, text: `${p.name} built ${BUILDS[p.build].name} ${p.levels[p.build]}: ${BUILDS[p.build].about}`}); }
  }
  }
  const guns = p.levels.battery || 0;
  p.cool = Math.max(0, p.cool - dt);
  if (!guns || p.cool) return;
  const foe = w.ships.find((s) => s.id !== p.owner && s.hp > 0 && !(s.safe > 0) && dist(p, s) < 260 && !spared(w, s, p.owner)) || w.drones.find((q) => q.repo && q.hp > 0 && dist(p, q) < 260);
  if (!foe) return;
  let [dx, dy] = delta(p.x, p.y, foe.x, foe.y); if (foe.repo) { const t = Math.max(0, Math.hypot(dx, dy) - p.r) / 420; dx += (foe.vx || 0) * t; dy += (foe.vy || 0) * t; }   // a tower aims ahead of repo men
  const d = Math.hypot(dx, dy) || 1;
  w.shots.push({x: wrap(p.x + dx / d * p.r, W), y: wrap(p.y + dy / d * p.r, H), vx: dx / d * 420, vy: dy / d * 420, life: .8, dmg: foe.repo ? GUARD.tower : (4 + 2 * guns) * (strong(w, foe) ? RIVALS.tower : 1), by: p.owner, auto: 1}); // auto: not the captain's own shot, it does not end their protection
  p.cool = 1.4 - .25 * guns;
}
// the order a tap on a world sends: the next project after the current one that is not finished
export function nextBuild(p) {
  const k = Object.keys(BUILDS), at = k.indexOf(p.build);
  const next = k.map((_, i) => k[(at + 1 + i) % k.length]).find((q) => (p.levels[q] || 0) < MAX_LEVEL) || p.build;
  return p.id + ':' + next;
}
// what a captain should be warned about now: others paying toward one of its worlds
// a solo player whose last world is gone: where to go to get one back (the old home while it is free, else the nearest free world), and what is still missing
export const homeless = (w, s) => !!(w.rts && !s.bot && s.founded && !s.out && !w.worlds.some((p) => p.owner === s.id));
export function wayBack(w, s) {
  if (!homeless(w, s)) return null;
  const p = w.worlds.find((q) => q.id === s.lostHome && !q.owner) || w.worlds.filter((q) => !q.owner).sort((a, b) => dist(s, a) - dist(s, b))[0] || w.worlds.slice().sort((a, b) => dist(s, a) - dist(s, b))[0];
  const cost = need(w, s, p) - (p.claim[s.id] || 0); return {p, cost, short: Math.max(0, cost - s.bar - (s.bank || 0)), far: Math.max(0, dist(s, p) - p.r)};
}
export function alerts(w, me) {
  const out = [], s = w.ships.find((q) => q.id === me);
  if (s?.founded && !s.out && !w.winner && !homeless(w, s) && !w.worlds.some((p) => p.owner === me)) out.push('No world left. One more wreck and you are out.');
  for (const p of w.worlds) if (p.owner === me) for (const [id, n] of Object.entries(p.claim)) if (id !== me && n && idle(w, p, id) < QUIET) out.push(`${w.ships.find((s) => s.id === id)?.name || 'A captain'} claims ${p.name} ${n}/${need(w, w.ships.find((q) => q.id === id) || {}, p)}`);
  return out;
}
// the worlds to go to now: yours that others are paying for, the nearest one of a rival who is counting down to the win,
// and, while you have gems and no world yet, the free one to take them to (one you have paid into, else the nearest)
export function wanted(w, me) {
  const out = [];
  for (const p of w.worlds) if (p.owner === me) { const by = Object.keys(p.claim).find((id) => id !== me && p.claim[id] && idle(w, p, id) < QUIET); if (by) out.push({p, by}); }
  const s = w.ships.find((q) => q.id === me);
  for (const c of [w.lead, w.alone]) {
    if (!c || c.id === me || !s) continue;
    const p = w.worlds.filter((q) => q.owner === c.id).sort((a, b) => dist(s, a) - dist(s, b))[0];
    if (p && !out.some((q) => q.p === p)) out.push({p, by: c.id});
  }
  const wb = s && wayBack(w, s); if (wb) out.push({p: wb.p, by: me});
  else if (s && (s.bar || s.points) && !w.worlds.some((p) => p.owner === me)) {
    const p = w.worlds.filter((q) => !q.owner).sort((a, b) => (b.claim[me] || 0) - (a.claim[me] || 0) || dist(s, a) - dist(s, b))[0];
    if (p && !out.some((q) => q.p === p)) out.push({p, by: me});
  }
  return out;
}
// the line under a world: what it costs you before you have paid anything
export function worldNote(p, me, rts = false) {
  if (rts && p.owner !== me && p.claim[me]) return `${asks(p, me, true) - p.claim[me]} more gems to ${p.owner ? 'take' : 'claim'} it`;
  if (rts && p.owner === me) return p.home === me ? `your ${STAGES[stage(p)-1].toLowerCase()}: bring gems here` : `yours: +${(INCOME * (giftOf(p) === 'mine' ? 2 : 1) * 60).toFixed(0)} a minute, ${GIFTS[giftOf(p)].name}`;
  if (p.owner === me) return p.home !== me ? '' : full(p) ? 'your home: all built' : `your home: gems here build ${BUILDS[(p.levels[p.build] || 0) < MAX_LEVEL ? p.build : nextBuild(p).split(':')[1]].name}`;
  const paid = p.claim[me] || 0;
  const gf = rts && giftOf(p) ? ` \u00b7 ${GIFTS[giftOf(p)].name}` : '';
  return paid ? `${paid}/${price(p)} gems paid${gf}` : `${asks(p, me, rts)} gems to ${p.owner ? 'take' : 'claim'}${gf}`;
}
// a world card's two lines: what it is building, and what a tap would switch to
export function cardText(p) {
  const line = (k) => (p.levels[k] || 0) >= MAX_LEVEL ? `${BUILDS[k].name} (${BUILDS[k].about}, done)` : `${BUILDS[k].name} (${BUILDS[k].about}, ${cost(p, k)})`;
  return {now: line(p.build), next: line(nextBuild(p).split(':')[1])};
}
function order(w, s, text) {
  const [id, k] = String(text).split(':'), p = w.worlds.find((q) => q.id === id);
  if (p && p.owner === s.id && Object.hasOwn(BUILDS, k)) p.build = k;
}
// guard ships: they circle their world, or their captain when called, and shoot strangers
export const YARD_HP = 22;
// solo with rent days: a captain's guard flies straight out of the yard (away from the captain, OUT seconds), patrols, and goes FOR what comes within SEE of its world
// hold: so many repo men at once turn on a world's first guard instead of landing (they shoot at the guard, never at a captain), more / dmgMore: what the second and third do; tower: a tower's bolt against repo men
export const GUARD = {out: 1.4, speed: 95, see: 560, ship: 300, near: 85, rush: 360, hold: 2, reach: 170, hp: 45, dmg: 3.5, cool: .7, bite: 2, bites: 1.3, more: 0, dmgMore: 2, tower: 14, back: 45};
function launch(w, p) {
  const d = {id: 'd' + ++w.nd, by: p.owner, home: p.id, x: p.x, y: wrap(p.y - p.r, H), vx: 0, vy: 0, a: 0, hp: YARD_HP, cool: 1}, boss = w.ships.find((s) => s.id === p.owner);
  if (w.raids && boss && !boss.bot) { const [dx, dy] = delta(boss.x, boss.y, p.x, p.y), a = Math.hypot(dx, dy) > 1 ? Math.atan2(dy, dx) : 0; d.born = w.t; d.hp = GUARD.hp; d.out = d.a = a; d.x = wrap(p.x + Math.cos(a) * p.r * .8, W); d.y = wrap(p.y + Math.sin(a) * p.r * .8, H); }
  else if (w.raids && boss) { d.born = w.t; d.out = d.a = -Math.PI / 2; d.y = wrap(p.y - p.r * .8, H); }   // a rival's lifts off its yard too
  w.drones.push(d);
}
// a guard of a solo captain starts no war: it shoots only at a rival who hit the captain in the last seconds (a rival it hits comes for the captain)
const angry = (w, by, s) => { const c = w.ships.find((q) => q.id === by); return !w.raids || !c || c.bot || c.lastBy === s.id && c.calm < 6; };
// whom a guard at home goes for: the repo man nearest to landing, then a drone or a stranger close to the world
function guardFoe(w, p, by) {
  const near = (list, far) => list.filter((q) => q.hp > 0 && dist(p, q) < far).sort((a, b) => dist(p, a) - dist(p, b))[0];
  return near(w.drones.filter((q) => q.repo && !q.landed), GUARD.see) || near(w.scraps, GUARD.ship) || near(w.ships.filter((s) => s.id !== by && !(s.safe > 0) && !spared(w, s, by) && angry(w, by, s)), GUARD.ship);
}
function stepDrones(w, dt) {
  // a ship belongs to the world that built it: when that world changes hands, it is gone
  w.drones = w.drones.filter((d) => {
    if (d.repo) {
      if (d.hp > 0) return !d.landed;
      say(w, 'pop', d, d.mark, d.big ? 30 : 12);
      for (let k = 0; k < (d.big ? RENT.bigLoot : RENT.loot); k++) dropGem(w, d.x, d.y, (rnd(w) - .5) * 150, (rnd(w) - .5) * 150);
      return false;
    }
    const p = w.worlds.find((q) => q.id === d.home);
    if (p?.owner !== d.by) return false;
    if (d.hp <= 0) { say(w, 'pop', d, d.by, 9); if (!w.rts || w.ships.find((s) => s.id === d.by)?.bot) p.levels.yard = Math.max(0, (p.levels.yard || 0) - 1); return false; }
    return true;
  });
  w.drones.forEach((d, n) => {
    if (d.repo) return;
    const p = w.worlds.find((q) => q.id === d.home), boss = w.ships.find((s) => s.id === d.by), follow = boss && boss.rally && boss.hp > 0;
    const c = follow ? boss : p, ring = follow ? 60 : p.r + 40, turn = w.t * .7 + n * 2.1;
    const launching = d.born !== undefined && w.t - d.born < GUARD.out, goes = w.raids && boss && !boss.bot && !follow && !launching ? guardFoe(w, p, d.by) : null; d.goes = goes ? 1 : 0;
    let tx = c.x + Math.cos(turn) * ring, ty = c.y + Math.sin(turn) * ring;
    if (goes) { const [qx, qy] = delta(goes.x, goes.y, d.x, d.y), a = Math.atan2(qy, qx) + .5; tx = goes.x + Math.cos(a) * GUARD.near; ty = goes.y + Math.sin(a) * GUARD.near; }   // round it, at gun distance
    const [dx, dy] = delta(d.x, d.y, tx, ty), far = Math.hypot(dx, dy) || 1;
    const speed = Math.min(follow ? 420 : goes ? GUARD.rush : 260, far * 3), lead = follow ? boss : goes;
    if (launching) { d.vx = Math.cos(d.out) * GUARD.speed; d.vy = Math.sin(d.out) * GUARD.speed; }
    else { d.vx += (dx / far * speed + (lead ? lead.vx : 0) - d.vx) * Math.min(1, 5 * dt); d.vy += (dy / far * speed + (lead ? lead.vy : 0) - d.vy) * Math.min(1, 5 * dt); }
    d.x = wrap(d.x + d.vx * dt, W); d.y = wrap(d.y + d.vy * dt, H); d.a = Math.atan2(d.vy, d.vx);
    if (goes) { const [gx, gy] = delta(d.x, d.y, goes.x, goes.y); d.a = Math.atan2(gy, gx); }
    if (goes?.repo) for (const q of w.drones.filter((q) => q.repo && q.hp > 0 && !q.landed && dist(q, d) < GUARD.reach && !(q.held > w.t && q.heldBy !== d.id)).sort((a, b) => dist(p, a) - dist(p, b)).slice(0, w.drones.find((q) => !q.repo && q.home === d.home) === d ? GUARD.hold : GUARD.more)) { q.held = w.t + .2; q.heldBy = d.id; }
    d.cool = Math.max(0, d.cool - dt);
    if (d.cool) return;
    if (goes) {   // aimed a little ahead of it
      const [gx, gy] = delta(d.x, d.y, goes.x, goes.y), g = Math.hypot(gx, gy) || 1; if (g > 230) return;
      const lx = gx + goes.vx * g / 440, ly = gy + goes.vy * g / 440, l = Math.hypot(lx, ly) || 1;
      w.shots.push({x: d.x, y: d.y, vx: lx / l * 440, vy: ly / l * 440, life: .7, dmg: w.drones.find((q) => !q.repo && q.home === d.home) === d ? GUARD.dmg : GUARD.dmgMore, by: d.by, auto: 1}); d.cool = GUARD.cool; return;
    }
    const foe = w.ships.find((s) => s.id !== d.by && s.hp > 0 && !(s.safe > 0) && dist(d, s) < 230 && !spared(w, s, d.by) && angry(w, d.by, s)) || w.drones.find((q) => q.by !== d.by && q.hp > 0 && dist(d, q) < 230);
    if (!foe) return;
    const [ex, ey] = delta(d.x, d.y, foe.x, foe.y), e = Math.hypot(ex, ey) || 1;
    w.shots.push({x: d.x, y: d.y, vx: ex / e * 440, vy: ey / e * 440, life: .7, dmg: 4, by: d.by, auto: 1});
    d.cool = .9;
  });
}
// rent day, solo only (the page sets w.raids): on a clock, repo ships come for your home world. Shot down they spill gems;
// each one that lands takes a person off the world, and a world with nobody left is repossessed. Every wave is bigger.
// Every repo ship that lands collects FEE gems from the bank (the bailiff double); only what the bank cannot pay is taken in people. The last person goes no
// sooner than after NOTICES unpaid rent days in a row and never in the first SAFE seconds, and every rent day is announced TELL seconds ahead with what to do about it.
export const LOAD = 12;   // the first load: the price of the first building. No rent day before it is home
export const RENT = {first: 80, every: 65, show: 45, warn: 20, from: 800, loot: 3, bigLoot: 14, most: 9, bonus: 4, fee: 10, tell: [30, 12], notices: 2, safe: 360};
export const rentDue = (n) => { const v = wave(n); return RENT.fee * (v.ships + (v.big ? 1 : 0)); };
// the rent grows with what you have banked and never faster: all rent days together never ask for more than half of the gems you brought home. rentStep is how big the next one may be (0: none comes yet)
export function rentStep(w, s) { const r = w.rent, left = (s.brought || 0) / 2 - (r.asked || 0); for (let k = r.n + 1; k > 0; k--) if (rentDue(k) <= left) return k; return 0; }
export const rentNext = (w, s) => rentDue(w.rent.step || rentStep(w, s) || 1);
// the line that says what the coming rent day costs and what to do about it
export function rentLine(w, s) {
  const r = w.rent; if (!r?.at || r.live) return '';
  const due = rentNext(w, s), short = due - (s.bank || 0), t = Math.max(1, Math.ceil(r.in));
  return short > 0 ? `Rent in ${t} s: bank ${short} more gems or fight` : `Rent in ${t} s: ${due} gems, your bank pays`;
}
export const wave = (n) => ({ships: Math.min(RENT.most, 1 + n), hp: 12 + 4 * n, speed: Math.min(105, 58 + 5 * n), big: n % 3 === 0});
function stepRent(w, dt) {
  if (!w.raids) return;
  const you = w.ships.find((s) => !s.bot); if (!you || you.out) return;
  const r = w.rent ||= {n: 0, in: RENT.first, at: null, live: 0, landed: 0};
  const tell = (k, p, text) => w.events.push({k, x: p.x, y: p.y, by: you.id, text});
  const repo = w.drones.filter((d) => d.repo);
  if (r.live) {
    const p = w.worlds.find((q) => q.id === r.at);
    for (const d of repo) {
      if (d.hp <= 0 || d.landed) continue;
      if (p?.owner !== you.id) { d.landed = true; continue; } // nothing left to take: they go
      const g = d.held > w.t && w.drones.find((q) => q.id === d.heldBy && q.hp > 0);
      if (g) {   // a guard ship is on it: it turns round it and shoots back, and does not get on towards the world
        const [gx, gy] = delta(d.x, d.y, g.x, g.y), l = Math.hypot(gx, gy) || 1, v = wave(r.k || r.n).speed * .8, s = d.k % 2 ? 1 : -1, near = l > 90 ? .6 : -.4;
        d.vx = (gx / l * near - gy / l * s * .8) * v; d.vy = (gy / l * near + gx / l * s * .8) * v; d.x = wrap(d.x + d.vx * dt, W); d.y = wrap(d.y + d.vy * dt, H); d.a = Math.atan2(gy, gx);
        d.cool = Math.max(0, d.cool - dt); if (!d.cool) { d.cool = GUARD.bites * (d.big ? .7 : 1); w.shots.push({x: d.x, y: d.y, vx: gx / l * 380, vy: gy / l * 380, life: .6, dmg: GUARD.bite, by: 'repo', auto: 1, atGuard: 1}); }
        continue;
      }
      const [dx, dy] = delta(d.x, d.y, p.x, p.y), far = Math.hypot(dx, dy) || 1, v = wave(r.k || r.n).speed * (d.big ? .7 : 1), sway = Math.sin(w.t * 2.2 + d.k * 1.9) * .35;
      d.vx = (dx / far - dy / far * sway) * v; d.vy = (dy / far + dx / far * sway) * v;
      d.x = wrap(d.x + d.vx * dt, W); d.y = wrap(d.y + d.vy * dt, H); d.a = Math.atan2(d.vy, d.vx);
      if (far > p.r + 8) continue;
      d.landed = true; r.landed++; const fee = RENT.fee * (d.big ? 2 : 1);
      if ((you.bank || 0) >= fee) { you.bank -= fee; r.paid = (r.paid || 0) + fee; tell('paid', p, `Rent paid from your bank: ${r.paid} gems`); continue; }
      const left = p.pop - (d.big ? 2 : 1); r.owed = 1; say(w, 'pop', d, you.id, 16);
      if (left < .5 && ((r.notices || 0) < RENT.notices || w.t - (you.joinT || 0) < RENT.safe)) { p.pop = Math.max(.5, Math.min(p.pop, 1)); continue; }   // not without fair warning
      p.pop = left;
      if (p.pop >= .5) { tell('lost', p, `Repo men landed on ${p.name}. ${Math.ceil(p.pop - .5)} more and it is theirs.`); continue; }
      if (p.home === you.id) you.lostHome = p.id;
      p.owner = null; p.home = null; p.claim = {}; p.pop = 0; p.levels = {}; p.stock = 0; you.founded = true; r.notices = 0; r.owed = 0;
      tell('lost', p, `${p.name} has been repossessed. Win it back before your next wreck.`);
    }
    if (repo.every((d) => d.landed || d.hp <= 0)) {
      if (!r.landed && p?.owner === you.id) {
        const n = RENT.bonus + 2 * r.n;
        for (let k = 0; k < n; k++) dropGem(w, you.x, you.y, (rnd(w) - .5) * 260, (rnd(w) - .5) * 260);
        tell('rent', p, `Rent dodged. ${n} gems they will not miss.`);
      }
      if (!r.owed) r.notices = 0;
      else if (p?.owner === you.id) { r.notices = (r.notices || 0) + 1; const more = rentNext(w, you); tell('due', p, r.notices < RENT.notices ? `Rent not paid. Bank ${more} gems for the next one` : `Last notice: bank ${more} gems or lose ${p.name}`); }
      r.live = 0; r.at = null; r.in = RENT.every; r.owed = 0; r.paid = 0;
    } else r.live = repo.filter((d) => !d.landed && d.hp > 0).length;
    return;
  }
  const p = homeOf(w, you) || w.worlds.find((q) => q.owner === you.id);
  r.at = p ? p.id : null;
  if (!p) { r.in = RENT.every; return; }
  if ((!you.delivered || you.brought < LOAD) && !r.n) { r.in = Math.max(r.in, RENT.show + 3); return; }   // a new player meets no bailiff before the first delivery
  const was = r.in; r.in -= dt;
  if (was > RENT.show && r.in <= RENT.show && !(r.step = rentStep(w, you))) { r.in = was; return; }   // nothing much banked since the last one: it waits
  if (RENT.tell.some((s) => was > s && r.in <= s)) tell('due', p, rentLine(w, you));
  if (r.in > 0) return;
  r.k = r.step || rentStep(w, you) || 1; r.step = 0; r.n++; r.asked = (r.asked || 0) + rentDue(r.k);
  const v = wave(r.k), place = (a, k) => { const b = a + (k - (v.ships - 1) / 2) * .16, far = RENT.from + (k % 3) * 70; return [wrap(p.x + Math.cos(b) * far, W), wrap(p.y + Math.sin(b) * far, H), b]; }, from = unseen(w, rnd(w) * 6.2832, (a) => Array.from({length: v.ships}, (_, k) => place(a, k)));   // out of the picture, wherever you look
  for (let k = 0; k < v.ships; k++) {
    const big = v.big && k === 0, [x, y, a] = place(from, k), hp = big ? v.hp * 6 : v.hp;
    w.drones.push({id: 'r' + ++w.nd, by: 'repo', repo: true, big, k, mark: you.id, x, y, vx: 0, vy: 0, a: a + Math.PI, hp, hp0: hp, cool: 0});
  }
  r.live = v.ships; r.landed = 0; r.in = 0;
  tell('raid', p, v.big ? `Rent day ${r.n}. They brought the bailiff.` : `Rent day ${r.n}. Shoot them before they land on ${p.name}.`);
}
// two ways to win: keep most of the worlds for HOLD seconds, or be the only captain with any for LAST seconds
export const MOST = 4, HOLD = 120, LAST = 60, LIMIT = 35 * 60;   // your own hold is 2 minutes, a rival's 4 (the last one standing: yours 1, a rival's 3); in a shared match, which has a time limit of 35 min; a solo match has its own times and no limit, below
export const HOLD_RIVAL = 240, LAST_RIVAL = 180, GATE = 10 * 60;   // a shared match: no countdown before minute 10
// a solo match (RJ: "as soon as I started figuring out the game, the match ended"): who plays well can win from minute 8 (your countdown may start at 6:30 and takes 90 s), nobody loses before minute 14
// (a rival's starts at 10:00 at the earliest, not before your eight missions are done, and takes 4 minutes), and there is no time limit. From minute 14 it comes to an end: MOST worlds are no longer needed,
// holding more than anybody else starts the countdown (as many as you is not more), a rival's never ends before minute 18. KEEP PLAYING (w.keep) goes on without an end
export const SOLO = {gate: 390, hold: 90, last: 60, rivalGate: GATE, rival: HOLD_RIVAL, late: 840, over: 1080, short: 120};
export const rivalHold = (w) => w.t < SOLO.late ? SOLO.rival : Math.min(SOLO.rival, Math.max(SOLO.short, SOLO.over - w.t));
function stepMatch(w, dt) {
  const held = {};
  for (const p of w.worlds) if (p.owner && !p.home) held[p.owner] = (held[p.owner] || 0) + 1;
  const any = {}; for (const p of w.worlds) if (p.owner) any[p.owner] = 1;
  const human = w.ships.find((s) => !s.bot && !s.out), one = !!(w.raids && human), late = one && w.t >= SOLO.late, open = !w.keep && (!human || w.t >= (one ? SOLO.gate : GATE));   // (a match of computer captains only has no gate: there is nobody to learn)
  const mine = (id) => id === human.id, may = (id) => !one || mine(id) || late || w.t >= SOLO.rivalGate && human.done8, holdFor = (id) => one ? mine(id) ? SOLO.hold : rivalHold(w) : !human || id === human.id ? HOLD : HOLD_RIVAL, lastFor = (id) => one ? mine(id) ? SOLO.last : rivalHold(w) : !human || id === human.id ? LAST : LAST_RIVAL;   // the long reaction time is for a human; matches of computer captains only keep the old pace
  const before = [w.lead?.id, w.alone?.id];
  if (open) {
    const was = w.lead, most = Math.max(0, ...Object.values(held)), full = (id) => held[id] >= MOST && may(id), ahead = (id) => late && held[id] === most && (mine(id) || !(held[human.id] === most)), top = full(w.lead?.id) || ahead(w.lead?.id) ? w.lead.id : Object.keys(held).find(full) || Object.keys(held).find(ahead);
    w.lead = top ? {id: top, left: (w.lead?.id === top ? w.lead.left : holdFor(top)) - dt} : null;
    if (was && !w.lead && solo(w, human) && was.id !== human.id) w.events.push({k: 'stopped', x: human.x, y: human.y, by: human.id, text: 'Countdown stopped'});
    const ids = Object.keys(any), rivals = w.ships.filter((s) => s.founded).length > 1;
    w.alone = rivals && ids.length === 1 && may(ids[0]) ? {id: ids[0], left: (w.alone?.id === ids[0] ? w.alone.left : lastFor(ids[0])) - dt} : null;
    for (const c of [w.lead, w.alone]) if (c && !before.includes(c.id)) say(w, 'countdown', {x: 0, y: 0}, c.id);
  } else { w.lead = null; w.alone = null; }
  const over = (c) => c && c.left <= 1e-6 && (!one || mine(c.id) || late);   // a rival's end waits until the clock shows 14:00
  if (over(w.lead)) { w.winner = w.lead.id; w.why = 'most'; }
  else if (over(w.alone)) { w.winner = w.alone.id; w.why = 'last'; }
  else if (!w.raids && w.t >= LIMIT && w.ships.length) { // a shared match only: time: most worlds, then most wrecks, then most gems carried
    const rank = (s) => (held[s.id] || 0) * 1e8 + s.kills * 1e4 + s.bar + s.points * hold(s);
    w.winner = w.ships.filter((s) => !s.out).sort((a, b) => rank(b) - rank(a))[0]?.id || w.ships[0].id; w.why = 'time';
  }
  if (w.winner) { w.winnerName = w.ships.find((s) => s.id === w.winner)?.name || null; say(w, 'win', {x: 0, y: 0}, w.winner); }
}
function dropGem(w, x, y, vx = 0, vy = 0, src, n = 1) { w.gems.push({x: wrap(x, W), y: wrap(y, H), vx, vy, life: GEM_LIFE, ...(src ? {src} : {}), ...(n > 1 ? {n} : {})}); }   // src 'g': it came out of a giant (kept only to measure the balance)
function killMiner(w, m) { if (m.gem) dropGem(w, m.x, m.y, (rnd(w) - .5) * 60, (rnd(w) - .5) * 60); m.gem = 0; m.st = 'dead'; m.t = w.t + MINER.rest; say(w, 'boing', m, m.by); }
function stepGems(w, dt) { const full = RULES[w.world]?.full || Infinity;
  for (const q of w.gems) {
    if (w.harvs.length && !q.hv) for (const h of w.harvs) if (dist(q, h) < MINER.reach) { q.hv = h.id; break; }   // the harvester's ring pulls loose gems in
    if (q.hv) { const h = w.harvs.find((x) => x.id === q.hv); if (!h || dist(q, h) > MINER.reach + 40) q.hv = null; else { const [dx, dy] = delta(q.x, q.y, h.x, h.y), d = Math.hypot(dx, dy) || 1; q.vx = dx / d * 190; q.vy = dy / d * 190; q.x = wrap(q.x + q.vx * dt, W); q.y = wrap(q.y + q.vy * dt, H); q.life = (q.life ?? GEM_LIFE) - dt; if (d < 18) { q.life = 0; h.load += q.n || 1; const ow = w.ships.find((x) => x.id === h.by); if (ow) ow.earned = (ow.earned || 0) + (q.n || 1); say(w, 'hscoop', h, h.by); } continue; } }
    let near = null, d = 1e9;
    for (const s of w.ships) { if (s.hp <= 0 || s.bar >= full && !s.bot) continue; const k = dist(q, s); if (k < Math.max(magnet(s), s.beam ? (s.botsOut ? LASER.pullBots : LASER.pull) : 0) && k < d) { d = k; near = s; } }
    if (near) { // pulled straight in, harder the closer it is
      const [dx, dy] = delta(q.x, q.y, near.x, near.y), v = 120 + (Math.max(magnet(near), near.beam ? (near.botsOut ? LASER.pullBots : LASER.pull) : 0) - d) * 4;
      q.vx = dx / (d || 1) * v; q.vy = dy / (d || 1) * v;
    } else { q.vx *= 1 - 1.5 * dt; q.vy *= 1 - 1.5 * dt; }
    q.x = wrap(q.x + q.vx * dt, W); q.y = wrap(q.y + q.vy * dt, H); q.life = (q.life ?? GEM_LIFE) - dt;
    if (near && dist(q, near) < PICK) { q.life = 0; for (let k = 0; k < (q.n || 1); k++) collect(w, near); const gt = (near.got ||= {g: 0, all: 0}); gt.all += q.n || 1; if (q.src) gt.g += q.n || 1; }
  }
  w.gems = w.gems.filter((q) => q.life > 0);
}
// a bigger ship has a bigger hold, so each of its points costs more gems (and it carries more to a world)
export const hold = (s) => CLASSES[s.cls].hold;
function collect(w, s) { s.earned = (s.earned || 0) + 1; say(w, 'gem', s, s.id); if (w.rts && !s.bot) { s.bar++; return; } if (++s.bar >= hold(s)) { s.bar = 0; s.points++; say(w, 'point', s, s.id); } }

// computer captains: they see the same world and press the same controls, nothing more
const NAMES = ['Vesk', 'Orla', 'Tamsin', 'Brannoc', 'Iyo', 'Sefa', 'Quill', 'Maro'];
export const PEACE = 30, MERCY = 32; // captains leave a ship alone for 32 s after it was wrecked, unless it fires on them first
export function addBot(w) {
  const n = w.ships.filter((s) => s.bot).length, s = addShip(w, 'bot' + (n + 1));
  s.bot = true; s.name = 'BOT ' + NAMES[n % NAMES.length]; place(w, s); s.a = rnd(w) * 6.283;
  return s;
}
const nearest = (list, from, max, fit = () => true) => { let best = null, d = max; for (const o of list) if (fit(o)) { const k = dist(from, o); if (k < d) { d = k; best = o; } } return best; };
const wish = (p) => !p.levels.battery ? 'battery' : !p.levels.yard ? 'yard' : !p.levels.lab ? 'lab' : 'foundry';
// which captains settle early: about one in three, a different set each match (it was always bot 3)
export const settler = (w, s) => (+s.id.slice(3) + w.seed * 7 + (w.seed >> 2)) % 3 === 0;
export function botInput(w, s) {
  const out = {}, m = stats(s), beat = Math.floor(w.t * 10) % 2;
  if (s.points && beat) { const low = STATS.filter((k) => s.stat[k] < cap(s)).sort((a, b) => s.stat[a] - s.stat[b])[0]; if (low) out.spend = low; }
  if (maxed(s) && beat) { const next = CLASSES[s.cls].next; if (next.length) out.evolve = next[(+s.id.slice(3) + (w.seed || 0)) % next.length]; /* another mix of ships every match */  }
  // they pick a fight only up close, or with whoever is unloading at one of their worlds; hurt, they break off
  const mine = beat && w.worlds.find((p) => p.owner === s.id && p.build !== wish(p));
  if (mine) out.build = mine.id + ':' + wish(mine);
  const prey = w.hunt?.ids.includes(s.id) && w.t > w.hunt.go ? w.ships.find((o) => !o.bot && o.hp > 0 && !(o.safe > 0)) : null, meek = w.rts && w.t - (s.wrecked ?? -1e9) < MERCY / 2 && !(s.calm < 3);   // (solo: a rival that just came back starts nothing)
  const foe = prey || meek ? prey : w.t > (w.gentle ? PEACE * 5 : PEACE) ? nearest(w.ships, s, 420, (o) => o !== s && o.hp > 0 && !(o.safe > 0) && (w.gentle && !o.bot ? s.lastBy === o.id || w.worlds.some((p) => p.owner === s.id && p.id === o.at) : power(o) >= .6 * power(s) || s.lastBy === o.id || w.worlds.some((p) => p.owner === s.id && p.id === o.at)) && !(w.rts ? spared(w, o, s.id) : w.t - (o.wrecked ?? -1e9) < MERCY && s.lastBy !== o.id) && (dist(s, o) < 280 || s.lastBy === o.id && s.calm < 4 || w.worlds.some((p) => p.owner === s.id && p.id === o.at))) : null;
  const weak = (s.hp + s.shield) < .6 * (m.hullMax + m.shieldMax);
  const gem = nearest(w.gems, s, 450), rock = nearest(w.rocks, s, 2000, (o) => !o.spire);
  let goal = null, keep = 0, shoot = false, run = false;
  const trained = CLASSES[s.cls].tier > 1 || settler(w, s); // some settle early, the rest arm first
  // they call on free worlds first, and go against a defended one only when whole and already refitted
  const dest = trained && (s.bar >= 5 || s.at && s.bar) ? nearest(w.worlds, s, 4000, (p) => !p.owner) || (!weak && (CLASSES[s.cls].tier > 1 || w.t > 60) ? nearest(w.worlds, s, 4000, (p) => p.owner !== s.id && !p.home) : null) : null;
  if (foe && weak) { goal = foe; run = true; }
  // a captain starts a fight only in good shape and in its hunting spells (every other 20 s), or to defend its world; else it only shoots back
  else if (foe && (prey || s.lastBy === foe.id && s.calm < 3 || (s.hp + s.shield) > .85 * (m.hullMax + m.shieldMax) && (foe.at && w.worlds.some((p) => p.owner === s.id && p.id === foe.at) || Math.floor(w.t / 20 + +s.id.slice(3)) % 2 === 0))) { goal = foe; keep = CLASSES[s.cls].keep || 190; shoot = true; }
  else if (dest) { goal = dest; keep = dest.r * .6; }
  else if (gem) goal = gem;
  else if (rock) { goal = rock; keep = rock.r + 130; shoot = true; }
  // about to hit a rock: get out of its way first
  for (const o of w.rocks) {
    const [rx, ry] = delta(o.x, o.y, s.x, s.y), vx = s.vx - o.vx, vy = s.vy - o.vy;
    const soon = Math.max(0, Math.min(1, -(rx * vx + ry * vy) / (vx * vx + vy * vy || 1))), px = rx + vx * soon, py = ry + vy * soon;
    if (Math.hypot(px, py) < o.r + 14) {
      const off = wrap(Math.atan2(py || ry, px || rx) - s.a + Math.PI, 2 * Math.PI) - Math.PI;
      out.turn = Math.max(-1, Math.min(1, off * 6)); out.thrust = Math.abs(off) < 1.3 ? 1 : 0; out.fire = Math.abs(off) > 2.6 && s.energy > 15 ? 1 : 0;
      return out;
    }
  }
  if (beat && !!foe !== !!s.rally) out.rally = 1; // call the guard ships into a fight
  const guns = nearest(w.worlds, s, 300, (p) => p.owner && p.owner !== s.id && p.levels.battery && p !== goal);
  if (guns && !(goal && foe === goal && !weak)) { goal = guns; run = true; shoot = false; }
  if (!goal) return out;
  const d = dist(s, goal), lead = shoot ? d / CLASSES[s.cls].guns[0][3] : 0;
  if (shoot && !foe && d < 230 && s.energy > 30) out.laser = 1;   // the computer captains hold MINE on a rock too (their two free bots then work)
  let [ax, ay] = delta(s.x, s.y, goal.x + ((goal.vx || 0) - (shoot ? s.vx : 0)) * lead, goal.y + ((goal.vy || 0) - (shoot ? s.vy : 0)) * lead);
  if (run) { ax = -ax; ay = -ay; }
  // to fly: allow for drift, and lean away from a rock in the way
  let dx = ax - s.vx * .5, dy = ay - s.vy * .5;
  const near = nearest(w.rocks, s, 140, (o) => o !== goal && dist(s, o) < o.r + 45);
  if (near) { const [rx, ry] = delta(near.x, near.y, s.x, s.y), k = 1.5 * Math.hypot(dx, dy) / (Math.hypot(rx, ry) || 1); dx += rx * k; dy += ry * k; }
  const turnTo = (x, y) => wrap(Math.atan2(y, x) - s.a + Math.PI, 2 * Math.PI) - Math.PI;
  const speed = Math.hypot(s.vx, s.vy), aim = turnTo(ax, ay), go = run || d > keep, off = go ? turnTo(dx, dy) : aim;
  out.turn = Math.max(-1, Math.min(1, off * 6));
  out.thrust = go && Math.abs(off) < .9 && speed < (gem && goal === gem ? 210 : 290) ? 1 : 0;
  out.fire = shoot && Math.abs(aim) < (foe ? .14 : .2) && d < reach(s.cls) && s.energy > (foe ? 8 : 20) ? 1 : 0;
  return out;
}

// what the player holds (keys, thumb stick and fire button, mouse) turned into ship controls
export function controls({keys = {}, stick = null, fire = false, laser = false, mouse = null} = {}) {
  const turn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const out = {turn, thrust: keys.KeyW || keys.ArrowUp ? 1 : 0, fire: keys.Space || fire ? 1 : 0, laser: keys.KeyE || keys.ShiftLeft || keys.ShiftRight || laser ? 1 : 0};
  const push = stick ? Math.hypot(stick.x, stick.y) : 0;
  if (push > .15) { out.aim = Math.atan2(stick.y, stick.x); if (push > .6) out.thrust = 1; }
  if (mouse) {
    if (!turn && push <= .15 && Math.hypot(mouse.dx, mouse.dy) > 8) out.aim = Math.atan2(mouse.dy, mouse.dx);
    if (mouse.left) out.fire = 1;
    if (mouse.right) out.thrust = 1;
  }
  return out;
}

// the sky behind: scattered once, and dragged by a camera that keeps counting across the arena's edges
export const stars = (n) => { const h = (k) => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); }; return Array.from({length: n}, (_, i) => ({x: h(i + 1) * 2003, y: h(i + 977) * 1999, z: .15 + (i % 5) * .09})); };
export function follow(cam, o) {
  if (!cam) return {x: o.x, y: o.y, ux: o.x, uy: o.y};
  const [dx, dy] = delta(cam.x, cam.y, o.x, o.y);
  cam.x = o.x; cam.y = o.y; cam.ux += dx; cam.uy += dy; return cam;
}
export const starAt = (s, cam, vw, vh) => [wrap(s.x - cam.ux * s.z, vw), wrap(s.y - cam.uy * s.z, vh)];
