# RJ: "make the camera a little cooler, it looks like an ancient game": depth layers, a bank into turns, a punch-in on a kill and a claim, slow motion when wrecked, a vignette, streaks at boost, and none of the movement for someone who asked for less
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import page
from page import pages, ok, done, drawn
SET = """(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; game.inputs={}; window.__v=0; window.__spin=0; window.__p=performance.now(); window.__peak={};
  const f=()=>{ const t=performance.now(); me.safe=1e9; if(me.hp>0){ me.vx=__v; me.vy=0; me.a+=__spin*(t-__p)/1000 } __p=t;
    for (const [k,v] of Object.entries({roll:Math.abs(game.fx.roll||0), beat:game.fx.beat?game.fx.beat():1, streaks:game.fx.streaks||0, shake:Math.hypot(game.fx.off.x,game.fx.off.y)})) __peak[k]=Math.max(__peak[k]||0,v);
    requestAnimationFrame(f)}; f()})()"""
def peak(pg, js, ms):
    pg.evaluate('__peak = {}; ' + js); pg.wait_for_timeout(ms); drawn(pg); return pg.evaluate('__peak')
def pace(pg):  # game seconds per real second, over the next 450 ms
    return pg.evaluate('new Promise(r => { const t0 = game.w.t, p0 = performance.now(); setTimeout(() => r((game.w.t - t0) / ((performance.now() - p0) / 1000)), 450) })')
for tag, pg in pages(['phone']):
    for calm in (False, True):
        if calm:
            pg.emulate_media(reduced_motion='reduce'); pg.reload(); pg.wait_for_function('window.game'); pg.wait_for_timeout(700); page.play(pg)
        pg.evaluate(SET); pg.wait_for_timeout(800)
        m = 'less motion: ' if calm else ''
        p = peak(pg, '__spin = 3; __v = 300', 1300)
        ok(p['roll'] < .001 if calm else .012 < p['roll'] < .07, f'{m}a hard turn ' + ('leaves the camera level' if calm else 'banks the camera') + f' ({p["roll"]:.3f} rad)')
        pg.evaluate('__spin = 0; __v = 0'); pg.wait_for_timeout(1600)
        ok(pg.evaluate('Math.abs(game.fx.roll || 0) < .004'), f'{m}flying straight it is level')
        p = peak(pg, 'game.me.kills++', 700)
        ok(p['beat'] < 1.001 if calm else 1.06 < p['beat'] < 1.25, f'{m}a kill ' + ('does not punch in' if calm else 'punches in') + f' ({p["beat"]:.3f})')
        pg.wait_for_timeout(1600)
        ok(pg.evaluate('!!game.fx.beat && game.fx.beat() < 1.01'), f'{m}and it lets go')
        p = peak(pg, "game.fx.on && game.fx.on({k: 'claim', by: game.me.id})", 700)
        ok(p['beat'] < 1.001 if calm else p['beat'] > 1.06, f'{m}claiming a planet ' + ('does not punch in' if calm else 'punches in') + f' ({p["beat"]:.3f})')
        p = peak(pg, '__v = 470', 1200)
        ok(p['streaks'] == 0 if calm else p['streaks'] > .5, f'{m}at boost ' + ('no streaks' if calm else 'there are motion streaks') + f' ({p["streaks"]:.2f})')
        pg.evaluate('__v = 0'); pg.wait_for_timeout(1500)
        ok(pg.evaluate('(game.fx.streaks || 0) < .05'), f'{m}standing still there are none')
        if calm:
            p = peak(pg, 'game.fx.kick(12)', 300); ok(p['shake'] < .01, 'less motion: a hit does not shake the picture')
        pg.evaluate('game.me.hp = 0'); pg.wait_for_timeout(120); r = pace(pg)
        ok(r > .8 if calm else r < .6, f'{m}wrecked, the match ' + ('keeps its pace' if calm else 'drops into slow motion') + f' ({r:.2f}x)')
        pg.wait_for_timeout(1300); r = pace(pg)
        ok(r > .8, f'{m}and runs at full speed again ({r:.2f}x)')
        if not calm:
            v = pg.evaluate("(()=>{const e=document.getElementById('vig'); if(!e) return null; const s=getComputedStyle(e); return [s.pointerEvents, s.backgroundImage]})()")
            ok(v and v[0] == 'none' and 'radial-gradient' in v[1], 'a vignette darkens the corners and takes no touches')
            ok(pg.evaluate("(game.fx.layers || []).length >= 3"), 'the sky has at least three depth layers')
done()
