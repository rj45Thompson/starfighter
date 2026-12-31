# rent day, as a player meets it: the clock says when they come, the arrow home counts down, the repo ships are on the screen and can be shot
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
chip = "(document.querySelector('#clock .rent')||{}).textContent || ''"
plate = "document.querySelector('#rentplate').textContent"   # on a phone the last 20 seconds have a plate of their own instead of the line on the clock
for tag, pg in pages(['phone', 'desk'], query='seed=11&bots=0&intro=0'):
    pg.evaluate("window.safe = setInterval(() => { game.me.safe = 1e9; game.me.hp = 999; game.w.rocks = []; game.w.refill = 1e9; }, 30)")
    ok(pg.evaluate("game.w.raids === true"), f'{tag}: a solo match has rent day')
    pg.wait_for_timeout(700)
    ok(pg.evaluate(chip) == '', f'{tag}: it says nothing about rent in the first seconds')
    pg.evaluate("game.w.t = 120; game.me.delivered = 1; game.me.brought = 200; game.w.rent.in = 40"); pg.wait_for_timeout(400); drawn(pg)
    t = pg.evaluate(chip); ok(t.startswith('RENT DAY 0:') and 'GO HOME' not in t, f'{tag}: the clock shows when rent is due ({t})')
    pg.evaluate("(()=>{const {me,w}=game, p=game.S.homeOf(w,me); game.inputs={}; me.x=(p.x+1150)%2400; me.y=(p.y+300)%2400; me.vx=me.vy=0; w.rent.in=15})()")
    pg.wait_for_timeout(1500); drawn(pg)
    t = pg.evaluate(plate if tag == 'phone' else chip); ok(('RENT:' in t and 'more or fight' in t) if tag == 'phone' else 'GO HOME' in t, f'{tag}: close to it, it says what is due or to go home ({t})')
    ok(pg.evaluate("game.edges.some(e => e.kind === 'rent')"), f'{tag}: and the arrow home carries the countdown')
    pg.evaluate("game.w.rent.in = .2"); pg.wait_for_timeout(900); drawn(pg)
    t = pg.evaluate(chip); ok(t.startswith('REPO MEN 2'), f'{tag}: when they come it counts them ({t})')
    ok(pg.evaluate("game.w.drones.filter(d => d.repo).length === 2"), f'{tag}: two repo ships are in the match')
    # one of them in front of your gun
    pg.evaluate("""(()=>{const {me,w}=game, d=w.drones.find(q=>q.repo); d.hp=2; window.tid=d.id; game.inputs={fire:1};
      window.hold=setInterval(()=>{const q=game.w.drones.find(x=>x.id===tid); if(!q){game.inputs={};return clearInterval(hold)} q.x=(game.me.x+120)%2400; q.y=game.me.y; game.me.a=0; game.me.vx=game.me.vy=0; game.me.energy=999},8)})()""")
    try: pg.wait_for_function("!game.w.drones.some(d => d.id === tid)", timeout=15000)
    except Exception: pass
    ok(pg.evaluate("!game.w.drones.some(d => d.id === tid)"), f'{tag}: your guns bring one down')
    pg.wait_for_timeout(500); drawn(pg)
    t = pg.evaluate(chip); ok(t.startswith('REPO MEN 1'), f'{tag}: and the count drops ({t})')
done()
