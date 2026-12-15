# the how-to stays long enough to be read (four words a second), then gets out of the way, and says where to find it again
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
H = "document.getElementById('help')"
def later(pg, secs):  # the game's clock is moved on, not waited out
    pg.evaluate(f'game.w.t += {secs}'); t = pg.evaluate('game.w.t'); pg.wait_for_function(f'game.w.t > {t + .1}', timeout=60000)
    return pg.evaluate(H + '.style.opacity')
for tag, pg in pages(['phone', 'desk']):
    pg.evaluate("(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; me.safe=1e9})()")
    text = pg.evaluate(H + '.textContent'); need = len(text.split()) / 4
    ok('MENU shows this again' in text, f'{tag}: it says where to find it again')
    pg.keyboard.press('KeyW')
    ok(later(pg, need) == '1', f'{tag}: {len(text.split())} words, still there after {need:.0f} s')
    ok(later(pg, 20) == '0', f'{tag}: gone well after that')
    pg.click('#pause'); ok('MENU shows this again' in pg.inner_text('#menu p') and pg.is_visible('#menu p'), f'{tag}: the menu has it')
done()
