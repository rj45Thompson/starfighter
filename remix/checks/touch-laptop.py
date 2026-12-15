# a computer that also has a touch screen starts with mouse controls; the screen controls come when a finger is used
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn, play
FINGER = "(kind => document.getElementById('c').dispatchEvent(new PointerEvent(kind, {pointerType: 'touch', pointerId: 7, clientX: 200, clientY: 420, bubbles: true})))"
for tag, pg in pages(['desk']):
    # what such a laptop reports: a fine pointer, and touch events on the window
    pg.add_init_script('window.ontouchstart = null'); pg.reload(); pg.wait_for_function('window.game', timeout=60000); drawn(pg); play(pg)
    ok(pg.evaluate("'ontouchstart' in window && !matchMedia('(pointer: coarse)').matches"), 'a touch screen and a mouse')
    pg.evaluate("(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; me.safe=1e9})()")
    screen = lambda: pg.is_visible('#fire') or pg.is_visible('#stick')
    ok(not screen() and 'Mouse aims' in pg.text_content('#help'), 'it starts with mouse controls and says so')
    pg.mouse.move(640, 470); t = pg.evaluate('game.w.t'); pg.wait_for_function(f'game.w.t > {t + 1}', timeout=60000)
    a = pg.evaluate('game.me.a % (2 * Math.PI)'); ok(abs(a - 1.5708) < .1, f'the ship turns to the mouse (heading {a:.2f})')
    pg.mouse.down(); pg.wait_for_function('game.w.shots.length > 0', timeout=60000); pg.mouse.up(); ok(True, 'and a click fires')
    pg.evaluate(FINGER + "('pointerdown')"); drawn(pg)
    ok(screen() and 'Left thumb' in pg.text_content('#help'), 'a finger brings up the stick and FIRE, and the how-to follows')
    pg.evaluate(FINGER + "('pointerup')")
    pg.mouse.move(640, 80); drawn(pg)
    ok(not screen() and 'Mouse aims' in pg.text_content('#help'), 'the mouse takes them away again')
    t = pg.evaluate('game.w.t'); pg.wait_for_function(f'game.w.t > {t + 1.5}', timeout=60000)
    a = pg.evaluate('(game.me.a % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)'); ok(abs(a - 4.7124) < .1, f'and aims again (heading {a:.2f})')
for tag, pg in pages(['phone']):
    ok(pg.is_visible('#fire') and 'Left thumb' in pg.text_content('#help'), 'a phone starts with the screen controls')
    pg.click('#pause'); pg.click('#resume'); ok(pg.is_visible('#fire'), 'and keeps them')
done()
