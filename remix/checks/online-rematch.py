# the shared arena end screen counts down to the next match
import sys, pathlib, subprocess, re, tempfile; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
here = pathlib.Path(__file__).parent
srv = subprocess.Popen(['node', str(here / 'online-srv.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
port = srv.stdout.readline().strip()
def order(o): srv.stdin.write(o + '\n'); srv.stdin.flush(); srv.stdout.readline()
def left(pg):
    m = re.search(r'Next match in (\d+) s', pg.inner_text('#end'))
    return int(m[1]) if m else None
for tag, pg in pages(['phone', 'desk']):
    pg.goto(f'http://127.0.0.1:{port}/?online=1'); pg.wait_for_function("window.game && game.me.id.startsWith('p')", timeout=20000)
    order('end'); pg.wait_for_selector('#end', state='visible', timeout=20000); pg.wait_for_timeout(500); a = left(pg)
    pg.wait_for_timeout(3000); b = left(pg)
    ok(a is not None and b is not None and 0 < b < a <= 15, f'{tag}: the end screen counts down ({a} then {b})')
    pg.screenshot(path=str(pathlib.Path(tempfile.gettempdir()) / f'ember-rematch-{tag}.png'))
    pg.wait_for_selector('#end', state='hidden', timeout=30000); ok(True, f'{tag}: and the next match begins')
done()
