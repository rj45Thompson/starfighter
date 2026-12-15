# the name under an edge arrow is never hidden behind the bottom panel, the refit or upgrade buttons, or the cards
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn, SIZES
SIZES['small'] = dict(viewport={'width': 740, 'height': 360}, has_touch=True, is_mobile=True)
SPY = """(()=>{const P=CanvasRenderingContext2D.prototype, main=document.getElementById('c'), f=P.fillText; window.spy=[];
 P.fillText=function(...a){ if(this.canvas===main){const m=this.getTransform(), d=main.width/innerWidth, w=this.measureText(a[0]).width*m.a/d, x=(m.a*a[1]+m.e)/d, y=(m.d*a[2]+m.f)/d, h=parseFloat(this.font.match(/[\\d.]+(?=px)/)[0])*m.a/d;
   spy.push({text:String(a[0]),l:x-w/2,r:x+w/2,t:y-h*.8,b:y+h*.2})} return f.apply(this,a)}})()"""
BOXES = "[...document.querySelectorAll('#stats button, #vitals .meter, #bar, #tier button, #prompt, #colonies button, #fire')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(); return {id:e.id||e.parentElement.id,l:r.left,t:r.top,r:r.right,b:r.bottom}})"
def hit(a, b): return min(a['r'], b['r']) - max(a['l'], b['l']) > 1 and min(a['b'], b['b']) - max(a['t'], b['t']) > 1
# claimed worlds of yours far away in eight directions, one at a time
for tag, pg in pages(['small', 'phone', 'desk'], 'seed=11&bots=1'):
    pg.evaluate(SPY)
    name = pg.evaluate("(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; me.safe=1e9; w.ships[1].safe=1e9; me.founded=true; w.worlds.forEach(p=>p.owner=null); return w.worlds[0].name})()")
    for state, js in (('a point to spend', 'game.me.points=1'), ('a refit offered', "(()=>{const {me,S}=game; me.points=0; for(const k of S.STATS) me.stat[k]=2})()")):
        pg.evaluate(js); bad = []; seen = 0
        for dx, dy in ((0, 1), (.5, 1), (-.5, 1), (1, .6), (-1, .6), (1, .25), (1, 0), (-1, -.4), (.3, -1)):
            pg.evaluate(f"(()=>{{const {{me,w,S}}=game; me.x=1200; me.y=1200; me.vx=me.vy=0; Object.assign(w.worlds[0],{{owner:me.id,pop:3,x:S.wrap(me.x+{dx * 1000},S.W),y:S.wrap(me.y+{dy * 1000},S.H),claim:{{[w.ships[1].id]:7}},paid:{{[w.ships[1].id]:w.t}}}})}})()")
            drawn(pg); pg.evaluate('spy.length=0'); drawn(pg)
            got = [c for c in pg.evaluate('spy') if c['text'] == name][-1:]
            seen += len(got)
            bad += [f"({dx},{dy}) under {b['id']}" for c in got for b in pg.evaluate(BOXES) if hit(c, b)]
        ok(seen == 9, f'{tag}, {state}: the arrow is named in all nine directions ({seen})')
        ok(not bad, f'{tag}, {state}: and the name is clear of the panel and cards {bad}')
done()
