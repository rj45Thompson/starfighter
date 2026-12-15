# being hit shows at the screen's edge: blue for the shield, stronger red for the hull, and a low hull keeps warning
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
# every look the edge takes, with the game time, so a slow machine cannot miss a short flash
SPY = """(()=>{window.looks=[]; const e=document.getElementById('hit'); if(!e) return; new MutationObserver(()=>looks.push({t:game.w.t,o:+e.style.opacity,c:e.style.backgroundImage})).observe(e,{attributes:true,attributeFilter:['style']})})()"""
def after(pg, js, secs):
    start = pg.evaluate(f"(()=>{{looks.length=0; const {{me,w,S}}=game; {js}; return w.t}})()")
    pg.wait_for_function(f'game.w.t > {start + secs}', timeout=120000)
    return start, pg.evaluate('looks')
now = "(()=>{const e=document.getElementById('hit'); return e && e.offsetParent!==undefined ? +getComputedStyle(e).opacity : 0})()"
red = lambda l: 'rgba(255, 60, 40' in l['c']
blue = lambda l: 'rgba(70, 170, 255' in l['c']
for tag, pg in pages(['phone', 'desk']):
    pg.evaluate("(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; me.safe=0})()"); pg.wait_for_timeout(300); pg.evaluate(SPY)
    ok(pg.evaluate("!!document.getElementById('hit')") and pg.evaluate(now) == 0, f'{tag}: unhurt, nothing shows')
    start, l = after(pg, 'S.hurt(w, me, 8)', 1.2)
    soft = max([x['o'] for x in l if blue(x)], default=0)
    ok(.25 <= soft < .9 and pg.evaluate(now) == 0, f'{tag}: a hit on the shield flashes blue ({soft}) and is gone within a second')
    start, l = after(pg, 'me.shield=0; S.hurt(w, me, 8)', 1.2)
    hard = max([x['o'] for x in l if red(x)], default=0)
    ok(hard > soft and pg.evaluate(now) == 0, f'{tag}: a hit on the hull flashes red, stronger ({hard})')
    start, l = after(pg, 'me.shield=0; S.hurt(w, me, me.hp-12)', 2)
    ok(pg.evaluate(now) >= .2, f"{tag}: with the hull low the red edge stays ({pg.evaluate(now):.2f})")
    ok(pg.evaluate("getComputedStyle(document.getElementById('hit')).pointerEvents") == 'none' if pg.evaluate("!!document.getElementById('hit')") else False, f'{tag}: and takes no touches')
    after(pg, 'me.hp=60', .6); ok(pg.evaluate(now) == 0, f'{tag}: mended, it goes')
done()
