# every world and research card shows its whole text: nothing cut off with an ellipsis, and a tap still says what it chose
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
SETUP = "(()=>{const {me,w}=game; me.safe=1e9; for(const p of w.worlds){p.owner=me.id;p.pop=3;p.levels={foundry:2,battery:1}} me.tech=['lodestone']; me.studying='lattice'; w.drones.push({id:'d1',by:me.id,home:'w0',x:0,y:0,vx:0,vy:0,a:0,hp:22,cool:1})})()"
# a card is cut when its words are wider or taller than its box, or leave the screen
CUT = """()=>[...document.querySelectorAll('#colonies button')].filter(e=>{const r=document.createRange(); r.selectNodeContents(e); const t=r.getBoundingClientRect(), b=e.getBoundingClientRect();
 return e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1||t.right>b.right+1||b.right>innerWidth/2}).map(e=>e.innerText.replace(/\\n/g,' '))"""
for tag, pg in pages(['phone', 'desk']):
    pg.evaluate(SETUP); pg.wait_for_function("document.querySelectorAll('#colonies button').length >= 9", timeout=20000)
    cut = pg.evaluate(CUT); ok(not cut, f'{tag}: no card is cut {cut[:3]}')
    lab = pg.inner_text('#colonies button:first-child'); ok('Duct-tape shields' in lab and 'a third more shield' in lab, f'{tag}: the research card says what it studies and why: {lab!r}')
    card = pg.inner_text('#colonies button:nth-child(2)'); ok('Overdraft' in card and 'Sweatshop' in card and '%' in card, f'{tag}: a world card names world, project and progress: {card!r}')
    pg.click('#colonies button:nth-child(2)'); pg.wait_for_timeout(200)
    news = pg.inner_text('#alert'); ok('now builds Cranky gun' in news and 'fires on strangers' in news and 'industry' in news, f'{tag}: a tap says what was chosen: {news!r}')
done()
