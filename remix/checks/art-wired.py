# the real page draws with the sprites, leaves room for the longer hulls, and falls back to plain shapes without them
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, play
# record every canvas call of one frame, in view units (the frame's own transform undone)
SPY = """(()=>{const P=CanvasRenderingContext2D.prototype; if(window.spy) return; window.spy=[];
 const main=document.getElementById('c');
 const at=(g,x,y)=>{const m=g.getTransform(),z=window.zoom0; return [(m.a*x+m.c*y+m.e)/z,(m.b*x+m.d*y+m.f)/z]};
 for(const n of ['drawImage','fill','fillText','fillRect','arc']){const f=P[n]; P[n]=function(...a){ if(this.canvas===main){
   if(n==='drawImage'){const s=a[0],[x,y]=a.length>5?[a[5]+a[7]/2,a[6]+a[8]/2]:a.length>3?[a[1]+a[3]/2,a[2]+a[4]/2]:[a[1],a[2]]; const [px,py]=at(this,x,y);
     spy.push({n,x:px,y:py,src:s.src?s.src.split('/').slice(-2).join('/'):'',w:s.width})}
   else if(n==='arc'){const [px,py]=at(this,a[0],a[1]); spy.push({n,x:px,y:py,r:a[2]})}
   else if(n==='fill'){const [px,py]=at(this,0,0); spy.push({n,x:px,y:py,style:this.fillStyle})}
   else if(n==='fillText'){spy.push({n,x:a[1],y:a[2],text:a[0]})}
   else spy.push({n,x:a[0],y:a[1],w:a[2],h:a[3],style:this.fillStyle,pattern:this.fillStyle instanceof CanvasPattern}) }
   return f.apply(this,a)}}})()"""
# a frozen scene around the player: a named captain, a rock, a gem, a bolt, a guard ship and a world
SCENE = """([sx,dx,gx])=>{const {me,w,S}=game; const z=Math.max(.6,Math.min(1.1,innerHeight/620)), vw=innerWidth/z, vh=innerHeight/z; window.zoom0=z*Math.min(2,devicePixelRatio||1);
 const put=(x,y)=>({x:S.wrap(me.x+x-vw/2,S.W),y:S.wrap(me.y+y-vh/2,S.H)});
 me.vx=me.vy=0; me.safe=3; w.ships.length=1; const o=S.addShip(w,'t'); Object.assign(o,put(sx,vh/2),{name:'Tester',safe:0});
 w.rocks=[{...put(vw/2+150,vh/2),r:30,vx:3,vy:2}]; w.gems=[{...put(gx,vh/2+60),vx:0,vy:0,life:50}];
 w.shots=[{...put(vw/2,vh/2-80),vx:500,vy:0,life:1,by:'t'}]; w.drones=[{id:'d1',by:'t',home:'w0',...put(dx,vh/2-60),vx:0,vy:0,a:0,hp:22,cool:1}];
 Object.assign(w.worlds[0],put(vw/2-200,vh/2)); return {vw,vh}}"""
def frame(pg, *where):
    size = pg.evaluate(SCENE, list(where))
    pg.evaluate('(async()=>{const next=()=>new Promise(r=>requestAnimationFrame(r)); await next(); spy.length=0; await next(); await next()})()')
    calls = pg.evaluate('(()=>{const c=spy.slice(); return c})()'); return size, calls
near = lambda c, x, y, d=2: abs(c['x'] - x) < d and abs(c['y'] - y) < d
for tag, pg in pages(['phone', 'desk']):
    ready = pg.evaluate('(async()=>{if(!game.art) return null; await game.art.load(); return game.art.detail})()')
    ok(ready == ('phone' if tag == 'phone' else 'pc'), f'{tag}: the pictures load, {ready} set')
    pg.evaluate('game.fx.closer = () => 1')  # measured at the plain zoom; the phone's close camera has its own check
    pg.keyboard.press('p'); pg.evaluate(SPY)  # the menu freezes the match; the canvas is still drawn
    (size), calls = frame(pg, -50, -25, -10); vw, vh = size['vw'], size['vh']
    imgs = [c for c in calls if c['n'] == 'drawImage']
    for name in ('rock', 'gem', 'world'): ok(any(c['src'].split('/')[-1].startswith(name) for c in imgs), f'{tag}: {name} is a sprite')
    ok(not any(c['n'] == 'fill' and c['style'] in ('#4a3d33', '#2bb6d6') for c in calls), f'{tag}: no plain rock or ship shapes over them')
    ok(not any(c['n'] == 'arc' and c['r'] == 3 for c in calls), f'{tag}: bolts are drawn light, not dots')
    ok(any(c['n'] == 'fillRect' and c['pattern'] for c in calls), f'{tag}: the backdrop haze is drawn')
    ok(any(not c['src'] and near(c, vw / 2, vh / 2) and c['w'] < 500 for c in imgs), f'{tag}: your ship is a sprite')
    ok(any(near(c, -50, vh / 2) for c in imgs), f'{tag}: a ship 50 off the edge is still drawn')
    ok(any(near(c, -25, vh / 2 - 60) for c in imgs), f'{tag}: a guard ship 25 off the edge is still drawn')
    ok(any(near(c, -10, vh / 2 + 60) for c in imgs), f'{tag}: a gem 10 off the edge is still drawn')
    r = 12
    ok(any(c['n'] == 'fillText' and c['text'] == 'Tester' and abs(c['y'] - (vh / 2 - r * 1.7 - 10)) < 1 for c in calls), f'{tag}: the name sits above the longer hull')
    ok(any(c['n'] == 'fillRect' and c['h'] == 3 and abs(c['y'] - (vh / 2 - r * 1.7 - 7)) < 1 for c in calls), f'{tag}: so does the hull bar')
    ok(any(c['n'] == 'arc' and abs(c['r'] - (r * 1.75 + 4)) < .1 for c in calls), f'{tag}: the shield ring goes round the hull')
# without the pictures the game still draws, in its old shapes
for tag, pg in pages(['desk']):
    pg.route('**/art/**', lambda route: route.abort()); pg.reload(); pg.wait_for_timeout(500); play(pg)
    pg.keyboard.press('p'); pg.evaluate(SPY); size, calls = frame(pg, 200, 200, 200)
    ok(any(c['n'] == 'fill' and c['style'] == '#4a3d33' for c in calls), 'no pictures: rocks are still drawn as shapes')
    ok(sum(c['n'] == 'fill' and c['style'] == '#efe6cf' for c in calls) >= 1, 'no pictures: ships are still drawn as shapes')
done()
