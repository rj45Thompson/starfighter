# play-test of 12-17: Restart asks first; no BACK during play on a phone; upgrade buttons can be put away; world names keep off the radar and the title; the nebula repeats without a seam
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, SIZES, drawn, ROOT
import numpy as np; from PIL import Image
a = np.asarray(Image.open(pathlib.Path(ROOT) / 'art/backdrop.webp').convert('RGB')).astype(float)
for ax, name in ((1, 'left to right'), (0, 'top to bottom')):
    b = np.moveaxis(a, ax, 0); inside = np.abs(np.diff(b, axis=0)).mean(axis=(1, 2)).max(); wrap = np.abs(b[0] - b[-1]).mean()
    ok(wrap < inside * 1.3, f'nebula repeats {name} without a seam (step over the edge {wrap:.2f}, the biggest step inside the picture {inside:.2f})')
SIZES['pt'] = dict(viewport={'width': 412, 'height': 915}, has_touch=True, is_mobile=True)
def vis(pg, sel): return bool(pg.query_selector(sel)) and pg.is_visible(sel)
for tag, pg in pages(['phone', 'pt', 'desk']):
    touch = tag != 'desk'
    pg.evaluate("(()=>{window.stay=1; const {me,w}=game; me.safe=1e9; w.rocks=[]; w.refill=1e9})()"); drawn(pg)
    if touch: ok(not vis(pg, '#fsBack'), f'{tag}: no BACK button over the match')
    else: ok(vis(pg, '#fsBack'), f'{tag}: a computer keeps its BACK button')
    # names of worlds: one under the radar, one under the title, one in the open
    spots = pg.evaluate("""(()=>{ const out = {radar: null, open: [innerWidth * .5, innerHeight * .42]};
      const R = Math.min(120, innerHeight / (innerHeight / game.zoom) * 0 + 90); out.radar = [innerWidth - 55, 62];
      const t = document.getElementById('tag').getBoundingClientRect(); if (t.width) out.title = [t.left + t.width / 2, t.top + t.height / 2];
      return out })()""")
    for where, (sx, sy) in spots.items():
        got = pg.evaluate("""async ([sx, sy]) => { const {me, w, S} = game, p = w.worlds[0]; w.worlds.forEach((q) => { q.x = S.wrap(me.x + 2000, 4000); q.y = S.wrap(me.y + 2000, 4000); });
          p.owner = null; p.name = 'Zebra'; me.vx = me.vy = 0;
          const proto = CanvasRenderingContext2D.prototype, real = proto.fillText; let seen = 0;
          proto.fillText = function (t, ...a) { if (t === 'Zebra') seen++; return real.call(this, t, ...a); };
          for (let i = 0; i < 12; i++) { const z = game.zoom, line = Math.max(14, 15 / z);
            p.x = S.wrap(me.x + (sx - innerWidth / 2) / z, 4000); p.y = S.wrap(me.y + (sy - innerHeight / 2) / z - p.r - 24, 4000);
            if (i === 8) seen = 0;
            await new Promise((r) => requestAnimationFrame(r)); }
          proto.fillText = real; return seen; }""", [sx, sy])
        if where == 'open': ok(got > 0, f'{tag}: a world name in the open is written ({got})')
        else: ok(got == 0, f'{tag}: no world name is written through the {where} ({got})')
    # upgrade buttons
    if touch:
        pg.evaluate("game.me.points=3"); drawn(pg); drawn(pg)
        ok(vis(pg, '#stats button[data-k=turn]'), f'{tag}: a new point brings the upgrade buttons up')
        has = vis(pg, '#later'); ok(has, f'{tag}: there is a way to put them away')
        if has:
            pg.tap('#later'); drawn(pg); drawn(pg)
            ok(not vis(pg, '#stats button[data-k=turn]') and vis(pg, '#later'), f'{tag}: put away, they are gone and one small button stays')
            r = pg.evaluate("(()=>{const r=document.getElementById('later').getBoundingClientRect();return [r.width,r.height]})()")
            ok(r[0] <= 190 and r[1] <= 48, f'{tag}: that button is small {r}')
            pg.tap('#later'); drawn(pg); drawn(pg); ok(vis(pg, '#stats button[data-k=turn]'), f'{tag}: it brings them back')
            pg.wait_for_timeout(9000); drawn(pg)
            ok(not vis(pg, '#stats button[data-k=turn]'), f'{tag}: left alone, they put themselves away')
            pg.evaluate("game.me.points=4"); drawn(pg); drawn(pg)
            ok(vis(pg, '#stats button[data-k=turn]'), f'{tag}: the next point brings them up again')
        pg.evaluate("game.me.points=0"); drawn(pg)
    # restart
    pg.click('#pause'); drawn(pg)
    ok(vis(pg, '#fsBack'), f'{tag}: BACK is on the pause screen')
    pg.click('#restart'); pg.wait_for_timeout(900)
    kept = pg.evaluate('window.stay === 1'); ok(kept, f'{tag}: one press on Restart keeps the run, however young')
    if not kept: continue
    asked = vis(pg, '#yes') and vis(pg, '#no'); ok(asked, f'{tag}: it asks, with a way to keep playing')
    if not asked: continue
    pg.click('#no'); drawn(pg)
    ok(vis(pg, '#resume') and vis(pg, '#restart') and not vis(pg, '#yes') and pg.evaluate('window.stay === 1'), f'{tag}: Keep playing goes back to the menu')
    pg.click('#restart'); pg.wait_for_timeout(900); pg.click('#yes')
    pg.wait_for_function('window.game && !window.stay', timeout=20000); ok(True, f'{tag}: Yes deals a new match')
done()
