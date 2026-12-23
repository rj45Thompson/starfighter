# review (shared arena, own server): the menu in the arena had only RESUME (no way out but closing the tab), and a dropped connection offered only PLAY SOLO (a phone that slept lost its place with no retry)
import sys, pathlib, subprocess; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
here = pathlib.Path(__file__).parent
srv = subprocess.Popen(['node', str(here / 'online-srv.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
port = srv.stdout.readline().strip()
FAKE = "window.WebSocket = class { constructor(){ this.readyState = 0; setTimeout(() => this.onclose && this.onclose(), 1200) } send(){} close(){} }"
for tag, pg in pages(['phone', 'desk'], play=False):
    pg.goto(f'http://127.0.0.1:{port}/?online=1'); pg.wait_for_function("window.game && game.me && game.me.id.startsWith('p')", timeout=20000); pg.wait_for_timeout(500)
    pg.evaluate("window.__trayHold = 1; if (document.body.classList.contains('touch')) document.body.classList.add('tray')"); pg.click('#pause'); pg.wait_for_timeout(300)
    t = pg.evaluate("[...document.querySelectorAll('#menu button')].filter(b=>b.getClientRects().length).map(b=>b.textContent.trim().toUpperCase())")
    ok('RESUME' in t and any('LEAVE' in x for x in t), f'{tag}: the arena menu can leave the arena: {t}')
    b = pg.query_selector('#leave')
    if b and b.is_visible(): b.click(); pg.wait_for_timeout(800); ok('online' not in pg.url and pg.query_selector('#play') is not None, f'{tag}: LEAVE goes to the solo start screen: {pg.url}')
    pg.add_init_script(FAKE); pg.goto(f'http://127.0.0.1:{port}/?online=1'); pg.wait_for_timeout(2500)
    t = pg.evaluate("[...document.querySelectorAll('#note button')].map(b=>b.textContent.trim().toUpperCase())")
    ok(any('RETRY' in x for x in t) and any('SOLO' in x for x in t), f'{tag}: a lost connection offers RETRY and PLAY SOLO: {t}')
    r = pg.query_selector('#retry')
    if r:
        pg.evaluate("window.__r = 1"); r.click(); pg.wait_for_timeout(900)
        ok(pg.evaluate("window.__r") is None and 'Finding' in pg.inner_text('#note'), f'{tag}: RETRY reconnects (page reloaded, joining again)')
srv.stdin.close(); srv.wait(timeout=10)
done()
