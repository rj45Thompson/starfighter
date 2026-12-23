# RJ 12-16: "there's going to be another mode where you go to gunner mode, where you switch to gunner": a button puts you on a gun, you aim, the ship flies itself
import sys, pathlib, math; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 's568', 'desk']):
    pg.evaluate("if (document.body.classList.contains('touch')) document.body.classList.add('tray')")   # the MORE tray is open for this measurement: it is a panel above the controls
    has = pg.evaluate("!!document.getElementById('gun')"); ok(has, f'{tag}: there is a GUNNER button')
    if not has: continue
    r = pg.evaluate("""(()=>{const b=document.getElementById('gun'),r=b.getBoundingClientRect();return {w:r.width,h:r.height,top:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
      over:['mute','pause','view','fire','laser'].filter(id=>{if(document.body.classList.contains('tray')&&['pause','fire','laser','vitals','barrow','build','stick'].includes(id))return false;const q=document.getElementById(id).getBoundingClientRect();return q.width&&q.left<r.right&&r.left<q.right&&q.top<r.bottom&&r.top<q.bottom})}})()""")
    ok(r['top'] and r['w'] >= 42 and r['h'] >= 42 and not r['over'], f'{tag}: it is on the screen, thumb-sized, and on nothing else {r}')
    if tag == 's568': continue
    pg.click('#gun'); pg.wait_for_function('game.gun.on && game.cams.on()', timeout=90000); drawn(pg)
    ok(pg.evaluate("document.getElementById('gun').textContent === 'PILOT'"), f'{tag}: the same button gets you out')
    # nobody touches anything: the ship flies
    pg.evaluate("(()=>{const {me,w}=game; me.safe=1e9; w.refill=1e9; w.gems=[]; w.rocks=[{x:(me.x+900)%4000,y:me.y,r:30,vx:0,vy:0,hp:1e9}]; window.p0=[me.x,me.y]})()")
    pg.wait_for_timeout(1800)
    moved = pg.evaluate("Math.hypot(...game.S.delta(p0[0], p0[1], game.me.x, game.me.y))")
    ok(moved > 40, f'{tag}: with no hands on it the ship flies itself ({moved:.0f})')
    # swing the gun and fire: the bolt leaves along the gun
    pg.evaluate("(()=>{const {me,w}=game; w.rocks=[]; w.shots=[]; me.vx=me.vy=0; me.energy=999; game.gun.aim = me.a + 2; window.fired=[]; const push=w.shots.push.bind(w.shots); window.watch=setInterval(()=>{for (const b of game.w.shots) if (b.by===game.me.id && !b.seen) { b.seen=1; window.fired.push(Math.atan2(b.vy-game.me.vy, b.vx-game.me.vx) - game.gun.aim); }}, 10)})()")
    pg.keyboard.down('Space'); pg.wait_for_timeout(900); pg.keyboard.up('Space')
    d = pg.evaluate("fired.map(a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))))")
    ok(d and min(d) < .12, f'{tag}: the bolts leave along the gun, not the nose ({len(d)} bolts, off by {min(d) if d else None})')
    a0 = pg.evaluate("game.gun.aim")
    if tag == 'desk':
        pg.mouse.move(600, 300); pg.wait_for_timeout(100); pg.mouse.move(760, 300, steps=8); drawn(pg)
        ok(pg.evaluate("game.gun.aim") - a0 > .25, f'{tag}: moving the mouse right swings the gun right')
    else:
        pg.evaluate("""(()=>{const c=document.getElementById('c'),f=(t,x)=>c.dispatchEvent(new PointerEvent(t,{pointerType:'touch',pointerId:7,clientX:x,clientY:200,bubbles:true}));f('pointerdown',300);f('pointermove',340);f('pointermove',400);f('pointerup',400)})()"""); drawn(pg)
        ok(pg.evaluate("game.gun.aim") - a0 > .5, f'{tag}: dragging right swings the gun right')
    pg.click('#gun'); drawn(pg); drawn(pg)
    ok(pg.evaluate("!game.gun.on && !game.cams.on() && game.me.gun == null || !game.gun.on && !game.cams.on()"), f'{tag}: PILOT puts you back on the camera you had')
done()
