# the how-to stays as long as it takes to read it: HOW TO PLAY on the start screen opens it and nothing closes it but you, and MENU shows it again
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, play
for tag, pg in pages(['phone', 'desk'], play=False):
    pg.click('#howbtn'); text = pg.inner_text('#help'); ok(pg.is_visible('#help') and 'MENU shows this again' in text, f'{tag}: it is there and says where to find it again')
    pg.wait_for_timeout(3000); ok(pg.is_visible('#help') and pg.evaluate('game.w.t') == 0, f'{tag}: {len(text.split())} words, and nothing takes them away or starts the match')
    pg.keyboard.press('Escape'); play(pg); ok(not pg.is_visible('#help'), f'{tag}: PLAY puts it away')
    pg.click('#pause'); ok(pg.is_visible('#menu .how') and '4 of the 7 worlds' in pg.inner_text('#menu .how'), f'{tag}: the menu has it')
done()
