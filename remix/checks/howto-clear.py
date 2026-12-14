# on a phone the how-to never sits over the refit buttons or the "Ship destroyed" line
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
# does the how-to, while it can be seen, cross the refit buttons or the words of the note?
OVER = """()=>{const h=document.getElementById('help'), s=getComputedStyle(h); if(s.visibility==='hidden'||+s.opacity<.05) return [];
 const a=h.getBoundingClientRect(), out=[]; const hit=(b,n)=>{if(b.width&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom) out.push(n)};
 for(const e of document.querySelectorAll('#tier button')) hit(e.getBoundingClientRect(),'refit');
 const r=document.createRange(); r.selectNodeContents(document.getElementById('note')); hit(r.getBoundingClientRect(),'destroyed line'); return out}"""
for tag, pg in pages(['phone', 'desk']):
    ok(pg.is_visible('#help'), f'{tag}: the how-to is there at the start')
    pg.keyboard.press('a')  # the player has started: the 12 s are running
    pg.evaluate("(()=>{const {me,S}=game; for(const k of S.STATS) me.stat[k]=S.cap(me)})()"); pg.wait_for_function("document.querySelectorAll('#tier button').length === 2", timeout=20000); pg.wait_for_timeout(1200)
    ok(not pg.evaluate(OVER), f'{tag}: with the refit card up, nothing covers it {pg.evaluate(OVER)}')
    pg.evaluate("(()=>{const {me,S}=game; for(const k of S.STATS) me.stat[k]=0; me.hp=0})()"); pg.wait_for_timeout(1200)
    ok('destroyed' in pg.inner_text('#note') and not pg.evaluate(OVER), f'{tag}: the destroyed line is readable {pg.evaluate(OVER)}')
done()
