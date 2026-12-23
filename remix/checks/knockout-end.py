# knocked out: an end card with a working Play again button, and no leftover refit buttons
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone', 'desk']):
    pg.evaluate("(()=>{const {me,S,w}=game; for(const k of S.STATS) me.stat[k]=S.cap(me)})()"); pg.wait_for_function("document.querySelectorAll('#tier button').length === 2", timeout=20000)
    pg.evaluate("(()=>{const {me,S,w}=game; me.founded=true; me.safe=0; S.hurt(w,me,9999)})()"); pg.wait_for_timeout(1200)
    ok(pg.is_visible('#end') and pg.is_visible('#end button:not(#keep)'), f'{tag}: an end card comes up')
    ok(pg.evaluate("document.querySelectorAll('#tier button').length") == 0, f'{tag}: the refit buttons are gone')
    if pg.is_visible('#end button:not(#keep)'):
        pg.click('#end button:not(#keep)'); pg.wait_for_function("window.game && !game.me.out && game.me.hp > 0", timeout=20000); ok(True, f'{tag}: Play again starts a new match')
done()
