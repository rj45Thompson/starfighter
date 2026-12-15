# with gems aboard and no world yet, an arrow at the screen's edge leads to the nearest free world
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
SPY = """(()=>{const P=CanvasRenderingContext2D.prototype, main=document.getElementById('c'), f=P.fillText; window.spy=[];
 P.fillText=function(...a){ if(this.canvas===main) spy.push({text:String(a[0]),x:a[1],y:a[2]}); return f.apply(this,a)}})()"""
# two free worlds out of sight, the near one to the east, the far one to the west; the rest further off
SCENE = """(()=>{const {me,w,S}=game; w.rocks=[]; w.refill=1e9; me.safe=1e9;
 w.worlds.forEach((p,i)=>{p.x=S.wrap(me.x+1100+i*5,S.W); p.y=S.wrap(me.y+1100,S.H)});
 Object.assign(w.worlds[0],{x:S.wrap(me.x+900,S.W),y:me.y}); Object.assign(w.worlds[1],{x:S.wrap(me.x-1000,S.W),y:me.y}); return [w.worlds[0].name,w.worlds[1].name]})()"""
def named(pg, name):
    pg.evaluate('spy.length=0'); t = pg.evaluate('game.w.t'); pg.wait_for_function(f'game.w.t > {t + .3}', timeout=60000)
    return [c for c in pg.evaluate('spy') if c['text'].startswith(name)]
for tag, pg in pages(['phone', 'desk']):
    pg.evaluate('game.fx.closer = () => 1')  # measured at the plain zoom
    near, far = pg.evaluate(SCENE); pg.evaluate(SPY)
    ok(not named(pg, near), f'{tag}: with nothing aboard there is no arrow')
    pg.evaluate('game.me.bar=4'); got = named(pg, near)
    ok(got and not named(pg, far), f'{tag}: with gems aboard an arrow names {near}, the nearest free world, only')
    z = max(.6, min(1.1, pg.viewport_size['height'] / 620))
    ok(got and got[-1]['x'] > pg.viewport_size['width'] / z / 2 + 100, f'{tag}: it points toward it (east: {got and got[-1]})')
    pg.evaluate("game.me.bar=0; game.me.points=1"); ok(named(pg, near), f'{tag}: an unspent point counts as gems')
    pg.evaluate("(()=>{const {me,w}=game; me.points=0; me.bar=4; me.founded=true; w.worlds[5].owner=me.id})()")
    ok(not named(pg, near), f'{tag}: once you hold a world it is gone')
done()
