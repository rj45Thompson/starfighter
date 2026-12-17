# a guard ship is the Tripo guard drone (12-16): camera B fetches guard.glb for it, and the gunner's cannon (drone.glb) is not fetched for it
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk'], query='seed=11&bots=0&intro=0&cam=b'):
    pg.wait_for_function('game.cams.on()', timeout=90000); drawn(pg)
    ok(pg.evaluate("!game.v3.loaded('guard')"), f'{tag}: with no guard ships the guard drone is not fetched')
    pg.evaluate("game.w.drones.push({id:'dt',by:game.me.id,home:game.w.worlds.find(q=>q.owner===game.me.id).id,x:game.me.x+90,y:game.me.y,vx:0,vy:0,a:0,hp:99,cool:99})")
    try: pg.wait_for_function("game.v3.loaded('guard')", timeout=30000); got = True
    except Exception: got = False
    ok(got, f'{tag}: a guard ship brings the guard drone in')
    ok(pg.evaluate("!game.v3.loaded('drone')"), f"{tag}: and not the gunner's cannon")
    pg.evaluate("localStorage.removeItem('emberCam')")
done()
