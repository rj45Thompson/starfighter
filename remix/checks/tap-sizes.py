# review (844x390, 412x800): SOUND and MENU were 40 px tall and the credits link 19 px tall; the two buttons are now 44 px tall and the link has a 31 px tap area that does not cover PLAY ONLINE
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import page
from page import pages, ok, done, play, drawn
page.SIZES['port'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
R = "(s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.width, r.height, r.top, r.bottom]; }"
for tag, pg in pages(['phone', 'port'], query='seed=5&intro=0', play=False):
    a = pg.evaluate(R, '.credit a'); o = pg.evaluate(R, '#online')
    ok(a[1] >= 30 and a[0] >= 36, f'{tag}: credits link tap area {a[0]:.0f}x{a[1]:.0f}')
    ok(a[2] >= o[3] - .5, f'{tag}: the link area does not cover PLAY ONLINE')
    play(pg); pg.wait_for_timeout(400)
    for b in ('#mute', '#pause'):
        r = pg.evaluate(R, b); ok(r[1] >= 44 and r[0] >= 44, f'{tag}: {b} is {r[0]:.0f}x{r[1]:.0f}')
    m, p = pg.evaluate(R, '#mute'), pg.evaluate(R, '#pause'); ok(p[2] >= m[3] - .5, f'{tag}: SOUND and MENU do not overlap')
done()
