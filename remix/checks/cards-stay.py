# the research card stays first and the guard ship button stays last when you gain a world, so a tap lands where it was aimed
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
ORDER = "[...document.querySelectorAll('#colonies button')].map(b=>b.textContent.startsWith('Guard') ? 'guards' : b.textContent.startsWith('\\u2696') ? 'research' : b.textContent.split(' ')[0])"
for tag, pg in pages(['phone', 'desk']):
    names = pg.evaluate("(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; me.safe=1e9; me.founded=true; const p=w.worlds[0]; Object.assign(p,{owner:me.id,pop:3,levels:{lab:1,yard:1}}); w.drones=[{id:'d1',by:me.id,home:p.id,x:me.x,y:me.y,vx:0,vy:0,a:0,hp:22,cool:9}]; return w.worlds.map(p=>p.name)})()")
    drawn(pg); ok(pg.evaluate(ORDER) == ['research', names[0], 'guards'], f'{tag}: research, the world, the guard ships ({pg.evaluate(ORDER)})')
    pg.evaluate("Object.assign(game.w.worlds[1],{owner:game.me.id,pop:2})"); drawn(pg)
    ok(pg.evaluate(ORDER) == ['research', names[0], names[1], 'guards'], f'{tag}: a second world slots in between ({pg.evaluate(ORDER)})')
    pg.evaluate("game.w.worlds[0].owner=null"); drawn(pg)
    ok(pg.evaluate(ORDER) == ['research', names[1], 'guards'] or pg.evaluate(ORDER) == ['research', names[1]], f'{tag}: and losing one keeps the order ({pg.evaluate(ORDER)})')
done()
