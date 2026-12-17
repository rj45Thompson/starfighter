# in the real page: tapping a world card changes what it builds, tapping the research card (or T, B) changes it too
import sys, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
bad = 0
def ok(c, m):
    global bad; bad += not c; print(('ok   ' if c else 'FAIL ') + m)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for tag, kw in (('phone', dict(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)), ('desk', dict(viewport={'width': 1280, 'height': 640}))):
        pg = b.new_page(**kw); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?seed=11&bots=0&rts=0'); pg.wait_for_timeout(500); pg.click('#play')
        pg.evaluate("(()=>{const {me,w}=game; w.rocks.length=0; const q=w.worlds[0]; q.owner=me.id; q.pop=2})()"); pg.wait_for_timeout(300)
        state = "[game.w.worlds[0].build, game.me.studying]"
        was = pg.evaluate(state)
        press = (lambda s: pg.tap(s)) if tag == 'phone' else (lambda s: pg.click(s))
        press('#colonies button:nth-child(2)'); pg.wait_for_timeout(250); a = pg.evaluate(state)
        ok(a[0] != was[0], f'{tag}: tapping the world card changes the project ({was[0]} -> {a[0]})')
        press('#colonies button:nth-child(1)'); pg.wait_for_timeout(250); c = pg.evaluate(state)
        ok(c[1] != a[1], f'{tag}: tapping the research card changes the study ({a[1]} -> {c[1]})')
        pg.keyboard.press('b', delay=60); pg.wait_for_timeout(250); d = pg.evaluate(state)
        ok(d[0] != c[0], f'{tag}: B changes the project ({c[0]} -> {d[0]})')
        pg.keyboard.press('t', delay=60); pg.wait_for_timeout(250); e = pg.evaluate(state)
        ok(e[1] != d[1], f'{tag}: T changes the study ({d[1]} -> {e[1]})')
        pg.close()
    b.close()
srv.shutdown(); sys.exit(1 if bad else 0)
