# shared by the page checks: serve remix/ on a free local port and open the game at the two play sizes
import os, sys, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')  # card text carries symbols
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    def log_message(self, *a): pass
SIZES = {'phone': dict(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True), 's740': dict(viewport={'width': 740, 'height': 360}, has_touch=True, is_mobile=True), 's667': dict(viewport={'width': 667, 'height': 375}, has_touch=True, is_mobile=True), 's568': dict(viewport={'width': 568, 'height': 320}, has_touch=True, is_mobile=True), 'desk': dict(viewport={'width': 1280, 'height': 640})}
bad = 0
def ok(c, m):
    global bad; bad += not c; print(('ok   ' if c else 'FAIL ') + m)
def done(): sys.exit(1 if bad else 0)
# two frames: what was just changed has been stepped and drawn, however slow the machine (a fixed wait is a guess)
def drawn(pg): pg.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
# press PLAY on the start screen, where there is one
def play(pg):
    if pg.query_selector('#play') and pg.is_visible('#play'): pg.click('#play'); drawn(pg)
_play = play
def pages(tags, query='seed=11&bots=0&home=0&intro=0', play=True, tray=True, seen=True):   # seen: somebody who has brought a load home before (a first match starts with fewer things on the screen; the checks of the lesson and of the first minute say seen=False)
    if 'cam=' not in query and os.environ.get('CAM') == 'b': query += '&cam=b'   # CAM=b runs the check against the 3D picture
    if 'rts=' not in query: query += '&rts=0'  # the older checks measure the game under its auto-building rules; the base has its own checks (rts=1)
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome')
        for tag in tags:
            pg = b.new_page(**SIZES[tag]); errs = []; seen and pg.add_init_script('try { localStorage.emberLoad = 1 } catch {}'); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?{query}'); pg.wait_for_function('window.game', timeout=60000); pg.wait_for_timeout(500); drawn(pg)
            if play: _play(pg)
            if tray: pg.evaluate("window.__trayHold = 1; if (document.body.classList.contains('touch')) document.body.classList.add('tray');")   # on a phone the checks see sound, camera, gunner and retreat in the open MORE tray
            yield tag, pg
            ok(not errs, f'{tag}: no page errors {errs[:2]}'); pg.close()
        b.close()
    srv.shutdown()
