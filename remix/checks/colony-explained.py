# the how-to says what labs and shipyards are for, and a card that can be tapped shows it
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn, play
import tempfile
for tag, pg in pages(['phone', 'desk'], play=False):
    how = pg.inner_text('#help').lower()
    ok('labs do research' in how and 'shipyards build guards' in how, f'{tag}: the how-to says labs research and shipyards guard')
    ok(len(how.split()) <= 120, f'{tag}: still short ({len(how.split())} words)')
    pg.screenshot(path=str(pathlib.Path(tempfile.gettempdir()) / f'ember-howto-{tag}.png'))
    play(pg)
    pg.evaluate("(()=>{const {me,w}=game; me.safe=1e9; w.rocks=[]; w.refill=1e9; Object.assign(w.worlds[0],{owner:me.id,pop:3,levels:{lab:1}})})()"); drawn(pg)
    marks = lambda: pg.evaluate("[...document.querySelectorAll('#colonies button')].map(b=>{const e=b.querySelector('.tap'); return !!e && e.getClientRects().length>0 && /tap|click/i.test(e.textContent)})")
    ok(len(marks()) == 2 and all(marks()), f'{tag}: the world and research cards show they can be tapped {marks()}')
    pg.screenshot(path=str(pathlib.Path(tempfile.gettempdir()) / f'ember-tap-{tag}.png'))
    pg.evaluate("game.w.worlds[0].levels={foundry:3,battery:3,lab:3,yard:3}"); drawn(pg)
    ok(marks().count(True) == 1, f'{tag}: a finished world no longer says tap {marks()}')
done()
