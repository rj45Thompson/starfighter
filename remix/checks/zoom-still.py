# someone who asked for less motion does not get the camera that zooms in and out on a phone
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import page
from page import pages, ok, done, SIZES, drawn
SIZES['calm'] = dict(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True, reduced_motion='reduce')
for tag, pg in pages(['calm', 'phone']):
    pg.evaluate("""() => { const w = game.w, me = game.me; w.rocks = []; w.refill = 1e9; game.inputs = {}; const f = () => { me.vx = me.vy = 0; me.safe = 999; requestAnimationFrame(f) }; f() }""")
    pg.wait_for_timeout(5500); drawn(pg); k = pg.evaluate('game.zoom') / (390 / 620)
    if tag == 'calm': ok(.93 < k < 1.05, f'less motion: alone, the camera stays where it was ({k:.2f}x)')
    else: ok(k > 1.45, f'otherwise it still comes in close ({k:.2f}x)')
done()
