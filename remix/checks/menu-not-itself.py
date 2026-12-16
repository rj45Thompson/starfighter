# fresh eyes: the pause menu ended its how-to with "MENU shows this again", which is where you already are
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk']):
    s = pg.locator('#help').text_content(); m = pg.locator('#menu .how').text_content()
    ok('MENU shows this again' in s, f'{tag}: the start screen says where the how-to lives')
    ok('MENU shows this again' not in m and ('FIRE shoots' in m or 'click fires' in m), f'{tag}: the pause menu has the controls and not that line ({m[-90:]!r})')
done()
