# P, Escape or the MENU button freeze a solo match and offer Resume, Restart and the how-to
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone', 'desk']):
    t = lambda: pg.evaluate("game.w.t")
    for how in ('KeyP', 'Escape', 'button'):
        if how == 'button': pg.click('#pause', timeout=3000) if pg.query_selector('#pause') else None
        else: pg.keyboard.press(how)
        pg.wait_for_timeout(150); a = t(); pg.wait_for_timeout(500); frozen = t() == a
        shown = pg.is_visible('#menu') if pg.query_selector('#menu') else False
        ok(frozen and shown, f'{tag}: {how} pauses')
        if shown:
            ok('4 of the 7 worlds' in pg.inner_text('#menu') and pg.is_visible('#resume') and pg.is_visible('#restart'), f'{tag}: the menu has Resume, Restart and the how-to')
            pg.click('#resume'); pg.wait_for_timeout(400); ok(t() > a, f'{tag}: Resume runs on')
    if pg.query_selector('#pause'):
        pg.click('#pause'); pg.click('#restart'); pg.wait_for_timeout(700); pg.click('#yes'); pg.wait_for_function("window.game && game.w.t < 3", timeout=20000); ok(True, f'{tag}: Restart deals a new match')
done()
