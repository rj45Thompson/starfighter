// Broke Astro Miner Simulator pictures: sprites rendered top-down from CC0 Meshy models (see ART.md). Drawing only, no rules.
// Every draw* takes the game object and screen place opts {x, y, colour}; it returns false while the pictures
// are not there (still loading, or failed), so the caller can fall back to its own plain shapes.

export const SHIPS = ['cinder', 'kite', 'maul', 'heron', 'bastion', 'mole', 'needle', 'blunder', 'hornet', 'disco', 'rail', 'crab'];
export const ROCK_KINDS = 3, ROCK_FRAMES = 36, ROCK_COLS = 6, GEM_FRAMES = 12, WORLD_KINDS = 7;
export const SCALE = {pc: 2.4, phone: 1.3}; // sprite pixels per world unit
export const FILES = [...SHIPS, 'drone', 'station', 'gem',
  ...Array.from({length: ROCK_KINDS}, (_, i) => 'rock' + i), ...Array.from({length: WORLD_KINDS}, (_, i) => 'world' + i)];
const GEM_SIZE = 17, STATION_SIZE = 50;

const img = {}, cache = new Map();
let loading = null, scale = SCALE.pc;
export let ready = false, detail = 'pc';

export function load(want) {
  if (loading && (!want || want === detail)) return loading;
  detail = want || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'phone' : 'pc');
  scale = SCALE[detail]; ready = false; cache.clear();
  const tag = detail;
  loading = Promise.all(FILES.map((name) => new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => { if (tag === detail) img[name] = i; ok(); };
    i.onerror = () => no(new Error('art missing: ' + tag + '/' + name));
    i.src = new URL(`./art/${tag}/${name}.webp`, import.meta.url).href;
  }))).then(() => { if (tag === detail) ready = true; return true; });
  return loading;
}

// where a sprite is, for the screens that show one as a picture
export const url = (name, set = 'pc') => new URL(`./art/${set}/${name}.webp`, import.meta.url).href;

const TAU = Math.PI * 2;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const kept = (key, make) => { let c = cache.get(key); if (!c) cache.set(key, c = make()); return c; };
const place = (o, opts) => [opts.x ?? o.x, opts.y ?? o.y];
// a steady number from what never changes about a thing, so it looks the same every frame (also online)
const hash = (...n) => { let h = 0; for (const v of n) h = (Math.imul(h, 31) + Math.floor(Math.abs(v) * 1000)) >>> 0; h ^= h >>> 7; return Math.imul(h, 2654435761) >>> 0; };
// a round haze in any CSS colour (the game also hands out hsl colours)
const glow = (colour, soft) => kept(`glow ${colour} ${soft}`, () => {
  const c = canvas(64, 64), g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, `rgba(0,0,0,${soft})`); f.addColorStop(.55, `rgba(0,0,0,${soft * .45})`); f.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = f; g.fillRect(0, 0, 64, 64); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, 64, 64); return c;
});

const shade = () => kept('shade', () => { const c = canvas(64, 64), g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(4,3,8,.7)'); f.addColorStop(.6, 'rgba(4,3,8,.4)'); f.addColorStop(1, 'rgba(4,3,8,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return c; });
// the hull with a thin rim in the captain's colour, made once per picture and colour
const rimmed = (name, colour) => kept(`${name} ${colour}`, () => {
  const src = img[name], line = Math.max(1, Math.round(1.6 * scale)), pad = line + 1;
  const flat = canvas(src.width, src.height), f = flat.getContext('2d');
  f.drawImage(src, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = colour; f.fillRect(0, 0, src.width, src.height);
  const c = canvas(src.width + pad * 2, src.height + pad * 2), g = c.getContext('2d');
  for (let k = 0; k < 12; k++) g.drawImage(flat, pad + Math.cos(k / 12 * TAU) * line, pad + Math.sin(k / 12 * TAU) * line);
  g.drawImage(src, pad, pad);
  return c;
});

function craft(ctx, name, o, t, opts) {
  const [x, y] = place(o, opts), colour = opts.colour || '#2bb6d6';
  const K = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 1.15 : 1;   // a little larger under a thumb
  const pic = rimmed(name, colour), w = pic.width / scale * K, h = pic.height / scale * K;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.a || 0);
  const half = img[name].width / scale / 2, speed = Math.hypot(o.vx || 0, o.vy || 0);
  ctx.drawImage(glow(colour, .5), -w * .95, -w * .95, w * 1.9, w * 1.9);   // a soft glow in the captain's colour, so a dark hull is easy to find
  if (speed > 40) { // the drive flares with speed, and flickers
    const len = Math.min(1, speed / 320) * half * 1.3 * (.85 + .15 * Math.sin(t * 40 + half));
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow('#ff9a45', .95), -half - len, -h * .14, len * 1.6, h * .28);
    ctx.globalCompositeOperation = 'source-over';
  }
  // a soft dark halo first, so a dark hull never melts into a rock of its own colour; the hull itself is lifted a little, and the drive always glows
  ctx.drawImage(shade(), -w * .75, -w * .75, w * 1.5, w * 1.5);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow('#ff9a45', .55), -half * K - w * .14, -h * .12, w * .34, h * .24); ctx.globalCompositeOperation = 'source-over';
  if ('filter' in ctx) ctx.filter = 'brightness(1.12)';
  ctx.drawImage(pic, -w / 2, -h / 2, w, h);
  if ('filter' in ctx) ctx.filter = 'none';
  ctx.restore();
}

