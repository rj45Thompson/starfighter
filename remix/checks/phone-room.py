# on a phone the bottom of the screen stays clear below the ship: a low HUD when there is nothing to pick, arrows well away
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
SPY = """(()=>{const P=CanvasRenderingContext2D.prototype, main=document.getElementById('c'), f=P.fillText; window.spy=[];
 P.fillText=function(...a){ if(this.canvas===main){const m=this.getTransform(), d=main.width/innerWidth; spy.push({text:a[0],x:(m.a*a[1]+m.e)/d,y:(m.d*a[2]+m.f)/d})} return f.apply(this,a)}})()"""
for tag, pg in pages(['phone']):
    pg.wait_for_timeout(300)
    top = pg.evaluate("Math.min(...[...document.querySelectorAll('#stats, #vitals, #bar, #tier button')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().top))")
    ok(top >= 320, f'with no point to spend the HUD starts at {top:.0f}')
    pg.evaluate("game.me.points=1"); pg.wait_for_selector("#stats button[data-k=turn]", state="visible", timeout=20000); ok(pg.is_visible('#stats button[data-k=turn]'), 'with a point, the upgrade buttons are there')
    pg.evaluate("game.me.points=0"); pg.evaluate(SPY)
    name = pg.evaluate("(()=>{const {me,w,S}=game; const p=w.worlds[1]; w.rocks=[]; me.safe=1e9; Object.assign(p,{owner:me.id,pop:3,claim:{x:3},paid:{x:w.t},x:S.wrap(me.x+60,S.W),y:S.wrap(me.y+1000,S.H)}); S.addShip(w,'x').safe=1e9; return p.name})()")
    pg.wait_for_timeout(300); tags = pg.evaluate(f"spy.filter(c=>c.text==='{name}').slice(-1)")
    W, H = pg.viewport_size['width'], pg.viewport_size['height']
    ok(tags and ((tags[0]['x'] - W / 2) ** 2 + (tags[0]['y'] - 20 - H / 2) ** 2) ** .5 >= 80 and tags[0]['y'] - H / 2 >= 100, f"the arrow south is far below the ship (label at {tags and round(tags[0]['y'])})")
done()
