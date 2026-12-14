# on a phone the world cards never cover the thumb stick, even with every world, research and guard ships
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone']):
    pg.evaluate("(()=>{const {me,w}=game; for(const p of w.worlds){p.owner=me.id;p.pop=3;p.levels={foundry:1,battery:1}} w.drones.push({id:'d1',by:me.id,home:'w0',x:0,y:0,vx:0,vy:0,a:0,hp:22,cool:1})})()"); pg.wait_for_function("document.querySelectorAll('#colonies button').length >= 9", timeout=20000)
    cards, stick = pg.evaluate("[...['colonies','stick'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})]")
    n = pg.evaluate("document.querySelectorAll('#colonies button').length")
    ok(n == 9, f'{n} cards up')
    ok(cards[3] <= stick[1] or cards[0] >= stick[2], f'cards end at {cards[3]:.0f}, the stick starts at {stick[1]:.0f}')
done()
