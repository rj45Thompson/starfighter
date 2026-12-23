# RJ 12-16: an A/B of the camera he can flip on his phone: top-down (A) as it was, a low camera over the ships' 3D models (B); one switch, remembered, ?cam=a / ?cam=b
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 's568', 'desk']):
    pg.evaluate("if (document.body.classList.contains('touch')) document.body.classList.add('tray')")   # the MORE tray is open for this measurement: it is a panel above the controls
    has = pg.evaluate("!!document.getElementById('view')"); ok(has, f'{tag}: there is a camera switch')
    if not has: continue
    ok(pg.evaluate("game.cams.view === 'a' && !game.cams.on()"), f'{tag}: a new player is on the top view')
    r = pg.evaluate("""(()=>{const b=document.getElementById('view'),r=b.getBoundingClientRect();return {w:r.width,h:r.height,top:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
      over:['mute','pause','fire','laser'].filter(id=>{if(document.body.classList.contains('tray')&&['pause','fire','laser','vitals','barrow','build','stick'].includes(id))return false;const q=document.getElementById(id).getBoundingClientRect();return q.width&&q.left<r.right&&r.left<q.right&&q.top<r.bottom&&r.top<q.bottom})}})()""")
    ok(r['top'] and r['w'] >= 44 and r['h'] >= 44 and not r['over'], f'{tag}: it is on the screen, thumb-sized, and on nothing else {r}')
    if tag == 's568': continue
    pg.click('#view'); pg.wait_for_function('game.cams.on()', timeout=90000); drawn(pg)
    ok(pg.evaluate("getComputedStyle(document.getElementById('c3')).display === 'block' && game.v3.loaded(game.me.cls)"), f'{tag}: one press draws the ship as its 3D model')
    lean = pg.evaluate("""(()=>{const p=game.v3.project(game.me.x,game.me.y);return [p.front,p.x/innerWidth,p.y/innerHeight]})()""")
    ok(lean[0] and .35 < lean[1] < .65 and .5 < lean[2] < .95, f'{tag}: the camera is low behind it: the ship is in the lower middle {lean}')
    pg.click('#view'); drawn(pg); drawn(pg)
    ok(pg.evaluate("!game.cams.on() && getComputedStyle(document.getElementById('c3')).display === 'none'"), f'{tag}: a second press is the top view again')
    pg.click('#view'); base = pg.url
    pg.reload(); pg.wait_for_function('window.game')
    ok(pg.evaluate("game.cams.view === 'b'"), f'{tag}: the choice is remembered')
    for v in 'ab':
        pg.goto(base + '&cam=' + v); pg.wait_for_function('window.game')
        ok(pg.evaluate(f"game.cams.view === '{v}' && localStorage.emberCam === '{v}'"), f'{tag}: ?cam={v}')
    pg.evaluate("localStorage.removeItem('emberCam')")
done()
