# after using the MENU button, Space fires and does not open the menu again
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['desk']):
    for leave in ('KeyP', 'Escape', 'resume', 'mute'):
        if leave == 'mute': pg.click('#mute')
        else:
            pg.click('#pause'); pg.click('#resume') if leave == 'resume' else pg.keyboard.press(leave)
        pg.wait_for_timeout(500); n = pg.evaluate('game.me.energy'); was = pg.inner_text('#mute')
        # Space is held until a bolt of mine appears (a slow machine may draw no frame in a fixed time); old bolts are cleared first
        pg.evaluate('game.w.shots.length=0; game.me.energy=100'); pg.keyboard.down('Space')
        try: pg.wait_for_function('game.w.shots.some(b=>b.by===game.me.id)', timeout=15000); fired = True
        except Exception: fired = False
        pg.keyboard.up('Space'); drawn(pg)
        ok(not pg.is_visible('#menu') and fired, f'after {leave}: Space fires, the menu stays shut')
        ok(pg.inner_text('#mute') == was, f'after {leave}: Space presses no button')
        if pg.is_visible('#menu'): pg.click('#resume')
done()