export function drawShip(ctx, ship, t = 0, opts = {}) {
  if (!ready) return false;
  craft(ctx, SHIPS.includes(ship.cls) ? ship.cls : 'cinder', ship, t, opts);
  return true;
}

export function drawDrone(ctx, drone, t = 0, opts = {}) {
  if (!ready) return false;
  craft(ctx, 'drone', drone, t, opts);
  return true;
}

// which rock, where in its tumble, and which way up: from its size and drift, which never change
export function rockLook(o, t) {
  const h = o.gx !== undefined ? hash(o.r0 ?? o.r, o.gx, o.gy) : hash(o.r0 ?? o.r, o.vx || 0, o.vy || 0), way = h & 8 ? -1 : 1, rate = 3 + (h >>> 4) % 5; // frames a second
  const frame = (((h >>> 8) % ROCK_FRAMES + Math.floor(t * rate) * way) % ROCK_FRAMES + ROCK_FRAMES) % ROCK_FRAMES;
  return {kind: h % ROCK_KINDS, frame, turn: (h >>> 16) % 628 / 100 + t * way * .05, tint: (h >>> 12) % 3, flip: h & 16 ? -1 : 1, sx: .88 + (h >>> 24) % 25 / 100};   // tint 0 as painted, 1 colder, 2 warmer; a mirror and a squash, so three shapes do not read as three shapes
}

// the same painted sheet in a colder or a warmer cast, made once
const rockSheet = (kind, tint) => !tint ? img['rock' + kind] : kept(`rock${kind} tint${tint}`, () => {
  const src = img['rock' + kind], c = canvas(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint === 1 ? 'rgba(70,120,190,.26)' : 'rgba(200,120,70,.24)'; g.fillRect(0, 0, c.width, c.height); c.url = src.url; c.src = src.src; return c;   // (same picture, a different cast)
});
export function drawRock(ctx, rock, t = 0, opts = {}) {
  if (!ready) return false;
  const [x, y] = place(rock, opts), {kind, frame, turn} = rockLook(rock, t);
  const L = rockLook(rock, t), sheet = rockSheet(kind, L.tint), c = sheet.width / ROCK_COLS, d = rock.r * 2.12 * (rock.r > 40 ? 1 : 1);
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(L.sx * L.flip, 2 - L.sx);
  ctx.drawImage(sheet, frame % ROCK_COLS * c, Math.floor(frame / ROCK_COLS) * c, c, c, -d / 2, -d / 2, d, d);
  ctx.restore();
  if (rock.hp !== undefined) { // struck: it smoulders
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const e = rock.r * (1.45 + .12 * Math.sin(t * 12));
    ctx.drawImage(glow('#ff6a1f', .32), x - e / 2, y - e / 2, e, e);
    ctx.restore();
  }
  return true;
}

export function drawGem(ctx, gem, t = 0, opts = {}) {
  if (!ready) return false;
  if (gem.life <= 8 && !((t * 6 | 0) % 2)) return true; // about to fade: it blinks
  const [x, y] = place(gem, opts), sheet = img.gem, c = sheet.width / GEM_FRAMES;
  // life + t is fixed for a gem, up to float noise: counted in whole 60ths so the noise cannot tip the rounding
  const h = hash(Math.round(((gem.life ?? 0) + t) * 60)), frame = (h % GEM_FRAMES + Math.floor(t * 9)) % GEM_FRAMES;
  ctx.drawImage(glow('#39e75f', .6), x - 11, y - 11, 22, 22);
  ctx.drawImage(sheet, frame * c, 0, c, c, x - GEM_SIZE / 2, y - GEM_SIZE / 2, GEM_SIZE, GEM_SIZE);
  return true;
}

// a bolt is light, not a model: drawn once per colour and turned the way it flies
export function drawShot(ctx, shot, t = 0, opts = {}) {
  const [x, y] = place(shot, opts), colour = opts.colour || '#ffd166';
  const pic = kept(`bolt ${colour}`, () => {
    const c = canvas(72, 24), g = c.getContext('2d');
    // halo, body, hot core: [centre, half length, half height, colour, strength]
    for (const [cx, rx, ry, fill, a] of [[36, 34, 11, colour, .35], [44, 24, 6, colour, .9], [52, 13, 3, '#ffffff', 1]]) {
      g.globalAlpha = a; g.fillStyle = fill; g.beginPath(); g.ellipse(cx, 12, rx, ry, 0, 0, TAU); g.fill();
    }
    return c;
  });
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(shot.vy, shot.vx));
  ctx.drawImage(pic, -16, -5, 22, 10);
  ctx.restore();
  return true;
}

