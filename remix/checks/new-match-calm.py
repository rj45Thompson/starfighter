# a new match does not start with the last match's red edge
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['desk']):
    edge = lambda: float(pg.evaluate("document.getElementById('hit').style.opacity") or 0)
    pg.evaluate("(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; w.t=300; me.safe=0})()"); drawn(pg)
    pg.evaluate("game.S.hurt(game.w, game.me, 45)"); drawn(pg); ok(edge() > 0, f'{tag}: a hit shows ({edge()})')
    pg.evaluate("(()=>{const {me,w,S}=game; w.seed++; w.t=4; S.refill(me)})()"); drawn(pg)
    ok(edge() == 0, f'{tag}: the next match starts clean ({edge()})')
done()
