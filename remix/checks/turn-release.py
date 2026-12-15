# after letting go of a turn key the heading stays put until the mouse moves again
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['desk']):
    pg.evaluate("game.w.rocks.length = 0; game.w.refill = 1e9")
    a = lambda: pg.evaluate("Math.atan2(Math.sin(game.me.a), Math.cos(game.me.a))")
    pg.mouse.move(1000, 320); pg.wait_for_timeout(700); ok(abs(a()) < .1, f'the mouse aims right ({a():.2f})')
    pg.keyboard.down('d'); pg.wait_for_timeout(500); pg.keyboard.up('d'); pg.wait_for_timeout(100); turned = a(); pg.wait_for_timeout(700)
    ok(abs(turned) > .8 and abs(a() - turned) < .1, f'turned to {turned:.2f}, stays at {a():.2f}')
    pg.mouse.move(640, 600); pg.wait_for_timeout(800); ok(abs(a() - 1.571) < .1, f'a mouse move takes over again ({a():.2f})')
done()
