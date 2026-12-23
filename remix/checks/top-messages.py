# the clock, warnings and news never lie on the how-to, the refit buttons, the world cards or each other
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
# three worlds with a lab (a wide research card), two being claimed, and a countdown on the clock
SCENE = """(()=>{const {me,w,S}=game; w.rocks=[]; w.refill=1e9; me.safe=1e9; w.ships[1].safe=1e9;
 w.t=Math.max(w.t,601); me.done8=1; w.worlds.slice(0,4).forEach((p,i)=>Object.assign(p,{owner:me.id,pop:3,levels:{lab:1},x:S.wrap(me.x+900+i*9,S.W),y:S.wrap(me.y+900,S.H)})); me.founded=true; w.ships[1].founded=true;
 for (const p of w.worlds.slice(0,2)) { p.claim={[w.ships[1].id]:7}; p.paid={[w.ships[1].id]:w.t}; }})()"""
# the boxes of what is really on the screen: text lines for bare text, the element for framed things
BOXES = """(()=>{const out=[]; const seen=e=>{const s=getComputedStyle(e); return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05};
 const add=(kind,r)=>{if(r.width&&r.height) out.push({kind,l:r.left,t:r.top,r:r.right,b:r.bottom})};
 for (const id of ['clock','banner','alert']) { const g=document.createRange(); g.selectNodeContents(document.getElementById(id)); for (const r of g.getClientRects()) add(id==='banner'?'clock':id,r); }
 const h=document.getElementById('help'); if(seen(h)) add('help',h.getBoundingClientRect());
 for (const b of document.querySelectorAll('#tier button')) add('refit',b.getBoundingClientRect());
 for (const b of document.querySelectorAll('#colonies button')) add('card',b.getBoundingClientRect());
 return out})()"""
def overlaps(boxes):
    bad = []
    for i, a in enumerate(boxes):
        for c in boxes[i + 1:]:
            if a['kind'] == c['kind'] or {a['kind'], c['kind']} <= {'help', 'card'}: continue  # the how-to is gone before there are cards
            if min(a['r'], c['r']) - max(a['l'], c['l']) > 2 and min(a['b'], c['b']) - max(a['t'], c['t']) > 2: bad.append(a['kind'] + ' on ' + c['kind'])
    return sorted(set(bad))
for tag, pg in pages(['phone', 'desk'], 'seed=11&bots=1'):
    pg.evaluate(SCENE); drawn(pg)
    b = pg.evaluate(BOXES); kinds = {x['kind'] for x in b}
    ok({'clock', 'alert', 'card'} <= kinds and 'help' not in kinds, f'{tag}: clock, two warnings and cards are up, the how-to is away ({sorted(kinds)})')
    ok(not overlaps(b), f'{tag}: none lies on another {overlaps(b)}')
    pg.evaluate("(()=>{const {me,S}=game; for(const k of S.STATS) me.stat[k]=2})()"); drawn(pg)
    b = pg.evaluate(BOXES)
    ok(any(x['kind'] == 'refit' for x in b) and not overlaps(b), f'{tag}: nor with the refit buttons up {overlaps(b)}')
    ok(all(x['l'] >= 0 and x['r'] <= pg.viewport_size['width'] for x in b), f'{tag}: all of it is on the screen')
done()
