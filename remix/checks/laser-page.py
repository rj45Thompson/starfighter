# the laser on a phone and a computer: a LASER button that is big enough and clear of the other buttons; a held beam carves a rock and the page draws it (beam, craters) without errors
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, SIZES, drawn
SIZES['pt'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
BOX = "(s)=>{const e=document.querySelector(s); if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return {l:r.left,t:r.top,r:r.right,b:r.bottom}}"
def hit(a, b): return min(a['r'], b['r']) - max(a['l'], b['l']) > 1 and min(a['b'], b['b']) - max(a['t'], b['t']) > 1
for tag, pg in pages(['phone', 'pt', 'desk'], 'seed=11&bots=0&home=0'):
    pg.evaluate("(()=>{const {me,w}=game; w.rocks=[{x:me.x+150,y:me.y,r:42,vx:0,vy:0}]; w.refill=1e9; me.a=0; me.safe=1e9})()"); drawn(pg)
    if tag != 'desk':
        L = pg.evaluate(BOX, '#laser'); ok(L is not None and L['r'] - L['l'] >= 40 and L['b'] - L['t'] >= 40, f'{tag}: a LASER button, 40 px or more: {L}')
        pg.evaluate("document.body.classList.remove('tray')")   # the MORE tray is a drawer that opens over the controls for a moment; the buttons are measured with it shut
        others = {k: pg.evaluate(BOX, k) for k in ('#fire', '#pause', '#mute', '#hud', '#stick')}
        ok(L and not [k for k, b in others.items() if b and hit(L, b)], f'{tag}: it is clear of FIRE, MENU, SOUND, the panel and the stick {[k for k, b in others.items() if b and L and hit(L, b)]}')
        ok(L and L['l'] >= 0 and L['t'] >= 0 and L['r'] <= pg.viewport_size['width'] and L['b'] <= pg.viewport_size['height'], f'{tag}: on the screen')
        pg.evaluate("document.getElementById('laser').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7}))"); drawn(pg)
        ok(pg.evaluate("document.getElementById('laser').classList.contains('on')"), f'{tag}: pressing it lights it')
        pg.evaluate("dispatchEvent(new PointerEvent('pointerup',{pointerId:7}))")
    pg.evaluate("game.inputs = {laser: 1}"); pg.wait_for_timeout(1300); drawn(pg)
    r = pg.evaluate("(()=>{const o=game.w.rocks[0]; return o ? {holes:(o.holes||[]).length, r:o.r, beam:!!game.me.beam} : null})()")
    ok(r is not None and r['holes'] >= 2 and r['r'] < 42 and r['beam'], f'{tag}: holding it carves the rock: {r}')
    pg.screenshot(path=f'C:/tmp/rv/laser_{tag}.png')
    pg.evaluate("game.inputs = null")
done()
