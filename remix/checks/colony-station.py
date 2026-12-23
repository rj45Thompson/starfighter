# the shipyard is the Tripo model (colony-station-v2): it stands on its planet in camera B, and nothing is fetched or drawn where there is no shipyard
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk'], query='seed=11&bots=0&intro=0&cam=b'):
    pg.wait_for_function('game.cams.on()', timeout=90000); drawn(pg)
    ok(pg.evaluate("!game.v3.loaded('yard')"), f'{tag}: with no shipyard the shipyard model is not even fetched')
    pg.evaluate("(()=>{const p=game.w.worlds.find(q=>q.owner===game.me.id); p.levels.yard=1; p.x=(game.me.x+200)%4000; p.y=game.me.y})()")
    try: pg.wait_for_function("game.v3.loaded('yard')", timeout=30000); got = True
    except Exception: got = False
    ok(got, f'{tag}: a shipyard brings its model in (standing on the planet)')
    pg.evaluate("localStorage.removeItem('emberCam')")
done()
