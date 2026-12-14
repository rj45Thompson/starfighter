# a world being claimed from you, and a rival's countdown world, can be found: an edge arrow with its name, and a marked radar dot
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
SPY = """(()=>{const P=CanvasRenderingContext2D.prototype, main=document.getElementById('c'); window.spy=[];
 const css=(g,x,y)=>{const m=g.getTransform(), d=main.width/innerWidth; return [(m.a*x+m.c*y+m.e)/d,(m.b*x+m.d*y+m.f)/d]};
 for(const n of ['fillText','arc']){const f=P[n]; P[n]=function(...a){ if(this.canvas===main){ const [x,y]=n==='arc'?css(this,a[0],a[1]):css(this,a[1],a[2]);
   spy.push(n==='arc'?{n,x,y,r:a[2]*this.getTransform().a/(main.width/innerWidth)}:{n,x,y,text:a[0]}) } return f.apply(this,a)}}})()"""
# me in the middle; world 1 far to the east and south, world 2 far to the west, both off screen
SCENE = """(kind)=>{const {me,w,S}=game; w.ships.length=1; w.rocks=[]; const t=S.addShip(w,'t'); Object.assign(t,{name:'Tester',x:S.wrap(me.x+1200,S.W),y:me.y,safe:1e9,founded:true});
 w.worlds.forEach((p,i)=>Object.assign(p,{owner:null,claim:{},x:S.wrap(me.x+1100,S.W),y:S.wrap(me.y+1150,S.H)}));
 const a=w.worlds[1], b=w.worlds[2]; Object.assign(a,{x:S.wrap(me.x+900,S.W),y:S.wrap(me.y+500,S.H)}); Object.assign(b,{x:S.wrap(me.x-900,S.W),y:S.wrap(me.y-100,S.H)});
 w.lead=null; w.alone=null;
 if(kind==='claim'){a.owner=me.id; a.claim={t:3}} if(kind==='lead'){b.owner='t'; w.lead={id:'t',left:100}}
 return [a.name,b.name]}"""
def look(pg, kind):
    names = pg.evaluate(SCENE, kind)
    calls = pg.evaluate('(async()=>{const next=()=>new Promise(r=>requestAnimationFrame(r)); await next(); spy.length=0; await next(); await next(); return spy.slice()})()')
    return names, calls
for tag, pg in pages(['phone', 'desk']):
    W, H = pg.viewport_size['width'], pg.viewport_size['height']
    pg.keyboard.press('p'); pg.evaluate(SPY)  # frozen: the scene stays as set
    for kind, k, side in (('claim', 0, (1, 1)), ('lead', 1, (-1, -1))):
        names, calls = look(pg, kind)
        tags = [c for c in calls if c['n'] == 'fillText' and c['text'] == names[k]]
        L, R, T = pg.evaluate("(()=>{const r=document.getElementById('hud').getBoundingClientRect();return [r.left,r.right,r.top]})()")  # the name is never under the bottom panel
        ok(bool(tags) and all(0 < c['x'] < W and 0 < c['y'] < H - 30 and not (L < c['x'] < R and c['y'] > T) and (c['x'] - W / 2) * side[0] > 60 for c in tags), f'{tag} {kind}: an arrow names {names[k]} on its side of the screen {[(round(c["x"]), round(c["y"])) for c in tags[:1]]}')
        radar = [c for c in calls if c['n'] == 'arc' and c['x'] > W - 130 and c['y'] < 130 and c['r'] >= 5]
        ok(bool(radar), f'{tag} {kind}: its radar dot is marked')
    names, calls = look(pg, 'calm')
    ok(not any(c['n'] == 'fillText' and c['text'] in names for c in calls), f'{tag}: nothing marked when nothing is at stake')
done()