export const worldKind = (p) => (parseInt(String(p.id).slice(1), 10) || 0) % WORLD_KINDS;

// the planet fills radius p.r; rings, names and claim arcs stay with the caller, drawn on top
export function drawWorld(ctx, world, t = 0, opts = {}) {
  if (!ready) return false;
  const [x, y] = place(world, opts), r = world.r, air = r * 2.7;
  const tint = ['#4f9dff', '#b56cf0', '#ffa53d', '#59d6ff', '#c9a27c', '#ff6a5a', '#4fd6b0'][worldKind(world)];
  ctx.drawImage(glow(tint, .55), x - air / 2, y - air / 2, air, air);
  ctx.drawImage(img['world' + worldKind(world)], x - r, y - r, r * 2, r * 2);
  if (world.owner && world.levels?.yard) { // the shipyard circles its world
    const a = t * .25 + worldKind(world), sx = x + Math.cos(a) * r * .95, sy = y + Math.sin(a) * r * .95;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * .5);
    ctx.drawImage(img.station, -STATION_SIZE / 2, -STATION_SIZE / 2, STATION_SIZE, STATION_SIZE);
    ctx.restore();
  }
  return true;
}

// a far ember-and-blue haze that repeats without a seam; painted by code, the stars stay with the caller
const SKY = 1024;
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const sky = () => kept('sky', () => {
  const c = canvas(SKY, SKY), g = c.getContext('2d');
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const puff = (x, y, r, colour, a) => {
    for (const dx of [-SKY, 0, SKY]) for (const dy of [-SKY, 0, SKY]) {
      const cx = x + dx, cy = y + dy;
      if (cx + r < 0 || cy + r < 0 || cx - r > SKY || cy - r > SKY) continue;
      const f = g.createRadialGradient(cx, cy, 0, cx, cy, r); f.addColorStop(0, rgba(colour, a)); f.addColorStop(1, rgba(colour, 0));
      g.fillStyle = f; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  };
  for (const [colour, a, n] of [['#1d3a46', .09, 5], ['#4a1a30', .09, 4], ['#6b2a12', .07, 3]]) {   // the far haze: deep teal, oxblood, rust
    for (let k = 0; k < n; k++) {
      const x = rnd() * SKY, y = rnd() * SKY;
      for (let j = 0; j < 9; j++) puff(x + (rnd() - .5) * 300, y + (rnd() - .5) * 200, 70 + rnd() * 150, colour, a);
    }
  }
  if (typeof Image === 'function') {   // the painted nebula (art/SOURCES.txt) lands on the haze when it arrives
    const pic = new Image();
    pic.onload = () => { g.globalCompositeOperation = 'lighter'; g.drawImage(pic, 0, 0, SKY, SKY); g.globalCompositeOperation = 'source-over'; };
    pic.src = new URL('./art/backdrop.webp', import.meta.url).href;
  }
  return c;
});

// cam is the follow camera (ux, uy keep counting across the arena's edges); vw, vh the view in world units
export function drawBackdrop(ctx, cam, vw, vh) {
  const pic = sky(), ox = -((((cam.ux * .07) % SKY) + SKY) % SKY), oy = -((((cam.uy * .07) % SKY) + SKY) % SKY);
  // one fill with a repeating pattern: separate tiles would leave a line where they meet on a part pixel
  ctx.save(); ctx.translate(ox, oy); ctx.fillStyle = ctx.createPattern(pic, 'repeat'); ctx.fillRect(-ox, -oy, vw, vh); ctx.restore();
  return true;
}
