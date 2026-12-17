# fresh eyes 2: hidden = a solo match waits in the menu; hint = the arena tells a mouse about the mouse; restart = a long match is not thrown away by one press
import sys, pathlib, subprocess; here = pathlib.Path(__file__).parent; sys.path.insert(0, str(here)); from page import pages, ok, done, drawn
case = sys.argv[1]
if case == 'hidden':
    for tag, pg in pages(['phone', 'desk']):
        pg.evaluate("Object.defineProperty(document, 'hidden', {get: () => true, configurable: true}); document.dispatchEvent(new Event('visibilitychange'))"); drawn(pg)
        a = pg.evaluate('game.w.t'); pg.wait_for_timeout(600); b = pg.evaluate('game.w.t')
        ok(pg.is_visible('#menu') and a == b, f'{tag}: after an app switch the match waits in the menu (clock {a:.2f} -> {b:.2f})')
elif case == 'hint':
    srv = subprocess.Popen(['node', str(here / 'online-srv.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    port = srv.stdout.readline().strip()
    for tag, pg in pages(['desk', 'phone']):
        pg.goto(f'http://127.0.0.1:{port}/?online=1'); pg.wait_for_function("window.game && !document.body.classList.contains('wait')", timeout=20000); pg.wait_for_timeout(500)
        t = pg.inner_text('#note'); want = 'Mouse aims' if tag == 'desk' else 'Left thumb'
        if 'nearly over' in t: ok(True, f'{tag}: fresh-match notice instead of the hint')
        else: ok(want in t, f'{tag}: the arena hint says {want!r} ({t!r})')
        pg.goto('about:blank'); pg.wait_for_timeout(300)
    srv.stdin.close(); srv.wait(timeout=10)
else:
    for tag, pg in pages(['phone', 'desk']):
        pg.evaluate('window.stay = 1; game.w.t = 400'); pg.click('#pause'); pg.click('#restart'); pg.wait_for_timeout(1500)
        kept = pg.evaluate('window.stay === 1'); ok(kept, f'{tag}: one press on Restart keeps a 6 minute match')
        if kept:
            ok(pg.is_visible('#yes') and pg.is_visible('#no'), f'{tag}: it asks, on buttons of its own')
            pg.click('#no'); pg.click('#resume'); pg.click('#pause'); ok(pg.is_visible('#restart') and not pg.is_visible('#yes'), f'{tag}: Keep playing takes the question back')
            pg.click('#restart'); pg.wait_for_timeout(700); pg.click('#yes'); pg.wait_for_function("window.game && !window.stay", timeout=20000); ok(True, f'{tag}: the second press deals a new match')
done()
