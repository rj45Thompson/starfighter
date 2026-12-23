# the how-to never sits over the refit buttons or the "Ship destroyed" line: in play it is not on the screen at all
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, play, drawn
for tag, pg in pages(['phone', 'desk'], play=False):
    pg.click('#howbtn'); ok(pg.is_visible('#help'), f'{tag}: the how-to opens from HOW TO PLAY on the start screen'); pg.keyboard.press('Escape')
    play(pg)
    pg.evaluate("(()=>{const {me,S}=game; for(const k of S.STATS) me.stat[k]=S.cap(me)})()"); pg.wait_for_function("document.querySelectorAll('#tier button').length === 2", timeout=20000)
    ok(not pg.is_visible('#help') and pg.is_visible('#tier button'), f'{tag}: with the refit card up, nothing covers it')
    pg.evaluate("(()=>{const {me,S}=game; for(const k of S.STATS) me.stat[k]=0; me.hp=0})()"); drawn(pg); drawn(pg)
    ok(('blew up' in pg.inner_text('#note') or 'flew into' in pg.inner_text('#note')) and not pg.is_visible('#help'), f'{tag}: the destroyed line is readable')
done()
