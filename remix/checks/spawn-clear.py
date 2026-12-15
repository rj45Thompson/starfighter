# the first 1.5 s on a phone (seed 4): the ship does not touch a rock, no world label sits under the left thumb or FIRE, and a line says what to do
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone', 'desk'], query='seed=4&bots=0'):
    r = pg.evaluate("(()=>{const {me,w,S}=game; return Math.min(...w.rocks.map(o=>S.dist(me,o)-o.r-S.CLASSES[me.cls].r))})()")
    ok(r > 8, f'{tag}: the ship starts {r:.0f} px clear of every rock')
    pg.wait_for_timeout(1500)
    n = pg.inner_text('#note').lower()
    ok('shoot' in n and ('thumb' in n or 'click' in n or 'mouse' in n) and 'gem' in n, f'{tag}: the first 1.5 s say what to do: {n!r}')
    if tag == 'phone':
        L = pg.evaluate("""(()=>{const r=e=>{const b=document.getElementById(e).getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]};
          const hit=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]; const out=[];
          for(const [id,l] of Object.entries(game.labels||{})){ if(l.x<=0||l.x>=innerWidth) continue;const hw=(l.w||0)/2, lab=[l.x-hw,l.y-l.line,l.x+hw,l.y+l.line*2]; if(!l.w||lab[0]<0||lab[2]>innerWidth) out.push(id+' cut by the screen edge'); for(const c of ['stick','fire']) if(hit(lab,r(c))) out.push(id+' under '+c)} return out})()""")
        ok(not L, f'{tag}: no label under a thumb control {L}')
    gaps = pg.evaluate("(()=>{const {S}=game; return Array.from({length:40},(_,i)=>{const w=S.newWorld(i+1), s=S.addShip(w,'a'); return Math.min(...w.rocks.map(o=>S.dist(s,o)-o.r))}).filter(g=>g<30).length})()")
    ok(gaps == 0, f'{tag}: {gaps} of 40 seeds start the ship within 30 px of a rock')
done()
