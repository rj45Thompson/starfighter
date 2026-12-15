# a destroyed ship or guard ship bursts where it was, and the burst is over within a second
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
# every circle drawn on the game canvas, in view units, with when (arc's own numbers, so no transform to undo)
SPY = """(()=>{window.arcs=[]; const P=CanvasRenderingContext2D.prototype, f=P.arc; P.arc=function(x,y,r,...a){ arcs.push({x,y,r,t:game.w.t}); return f.call(this,x,y,r,...a)}})()"""
# a bot just right of you and a guard ship just left, nothing else around
SCENE = """(()=>{const {me,w,S}=game; w.rocks.length=0; w.refill=1e9; w.worlds.forEach((p,i)=>{p.x=S.wrap(me.x+1100,S.W); p.y=S.wrap(me.y+1100,S.H)}); me.safe=60;
 const b=w.ships.find(s=>s.bot); Object.assign(b,{x:S.wrap(me.x+150,S.W),y:me.y,vx:0,vy:0,safe:60}); const p=w.worlds[0]; p.owner=me.id; p.levels={yard:1};
 w.drones=[{id:'d1',by:me.id,home:p.id,x:S.wrap(me.x-150,S.W),y:me.y,vx:0,vy:0,a:0,hp:22,cool:9}];})()"""
# both are put back on their spots in the same call that destroys them: they fly, and on a slow machine they had left
KILL = """(()=>{const {me,w,S}=game; me.vx=me.vy=0; const b=w.ships.find(s=>s.bot), d=w.drones[0];
 Object.assign(b,{x:S.wrap(me.x+150,S.W),y:me.y,vx:0,vy:0,hp:0}); Object.assign(d,{x:S.wrap(me.x-150,S.W),y:me.y,vx:0,vy:0,hp:0}); arcs.length=0; return w.t})()"""
for tag, pg in pages(['phone', 'desk'], 'seed=11&bots=1'):
    pg.evaluate('game.fx.closer = () => 1')  # measured at the plain zoom
    pg.evaluate(SPY); pg.evaluate(SCENE); pg.wait_for_timeout(300)
    start = pg.evaluate(KILL); pg.wait_for_function(f'game.w.t > {start + 1.5}', timeout=120000)  # game time: a slow machine takes longer
    calls = pg.evaluate('arcs')
    ok(any(c['t'] > start + 1 for c in calls), f'{tag}: the game was still drawing a second later')
    z = max(.6, min(1.1, pg.viewport_size['height'] / 620)); cx, cy = pg.viewport_size['width'] / z / 2, pg.viewport_size['height'] / z / 2
    for who, dx in (('ship', 150), ('guard ship', -150)):
        here = [c for c in calls if abs(c['x'] - cx - dx) < 40 and abs(c['y'] - cy) < 40]
        rs = [c['r'] for c in here]
        ok(len(here) > 8 and max(rs) > 2 * min(rs), f'{tag}: the {who} bursts, growing ({len(here)} circles)')
        late = [c for c in here if c['t'] > start + 1]
        ok(here != [] and not late, f'{tag}: and the {who} burst is over within a second ({len(late)} after)')
done()
