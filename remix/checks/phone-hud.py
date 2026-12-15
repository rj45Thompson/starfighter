# on a phone the HUD leaves room below the ship (even with the refit card up) and shows no key labels
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone']):
    pg.evaluate("(()=>{const {me,S}=game; for(const k of S.STATS) me.stat[k]=S.cap(me)})()"); pg.wait_for_function("document.querySelectorAll('#tier button').length === 2", timeout=20000)
    top = pg.evaluate("Math.min(...[...document.querySelectorAll('#tier button, #stats, #vitals, #bar')].map(e=>e.getBoundingClientRect().top).filter(t=>t>195))")
    low = pg.evaluate("[...document.querySelectorAll('#tier button')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]})")
    ok(top - 195 >= 90, f'{top - 195:.0f} px clear below the ship')
    ok(len(low) == 2 and all(b <= 105 or t >= 285 for t, b in low), f'the refit card is up and away from the ship {low}')
    ok('[' not in pg.inner_text('#tier'), 'no key labels on touch: ' + pg.inner_text('#tier').replace('\n', ' | '))
done()
