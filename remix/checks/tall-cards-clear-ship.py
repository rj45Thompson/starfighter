# upright phone, late game: four or more worlds, research and guards, and the cards must not cover your own ship
import sys, page
from page import pages, ok, done, drawn
page.SIZES['tall'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
for tag, pg in pages(['tall']):
    pg.evaluate("""() => { const w = game.w, me = game.me; w.rocks = []; w.refill = 1e9;
      w.worlds.slice(0, 5).forEach((p) => { p.owner = me.id; p.pop = 4; p.levels = {battery: 1, lab: 1}; p.build = 'yard'; });
      me.tech = ['lodestone', 'lattice']; me.safe = 999;
      w.drones.push({id: 'd1', by: me.id, home: w.worlds[0].id, x: w.worlds[0].x, y: w.worlds[0].y, vx: 0, vy: 0, a: 0, hp: 22, cool: 99}); }""")
    for _ in range(4): drawn(pg)
    r = pg.evaluate("[...document.querySelectorAll('#colonies button')].map(b => { const q = b.getBoundingClientRect(), c = document.getElementById('colonies').getBoundingClientRect(); return [q.left, Math.max(q.top, c.top), q.right, Math.min(q.bottom, c.bottom), q.height, b.innerText.replace(/\\n/g, ' | ')]; })")
    ok(len(r) == 7, f'seven cards: research, five worlds, guards ({len(r)})')
    cx, cy, R = 206, 400, 42
    over = [c[5] for c in r if c[3] > c[1] and c[0] < cx + R and c[2] > cx - R and c[1] < cy + R and c[3] > cy - R]
    ok(not over, f'no card over the ship in the middle of the screen: {over}')
    ok(all(c[4] >= 40 for c in r), 'every card is still 40 px tall to tap')
    ok(all(c[2] <= 412 for c in r), 'every card is on the screen')
    pg.screenshot(path='C:/Users/r_jay/AppData/Local/Temp/claude/s/294370288184/scratchpad/tall-cards.png')
done()
