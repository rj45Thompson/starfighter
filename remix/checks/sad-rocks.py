# review (RJ: funnier graphics; the start card promises "sad little rocks"): every third rock or so has a sad little face that watches your ship, and a horrified one once you have cut into it
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk']):
    pg.evaluate("(()=>{const {me,w}=game; me.safe=1e9; w.refill=1e9; w.gems=[]; w.rocks=Array.from({length:30},(_,i)=>({x:me.x+((i%6)-2.5)*50,y:me.y-150+Math.floor(i/6)*75,r:20,vx:(i+1)/997,vy:(i+3)/991,hp:1e9}))})()"); drawn(pg); drawn(pg)
    f = pg.evaluate("game.faces || []"); n = len(f)
    ok(4 <= n <= 20, f'{tag}: some rocks have a face and most do not ({n} of 30)')
    ok(n and all(m == 'sad' for m in f), f'{tag}: an untouched rock is sad {set(f)}')
    pg.evaluate("game.w.rocks.forEach(o => o.holes = [{x:5,y:5,r:4,t:game.w.t}])"); drawn(pg); drawn(pg)
    f = pg.evaluate("game.faces || []")
    ok(f and all(m == 'ouch' for m in f), f'{tag}: a rock you have cut is horrified {set(f)}')
    pg.screenshot(path=f'C:/tmp/rv/faces_{tag}.png')
done()
