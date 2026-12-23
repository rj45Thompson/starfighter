# RJ 12-17: "it should flash as a ftue": the GUNNER button flashes until it has been tried; in the seat two words for aim and fire, each gone once done, for good
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn, play
shown = "id => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0 }"
for tag, pg in pages(['phone', 'desk']):
    see = lambda i: pg.evaluate(shown, i)
    flashing = lambda: pg.evaluate("document.getElementById('gun').classList.contains('flash')")
    pg.evaluate("window.safe = setInterval(() => { game.me.safe = 1e9; game.me.hp = 999; game.w.rocks = []; }, 30)")
    try: pg.wait_for_function("document.getElementById('gun').classList.contains('flash')", timeout=25000)
    except Exception: pass
    ok(flashing(), f'{tag}: a new player sees the GUNNER button flash')
    ok(see('gunhint') or pg.evaluate("document.body.classList.contains('touch')"), f'{tag}: with a few words under it (on a phone the button is in the MORE tray, so there is no hint)')
    if not flashing(): continue
    r = pg.evaluate("""(()=>{const r=document.getElementById('gunhint').getBoundingClientRect();return {in:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}})()""")
    ok(r['in'], f'{tag}: the words are on the screen')
    pg.click('#gun', force=True); pg.wait_for_function('game.gun.on && game.cams.on()', timeout=90000); drawn(pg); drawn(pg)
    ok(not flashing() and not see('gunhint'), f'{tag}: the flash stops once you are in')
    ok(see('coachAim') and see('coachFire'), f'{tag}: in the seat it says how to aim and how to fire')
    words = pg.evaluate("[coachAim.textContent, coachFire.textContent]")
    ok(words == (['DRAG TO AIM', 'HOLD FIRE'] if tag == 'phone' else ['MOUSE TO AIM', 'CLICK TO FIRE']), f'{tag}: in the words for this device {words}')
    if tag == 'desk':
        pg.mouse.move(500, 300)
        for i in range(12): pg.mouse.move(500 + 30 * (i + 1), 300); drawn(pg)
    else:
        pg.evaluate("""(async()=>{const c=document.getElementById('c'),f=(t,x)=>c.dispatchEvent(new PointerEvent(t,{pointerType:'touch',pointerId:7,clientX:x,clientY:200,bubbles:true})),n=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));f('pointerdown',200);for(let x=215;x<=420;x+=15){f('pointermove',x);await n()}f('pointerup',420)})()""")
    drawn(pg); drawn(pg)
    ok(not see('coachAim') and see('coachFire'), f'{tag}: once you have aimed, only the fire line is left')
    pg.keyboard.down('Space'); pg.wait_for_timeout(2500); pg.keyboard.up('Space'); drawn(pg)
    ok(not see('coach'), f'{tag}: once you have fired, nothing is left')
    pg.reload(); pg.wait_for_function('window.game', timeout=60000); pg.wait_for_timeout(500); play(pg); pg.evaluate("window.__trayHold = 1; if (document.body.classList.contains('touch')) document.body.classList.add('tray');")
    pg.wait_for_timeout(11000)
    ok(not flashing() and not see('gunhint'), f'{tag}: next visit it does not flash')
    pg.click('#gun'); pg.wait_for_function('game.gun.on && game.cams.on()', timeout=90000); drawn(pg); drawn(pg)
    ok(not see('coach'), f'{tag}: and the seat does not explain itself again')
done()
