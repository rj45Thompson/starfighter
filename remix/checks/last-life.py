# with no world left after holding one, a standing warning says the next wreck puts you out
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk']):
    said = lambda: 'you are out' in pg.inner_text('#alert').lower()
    pg.evaluate("(()=>{const {me,w}=game; me.safe=1e9; w.rocks=[]; w.refill=1e9})()"); drawn(pg)
    ok(not said(), f'{tag}: no warning before you ever had a world')
    pg.evaluate("(()=>{const {me,w}=game; me.founded=true; Object.assign(w.worlds[0],{owner:me.id,pop:1})})()"); drawn(pg)
    ok(not said(), f'{tag}: no warning while you hold one')
    pg.evaluate("game.w.worlds[0].owner=null"); drawn(pg)
    ok(said(), f'{tag}: warned once it is gone: {pg.inner_text("#alert")!r}')
    pg.wait_for_timeout(6000); drawn(pg); ok(said(), f'{tag}: and the warning stays')
    pg.screenshot(path=str(pathlib.Path(__import__("tempfile").gettempdir()) / f'ember-lastlife-{tag}.png'))
    pg.evaluate("game.w.worlds[1].owner=game.me.id"); drawn(pg); ok(not said(), f'{tag}: a new world ends it')
done()
