# review (844x390, 412x800): SOUND and MENU were 40 px tall and the credits link 19 px tall; the two buttons are now 44 px tall and the link has a 31 px tap area that does not cover PLAY ONLINE
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import page
from page import pages, ok, done, play, drawn
page.SIZES['port'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
R = "(s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.width, r.height, r.top, r.bottom, r.left, r.right]; }"
for tag, pg in pages(['phone', 'port'], query='seed=5&intro=0', play=False):
    cb = pg.evaluate(R, '#credbtn'); ok(cb[1] >= 38 and cb[0] >= 100, f'{tag}: the CREDITS button is {cb[0]:.0f}x{cb[1]:.0f}')   # the credits link lives in the panel CREDITS opens
    pg.click('#credbtn'); a = pg.evaluate(R, '.credit a'); ok(a[1] >= 30 and a[0] >= 36, f'{tag}: credits link tap area {a[0]:.0f}x{a[1]:.0f}'); pg.keyboard.press('Escape')
    play(pg); pg.wait_for_timeout(400)
    for b in ('#tray', '#pause'):
        r = pg.evaluate(R, b); ok(r[1] >= 44 and r[0] >= 44, f'{tag}: {b} is {r[0]:.0f}x{r[1]:.0f}')
    m, p = pg.evaluate(R, '#tray'), pg.evaluate(R, '#pause'); ok(p[2] >= m[3] - .5 or p[5] <= m[4] + .5 or p[4] >= m[5] - .5, f'{tag}: MORE and MENU do not overlap')
done()
