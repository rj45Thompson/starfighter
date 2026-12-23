# fresh eyes on a phone: after spending an upgrade point the buttons vanished and nothing said what the ship got; it says what changed, in numbers
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone'], tray=False):
    pg.evaluate("(()=>{const {me,w}=game; me.safe=1e9; w.rocks=[]; w.refill=1e9})()"); drawn(pg)
    for k, want in (('damage', 'hits 15% harder'), ('shield', 'shield holds 25% more'), ('fire', 'shoots 12% faster')):
        pg.evaluate("game.me.points=1"); drawn(pg)
        pg.tap(f'#stats button[data-k={k}]')
        try: pg.wait_for_function("t => document.querySelector('#alert').innerText.includes(t)", arg=want, timeout=4000)
        except Exception: pass
        t = pg.inner_text('#alert'); ok(want in t, f'{tag}: {k} says "{want}" ({t!r})')
done()
