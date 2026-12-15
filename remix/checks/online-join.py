# a newcomer in the shared arena is told while it connects, gets the controls once in, and can leave a dead connection with one tap
import sys, pathlib, subprocess; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
here = pathlib.Path(__file__).parent
srv = subprocess.Popen(['node', str(here / 'online-srv.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
port = srv.stdout.readline().strip()
FAKE = "window.WebSocket = class { constructor(){ this.readyState = 0; setTimeout(() => this.onclose && this.onclose(), LOSE) } send(){} close(){} }"
for tag, pg in pages(['phone'], play=False):
    pg.add_init_script(FAKE.replace('LOSE', '1500'))
    pg.goto(f'http://127.0.0.1:{port}/?online=1'); pg.wait_for_timeout(500)
    ok('Joining' in pg.inner_text('#note'), f'{tag}: while connecting it says so: {pg.inner_text("#note")!r}')
    ok(not pg.is_visible('#hud'), f'{tag}: no empty gauges while it connects')
    pg.wait_for_timeout(1500)
    ok(pg.is_visible('#note button'), f'{tag}: a dead connection offers a button: {pg.inner_text("#note")!r}')
    pg.click('#note button'); pg.wait_for_timeout(800)
    ok('online' not in pg.url and pg.query_selector('#play') is not None, f'{tag}: it leads to the solo start screen: {pg.url}')
for tag, pg in pages(['phone'], play=False):
    pg.goto(f'http://127.0.0.1:{port}/?online=1'); pg.wait_for_function("window.game && game.me && game.me.id==='p1'", timeout=20000); pg.wait_for_timeout(500)
    ok('flies' in pg.inner_text('#note'), f'{tag}: once in, the gauges show: {pg.is_visible('#hud')}; the controls are said: {pg.inner_text("#note")!r}')
    pg.wait_for_timeout(8000)
    ok('flies' not in pg.inner_text('#note'), f'{tag}: and it goes away again')
srv.stdin.close(); srv.wait(timeout=10)
done()
