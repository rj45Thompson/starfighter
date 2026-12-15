# RJ: "on phone it's maybe too far zoomed out when there are no players in the area": alone the camera comes in close, it eases out for ships and speed, and a ship off the screen has an edge arrow
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, SIZES, drawn
SIZES['pt'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
BASE = {'phone': 390 / 620, 'pt': 412 / 600, 'desk': 1.0323}
SET = """(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; game.inputs={}; window.__at={dx:1200,dy:1200}; window.__v=0; window.__z=[];
  const f=()=>{ for (const s of w.ships) { s.safe=1e9; if(s.bot){s.cool=9;s.x=(me.x+__at.dx+2400)%2400;s.y=(me.y+__at.dy+2400)%2400;s.vx=me.vx;s.vy=me.vy} } me.vx=__v; me.vy=0; __z.push(game.zoom||0); requestAnimationFrame(f)}; f()})()"""
def settle(pg, js, ms=4500):
    pg.evaluate(js); pg.wait_for_timeout(ms); drawn(pg); return pg.evaluate('game.zoom || 0')
for tag, pg in pages(['phone', 'pt', 'desk'], 'seed=11&bots=1&home=0&intro=0'):
    pg.evaluate(SET); b = BASE[tag]
    z = settle(pg, '0', 5000)
    if tag == 'desk':
        ok(.93 < z / b < 1.03, f'desk: the computer view is as it was ({z / b:.2f}x)'); continue
    ok(1.5 <= z / b <= 2, f'{tag}: nobody near, the camera is in close ({z / b:.2f}x)')
    pg.evaluate('__z = []'); z = settle(pg, '__at = {dx: 300, dy: 60}', 3500)
    ok(.9 < z / b < 1.12, f'{tag}: a ship comes into range, it eases out ({z / b:.2f}x)')
    zs = pg.evaluate('__z'); jump = max([abs(q / p - 1) for p, q in zip(zs, zs[1:]) if p] or [1])
    ok(jump < .09, f'{tag}: smoothly, no jump between frames (largest {jump:.3f})')
    z = settle(pg, '__at = {dx: 1200, dy: 1200}', 5500)
    ok(z / b >= 1.5, f'{tag}: the ship leaves, it comes back in ({z / b:.2f}x)')
    z = settle(pg, '__v = 460', 3500)
    ok(z / b < 1.15, f'{tag}: at high speed it pulls out ({z / b:.2f}x)')
    settle(pg, '__v = 0; __at = {dx: 20, dy: -700}', 2500)
    e = pg.evaluate('(game.edges || []).filter(e => e.kind == "ship")')
    ok(len(e) == 1 and 0 < e[0]['x'] < SIZES[tag]['viewport']['width'] and 0 < e[0]['y'] < SIZES[tag]['viewport']['height'] / 2, f'{tag}: a ship above the screen has an arrow at the edge {e}')
    pg.evaluate("game.w.drones.push({x:(game.me.x+620)%2400,y:game.me.y,vx:0,vy:0,a:0,hp:99,by:'bot1',home:'none',cool:99})"); drawn(pg)
    ok(pg.evaluate('(game.edges || []).some(e => e.kind == "drone") || !game.w.drones.length'), f'{tag}: and so has an enemy guard ship')
    pg.evaluate('__at = {dx: 60, dy: 60}'); drawn(pg); drawn(pg)
    ok(not pg.evaluate('(game.edges || []).some(e => e.kind == "ship")'), f'{tag}: a ship on the screen has none')
done()
