# RJ 12-17: "Also have the retreat autopilot that will put you as gunner on top": RETREAT flies you home with you in the turret; the stick or the button takes it back; home hands it back
import sys, pathlib, page
from page import pages, ok, done, drawn
page.SIZES.update({'side': dict(viewport={'width': 915, 'height': 412}, has_touch=True, is_mobile=True), 'tall': dict(viewport={'width': 412, 'height': 915}, has_touch=True, is_mobile=True), 'tall360': dict(viewport={'width': 360, 'height': 780}, has_touch=True, is_mobile=True)})
away = "(()=>{const {me,w}=game, p=game.S.homeOf(w,me); me.x=(p.x+950)%2400; me.y=(p.y+420)%2400; me.vx=me.vy=0})()"
far = "(()=>{const p=game.S.homeOf(game.w,game.me); return Math.hypot(...game.S.delta(game.me.x,game.me.y,p.x,p.y))})()"
for tag, pg in pages(['desk', 'side', 'phone', 's740', 's667', 's568', 'tall', 'tall360'], query='seed=11&bots=0&intro=0&raids=0'):
    pg.evaluate("if (document.body.classList.contains('touch')) document.body.classList.add('tray')")   # the MORE tray is open for this measurement: it is a panel above the controls
    has = pg.evaluate("!!document.getElementById('retreat')"); ok(has, f'{tag}: there is a RETREAT button')
    if not has: continue
    drawn(pg)
    r = pg.evaluate("""(()=>{const b=document.getElementById('retreat'),r=b.getBoundingClientRect();return {w:r.width,h:r.height,x:r.x,y:r.y,in:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,top:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
      over:['mute','pause','view','gun','fire','laser','vitals','barrow','build','stick'].filter(id=>{if(document.body.classList.contains('tray')&&['pause','fire','laser','vitals','barrow','build','stick'].includes(id))return false;const e=document.getElementById(id),q=e.getBoundingClientRect();return q.width&&getComputedStyle(e).display!='none'&&q.left<r.right&&r.left<q.right&&q.top<r.bottom&&r.top<q.bottom})}})()""")
    ok(r['in'] and r['top'] and r['w'] >= 44 and r['h'] >= 44 and not r['over'], f'{tag}: on the screen, thumb-sized, on nothing else {r}')
    if tag not in ('desk', 'side'): continue
    pg.evaluate("window.safe = setInterval(() => { game.me.safe = 1e9; game.me.hp = 999; game.w.rocks = []; game.w.refill = 1e9; game.me.energy = 999; }, 30)")
    pg.wait_for_timeout(5500)
    fl = "document.getElementById('retreat').classList.contains('flash')"
    ok(not pg.evaluate(fl), f'{tag}: it does not flash while nothing is wrong')
    pg.evaluate("window.ouch = setInterval(() => game.me.calm = 0, 10)"); pg.wait_for_timeout(700); drawn(pg)
    ok(pg.evaluate(fl), f'{tag}: the first time you are hurt it flashes')
    pg.evaluate("clearInterval(ouch)")
    pg.evaluate(away); d0 = pg.evaluate(far)
    if tag == 'desk': pg.keyboard.press('KeyR')
    else: pg.click('#retreat', force=True)
    drawn(pg)
    ok(pg.evaluate('game.retreat.on'), f'{tag}: ' + ('R' if tag == 'desk' else 'a tap') + ' starts the retreat')
    ok(not pg.evaluate(fl), f'{tag}: and the flashing stops')
    pg.wait_for_function('game.gun.on && game.cams.on()', timeout=90000)
    ok(True, f'{tag}: you are in the top turret')
    pg.wait_for_timeout(2500)
    ok(pg.evaluate(far) < d0 - 120, f'{tag}: with no hands on it the ship is flying home')
    ok('TAKE' in pg.evaluate("document.getElementById('retreat').textContent"), f'{tag}: the button now says TAKE OVER')
    pg.click('#retreat', force=True); drawn(pg); drawn(pg)
    ok(pg.evaluate('!game.retreat.on && !game.gun.on'), f'{tag}: pressing it again gives the ship back')
    pg.evaluate(away); pg.click('#retreat', force=True); pg.wait_for_function('game.gun.on', timeout=30000); drawn(pg)
    if tag == 'desk':
        pg.keyboard.down('KeyW'); pg.wait_for_timeout(400); pg.keyboard.up('KeyW')
    else:
        pg.evaluate("""(async()=>{const c=document.getElementById('c'),f=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerType:'touch',pointerId:9,clientX:x,clientY:y,bubbles:true}));f('pointerdown',120,300);for(let x=130;x<=190;x+=15){f('pointermove',x,300);await new Promise(r=>setTimeout(r,120))}window.up=()=>f('pointerup',190,300)})()""")
    pg.wait_for_timeout(500); drawn(pg)
    ok(pg.evaluate('!game.retreat.on && !game.gun.on'), f'{tag}: ' + ('a flying key' if tag == 'desk' else 'taking the stick') + ' takes the ship back')
    if tag != 'desk': pg.evaluate('up()')
    pg.evaluate(away); pg.click('#retreat', force=True); pg.wait_for_function('game.gun.on', timeout=30000)
    try: pg.wait_for_function('!game.retreat.on', timeout=40000)
    except Exception: pass
    d1 = pg.evaluate(far)
    ok(pg.evaluate('!game.retreat.on && !game.gun.on') and d1 < 34 + 75, f'{tag}: it gets you home and hands back ({d1:.0f})')
    # a planet in the way: it goes round
    pg.evaluate("""(()=>{const {me,w}=game, p=game.S.homeOf(w,me); w.worlds.forEach((o,i)=>{if(o!==p){o.x=(p.x+1200)%2400;o.y=(p.y+1200)%2400}}); const o=w.worlds.find(q=>q!==p); o.x=(p.x+520)%2400; o.y=p.y; o.owner=null; window.block=o;
      me.x=(p.x+1000)%2400; me.y=p.y; me.vx=me.vy=0; window.closest=1e9; window.watch=setInterval(()=>{closest=Math.min(closest,Math.hypot(...game.S.delta(me.x,me.y,o.x,o.y))-o.r)},30)})()""")
    pg.click('#retreat', force=True)
    try: pg.wait_for_function('!game.retreat.on', timeout=50000)
    except Exception: pass
    c = pg.evaluate('closest'); ok(c > 5 and pg.evaluate(far) < 34 + 75, f'{tag}: a planet in the way is flown round (closest {c:.0f} from its surface)')
done()
