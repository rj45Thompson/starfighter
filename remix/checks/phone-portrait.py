# a phone held upright (390x844): the bottom panel stays off the stick and FIRE, words are whole, the top does not pile up
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, SIZES, drawn
SIZES['upright'] = dict(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
SPY = """(()=>{const P=CanvasRenderingContext2D.prototype, main=document.getElementById('c'), f=P.strokeRect;
 P.strokeRect=function(x,y,w,h){ if(this.canvas===main){const k=this.getTransform().a/(main.width/innerWidth); window.radar={l:x*k,t:y*k,r:(x+w)*k,b:(y+h)*k}} return f.call(this,x,y,w,h)}})()"""
LOOK = """(()=>{const box=(e,kind)=>{const r=e.getBoundingClientRect(); return {kind,l:r.left,t:r.top,r:r.right,b:r.bottom}};
 const up=(s)=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length);
 const text=(id)=>{const g=document.createRange(); g.selectNodeContents(document.getElementById(id)); return [...g.getClientRects()].filter(r=>r.width).map(r=>({kind:id,l:r.left,t:r.top,r:r.right,b:r.bottom}))};
 const panel=up('#stats button, #vitals .meter, #bar, #ship, #prompt, #tier button').map(e=>box(e,e.id||e.parentElement.id));
 const thumbs=up('#stick, #fire').map(e=>box(e,e.id));
 const clipped=up('#stats button').filter(b=>{const g=document.createRange(); g.selectNodeContents(b); const r=g.getBoundingClientRect(), o=b.getBoundingClientRect(); return r.width>o.width+1}).map(b=>b.dataset.k);
 const top=[...text('clock'),...text('banner').map(r=>({...r,kind:'clock'})),...text('tag'),...text('alert'),...(window.radar?[{kind:'radar',...radar}]:[]),...up('#mute, #pause').map(e=>box(e,e.id))];
 return {panel,thumbs,clipped,top,W:innerWidth,H:innerHeight}})()"""
def hit(a, b): return min(a['r'], b['r']) - max(a['l'], b['l']) > 2 and min(a['b'], b['b']) - max(a['t'], b['t']) > 2
for tag, pg in pages(['upright'], 'seed=11&bots=1'):
    pg.evaluate(SPY)
    pg.evaluate("(()=>{const {me,w,S}=game; w.t=Math.max(w.t,601); me.done8=1; w.rocks=[]; me.safe=1e9; w.ships[1].safe=1e9; w.lead={id:w.ships[1].id,left:80}; w.worlds.slice(0,4).forEach(p=>p.owner=w.ships[1].id); w.worlds[4].owner=me.id; w.worlds[4].claim={[w.ships[1].id]:7}; w.worlds[4].paid={[w.ships[1].id]:w.t}; me.founded=true; me.points=2})()")
    for state, js in (('a point to spend', None), ('a refit offered', "(()=>{const {me,S}=game; for(const k of S.STATS) me.stat[k]=2; me.points=0})()")):
        if js: pg.evaluate(js)
        drawn(pg); s = pg.evaluate(LOOK)
        under = sorted({a['kind'] + ' on ' + b['kind'] for a in s['panel'] for b in s['thumbs'] if hit(a, b)})
        ok(len(s['thumbs']) == 2 and not under, f'{state}: the panel keeps off the stick and FIRE {under}')
        ok(all(a['l'] >= 0 and a['r'] <= s['W'] for a in s['panel']) and not s['clipped'], f"{state}: every button is on screen with whole words {s['clipped']}")
        piled = sorted({a['kind'] + ' on ' + b['kind'] for i, a in enumerate(s['top']) for b in s['top'][i + 1:] if a['kind'] != b['kind'] and hit(a, b)})
        ok({'clock', 'radar', 'tag'} <= {a['kind'] for a in s['top']} and not piled, f'{state}: clock, title, radar and buttons do not pile up {piled}')
done()
