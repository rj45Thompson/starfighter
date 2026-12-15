# RJ: "the camera looks dull" and "better graphics in the original": a camera with life (look-ahead, speed zoom, kick on hits, fly-in, flourish) and a livelier picture (engine flames, bloom, foreground dust, shaded planets), kept cheap for phones
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, SIZES, drawn
SIZES['pt'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
SCR = "(()=>{const {me,w}=game; const [dx,dy]=game.S.delta(game.fx.camT.x,game.fx.camT.y,me.x,me.y); return {dx,dy,off:{...game.fx.off}}})()"
for tag, pg in pages(['phone', 'pt', 'desk'], 'seed=11&bots=0&home=0&intro=0'):
    pg.evaluate("(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; me.safe=1e9; me.vx=me.vy=0})()"); pg.wait_for_timeout(700); drawn(pg)
    r = pg.evaluate(SCR); ok(abs(r['dx']) < 2 and abs(r['dy']) < 2, f'{tag}: at rest the ship is in the middle of the picture {r}')
    z0 = pg.evaluate("game.fx.zoomK()")
    pg.evaluate("(()=>{const {me}=game; me.vx=380; me.vy=0; game.inputs={thrust:1}})()"); pg.wait_for_timeout(1500); drawn(pg)
    r = pg.evaluate(SCR); z1 = pg.evaluate("game.fx.zoomK()")
    ok(r['dx'] < -25, f'{tag}: at speed the camera looks ahead, so the ship sits behind the middle ({r["dx"]:.0f} px)')
    ok(z1 < z0 * .985 and z1 > z0 * .93, f'{tag}: and pulls back a little ({z0:.3f} to {z1:.3f})')
    ok(pg.evaluate("game.w.ships[0].thr === 1") and pg.evaluate("game.fx.trails.length") > 3, f'{tag}: the engine leaves a flame ({pg.evaluate("game.fx.trails.length")} particles)')
    pg.evaluate("game.inputs=null; game.me.vx=0; game.me.vy=0; game.fx.trails.length=0")
    pg.evaluate("game.fx.kick(12); window.__o = 0; const f = () => { window.__o = Math.max(window.__o, Math.hypot(game.fx.off.x, game.fx.off.y)); if (performance.now() < window.__end) requestAnimationFrame(f) }; window.__end = performance.now() + 250; f()"); pg.wait_for_timeout(300)
    o = pg.evaluate("window.__o"); ok(o > 1, f'{tag}: a big hit shakes the picture ({o:.1f} px)')
    pg.wait_for_timeout(1500); drawn(pg); o = pg.evaluate("Math.hypot(game.fx.off.x, game.fx.off.y)"); ok(o < .5, f'{tag}: and it settles ({o:.2f} px)')
    ok(pg.evaluate("game.fx.bloom"), f'{tag}: the soft glow is on')
    pg.evaluate("for (let i=0;i<120;i++) game.fx.frame(40)"); ok(not pg.evaluate("game.fx.bloom"), f'{tag}: a weak phone (slow frames) loses the glow first')
    pg.evaluate("game.fx.bloom=true; game.fx.slow=0; game.fx.ms=0")
    pg.screenshot(path=f'C:/tmp/rv/look_{tag}.png')
# the fly-in: asked for, it starts on the home world, zoomed in, and settles on the ship
for tag, pg in pages(['phone'], 'seed=11&bots=0&intro=1', play=False):
    pg.click('#play'); pg.wait_for_timeout(250); drawn(pg)
    z = pg.evaluate("game.fx.zoomK()"); h = pg.evaluate("(()=>{const {me,w}=game, p=game.S.homeOf(w,me); return !!p && Math.hypot(...game.S.delta(p.x,p.y,game.fx.camT.x,game.fx.camT.y)) < 200})()")
    ok(z > 1.15 and h, f'{tag}: the match opens zoomed in on the home world ({z:.2f})')
    pg.wait_for_timeout(2800); drawn(pg); z = pg.evaluate("game.fx.zoomK()"); ok(abs(z - 1) < .02, f'{tag}: and settles on the ship ({z:.3f})')
    pg.evaluate("(()=>{const {me,w}=game, p=game.S.homeOf(w,me); me.x=p.x; me.y=p.y; me.bar=4; me.safe=1e9; me.vx=me.vy=0})()"); pg.wait_for_timeout(1500); drawn(pg)
    ok(pg.evaluate("game.fx.punch") > 0 or pg.evaluate("game.me.bar") < 4, f'{tag}: cargo coming home gives the camera a punch (bar {pg.evaluate("game.me.bar")})')
done()
