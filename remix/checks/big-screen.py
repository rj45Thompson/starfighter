# desktop monitors: fresh rocks still appear off screen, and words stay a readable size
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, SIZES, drawn
SIZES.update(big=dict(viewport={'width': 2560, 'height': 1330}), full=dict(viewport={'width': 1920, 'height': 960}))
# the smallest words among everything showing text
WORDS = """(()=>[...document.querySelectorAll('body *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&e.tagName!=='SCRIPT'&&e.tagName!=='STYLE')
 .map(e=>({px:parseFloat(getComputedStyle(e).fontSize), what:e.textContent.trim().slice(0,14)})).sort((a,b)=>a.px-b.px))()"""
ALL = """(()=>{const {me,w}=game; me.safe=1e9; w.rocks=[]; w.refill=1e9; me.founded=true; me.points=2;
 w.worlds.forEach(p=>Object.assign(p,{owner:me.id,pop:3,levels:{yard:1,lab:1}})); w.worlds[0].levels.foundry=1; w.drones=[{id:'d1',by:me.id,home:'w0',x:me.x,y:me.y,vx:0,vy:0,a:0,hp:22,cool:9}]})()"""
for tag, pg in pages(['desk', 'full', 'big']):
    pg.evaluate(ALL); drawn(pg); W, H = pg.viewport_size['width'], pg.viewport_size['height']
    z = pg.evaluate("document.getElementById('c').getContext('2d').getTransform().a/Math.min(2,devicePixelRatio)")
    # sim.js drops fresh rocks more than 950 to the side or 620 above or below the ship; the biggest is 50 round
    ok(W / z / 2 + 50 <= 950 and H / z / 2 + 50 <= 620, f'{tag}: a fresh rock cannot be on screen (view {W / z:.0f} by {H / z:.0f})')
    words = pg.evaluate(WORDS); need = 13 if H >= 900 else 11
    ok(words and words[0]['px'] >= need, f"{tag}: no word under {need} px (smallest {words[:1]})")
    boxes = pg.evaluate("[...document.querySelectorAll('#colonies button, #stats button, #mute, #pause')].map(e=>{const r=e.getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom]})")
    ok(all(l >= 0 and t >= 0 and r <= W and b <= H for l, t, r, b in boxes), f'{tag}: seven world cards and the buttons all fit on the screen')
done()
