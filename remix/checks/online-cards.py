# in the shared arena a world card acts on the world as it is now, and a new match starts with no old message
import sys, pathlib, subprocess; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
here = pathlib.Path(__file__).parent
srv = subprocess.Popen(['node', str(here / 'online-srv.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
port = srv.stdout.readline().strip()
def order(o): srv.stdin.write(o + '\n'); srv.stdin.flush(); srv.stdout.readline()
for tag, pg in pages(['desk']):
    pg.goto(f'http://127.0.0.1:{port}/?online=1'); pg.wait_for_function("window.game && game.me.id==='p1'", timeout=20000)
    order('world'); pg.wait_for_selector('#colonies button', timeout=20000)
    built = []
    for _ in range(3):
        pg.wait_for_timeout(400); pg.click('#colonies button:has-text("Overdraft")'); pg.wait_for_timeout(400); built.append(pg.evaluate("game.w.worlds[0].build"))
    ok(len(set(built)) == 3, f'three taps choose three projects: {built}')
    ok('now builds' in pg.inner_text('#alert'), 'the tap is answered')
    order('end'); pg.wait_for_function("game.w.t < 2", timeout=40000); pg.wait_for_timeout(300)
    ok('now builds' not in pg.inner_text('#alert'), f'a new match starts without the old line: {pg.inner_text("#alert")!r}')
srv.stdin.close(); srv.wait(timeout=10)
done()
