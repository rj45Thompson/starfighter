# upright phone with a few worlds: the arrow for a ship off the left of the screen is on the left (the wide card grid used to throw it to the other side)
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, SIZES, drawn
SIZES['pt'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
for tag, pg in pages(['pt'], 'seed=11&bots=1&home=0&intro=0'):
    pg.evaluate("""() => { const w = game.w, me = game.me; game.inputs = {}; w.rocks = []; w.refill = 1e9; window.__dx = -700;
      w.worlds.slice(0, 5).forEach((p) => { p.owner = me.id; p.pop = 4; p.levels = {battery: 1, lab: 1}; p.build = 'yard'; });
      const f = () => { me.vx = me.vy = 0; for (const s of w.ships) { s.safe = 1e9; if (s.bot) { s.cool = 9; s.x = (me.x + __dx + 2400) % 2400; s.y = me.y; s.vx = s.vy = 0 } } requestAnimationFrame(f) }; f() }""")
    for dx, side in [(-700, 'left'), (700, 'right')]:
        pg.evaluate(f'__dx = {dx}'); pg.wait_for_timeout(2500); drawn(pg)
        e = pg.evaluate('(game.edges || []).filter(e => e.kind == "ship")')
        ok(pg.evaluate("document.querySelectorAll('#colonies button').length") >= 4, 'four or more cards up')
        ok(len(e) == 1 and (e[0]['x'] < 206) == (side == 'left') and 0 < e[0]['x'] < 412, f'a ship off the {side}: its arrow is on the {side} {e}')
done()
