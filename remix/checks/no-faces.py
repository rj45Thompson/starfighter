# RJ 12-16: "the asteroids have smiley faces on them. I don't think that's funny. We just remove that": nothing is painted on a rock but the rock and its craters
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk']):
    pg.evaluate("""(()=>{window.inks=new Set();const p=CanvasRenderingContext2D.prototype,f=p.fill;p.fill=function(...a){window.inks.add(String(this.fillStyle));return f.apply(this,a)};
      const {me,w}=game; me.safe=1e9; w.refill=1e9; w.gems=[]; w.rocks=Array.from({length:30},(_,i)=>({x:me.x+((i%6)-2.5)*50,y:me.y-150+Math.floor(i/6)*75,r:20,vx:0,vy:0,hp:1e9}))})()""")
    drawn(pg); pg.evaluate("window.inks.clear()"); drawn(pg); drawn(pg)
    inks = pg.evaluate("[...window.inks]")
    ok(not {'#f4f1e6', '#15110d'} & set(inks), f'{tag}: no eyes, brows or mouths are painted on 30 rocks (every third used to have a face)')
    ok(pg.evaluate("game.art.rockLook ? true : false"), f'{tag}: the rocks themselves are still drawn from their models')
done()
