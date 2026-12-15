# review (screenshot, 844x390): "Sunk Cost / 20 gems to claim" was printed under the LASER button, which was added after the label rule; names and prices keep clear of it at both phone sizes
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import page
from page import pages, ok, done, drawn
page.SIZES['port'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
for tag, pg in pages(['phone', 'port']):
    b = pg.evaluate("(() => { const r = document.getElementById('laser').getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom}; })()")
    cx, cy = (b['l'] + b['r']) / 2, (b['t'] + b['b']) / 2
    worst = []
    for dx, dy in ((0, -60), (0, -30), (0, 0), (40, -45), (-40, -45), (0, 40), (70, 50)):
        pg.evaluate("""([sx, sy]) => { const {me, w, S} = game; w.rocks = []; w.refill = 1e9; w.worlds.forEach((q, i) => { if (i) { q.x = S.wrap(me.x + 1200, 2400); q.y = S.wrap(me.y + 1200, 2400); } }); const p = w.worlds[0]; Object.assign(p, {owner: null}); me.vx = me.vy = 0;
          const z = Math.max(Math.max(.6, Math.min(1.1, innerHeight / 620, innerWidth / 600)), innerWidth / 1800, innerHeight / 1140); p.x = S.wrap(me.x + (sx - innerWidth / 2) / z, 2400); p.y = S.wrap(me.y + (sy - innerHeight / 2) / z, 2400); }""", [cx + dx, cy + dy])
        pg.wait_for_timeout(250); drawn(pg)
        l = pg.evaluate("game.labels[game.w.worlds[0].id]")
        L, R, T, B = l['x'] - l['w'] / 2 + 4, l['x'] + l['w'] / 2 - 4, l['y'] - l['line'] * .8, l['y'] + l['line'] * 1.2
        if L < b['r'] and b['l'] < R and T < b['b'] and b['t'] < B: worst.append((dx, dy))
    ok(not worst, f'{tag}: no world label under LASER, 7 positions (covered at {worst})')
done()
