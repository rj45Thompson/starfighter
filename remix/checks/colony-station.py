# the colony station is the Tripo model (12-16): a shipyard world has it circling in camera B, and no station is drawn where there is no shipyard
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk'], query='seed=11&bots=0&intro=0&cam=b'):
    pg.wait_for_function('game.cams.on()', timeout=90000); drawn(pg)
    ok(pg.evaluate("!game.v3.loaded('station')"), f'{tag}: with no shipyard the station is not even fetched')
    pg.evaluate("(()=>{const p=game.w.worlds.find(q=>q.owner===game.me.id); p.levels.yard=1; p.x=(game.me.x+200)%4000; p.y=game.me.y})()")
    try: pg.wait_for_function("game.v3.loaded('station')", timeout=30000); got = True
    except Exception: got = False
    ok(got, f'{tag}: a shipyard brings the station model in')
    pg.evaluate("localStorage.removeItem('emberCam')")
done()
