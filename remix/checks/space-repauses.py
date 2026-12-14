# after using the MENU button, Space fires and does not open the menu again
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['desk']):
    for leave in ('KeyP', 'Escape', 'resume', 'mute'):
        if leave == 'mute': pg.click('#mute')
        else:
            pg.click('#pause'); pg.click('#resume') if leave == 'resume' else pg.keyboard.press(leave)
        pg.wait_for_timeout(500); n = pg.evaluate('game.me.energy'); was = pg.inner_text('#mute')
        pg.keyboard.down('Space'); pg.wait_for_timeout(120); fired = pg.evaluate('game.w.shots.some(b=>b.by===game.me.id)'); pg.keyboard.up('Space'); pg.wait_for_timeout(150)
        ok(not pg.is_visible('#menu') and fired, f'after {leave}: Space fires, the menu stays shut')
        ok(pg.inner_text('#mute') == was, f'after {leave}: Space presses no button')
        if pg.is_visible('#menu'): pg.click('#resume')
done()
