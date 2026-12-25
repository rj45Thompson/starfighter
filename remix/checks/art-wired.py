# the real page draws the 3D scene with the block models: your hull, the rocks and the guard drones are the cube-built ones, the painted sprites still load for the map pictures
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, play
for tag, pg in pages(['phone', 'desk'], query='seed=11&bots=0&home=0&intro=0&cam=b'):
    ready = pg.evaluate('(async()=>{if(!game.art) return null; await game.art.load(); return game.art.detail})()')
    ok(ready == ('phone' if tag == 'phone' else 'pc'), f'{tag}: the pictures load, {ready} set')
    got = pg.evaluate('(async()=>{const v=game.v3; if(!v) return null; await Promise.all([v.want(game.me.cls), v.want("rock0"), v.want("rock1"), v.want("rock2"), v.want("guard")]); return {ship:v.loaded(game.me.cls), r0:v.loaded("rock0"), r1:v.loaded("rock1"), r2:v.loaded("rock2"), guard:v.loaded("guard")}})()')
    ok(got and all(got.values()), f'{tag}: your hull, the three rocks and the guard drone are built from cubes {got}')
    ok(pg.evaluate('!!(game.v3 && game.v3.canvas)'), f'{tag}: the 3D picture has its canvas')
    for cls in ['cinder', 'kite', 'maul', 'heron', 'bastion']:
        ok(pg.evaluate(f'(async()=>{{await game.v3.want("{cls}"); return game.v3.loaded("{cls}")}})()'), f'{tag}: the {cls} hull builds')
    pg.evaluate('game.me.cls = "kite"; game.me.vx = game.me.vy = 0'); pg.wait_for_timeout(600)
    ok(pg.evaluate('game.v3.loaded(game.me.cls)'), f'{tag}: a bought hull is drawn at once')
done()
