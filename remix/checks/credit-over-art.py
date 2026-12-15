# review (start screen, 412x800 and phone): the credits line was thin grey text printed straight over ship and planet art; where it meets art it needs a solid backing
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, SIZES
SIZES['pt'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
JS = """(()=>{const c=document.querySelector('.credit'), r=c.getBoundingClientRect(), s=getComputedStyle(c); const m=s.backgroundColor.match(/[\\d.]+/g)||[]; const a=m.length>3?+m[3]:(m.length?1:0);
 const over=[...document.querySelectorAll('#start .sky .art')].filter(e=>{const b=e.getBoundingClientRect(); return Math.min(b.right,r.right)-Math.max(b.left,r.left)>2 && Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>2}).length;
 return {over, a, op:+s.opacity, vis:r.bottom<=innerHeight+1&&r.top>=0}})()"""
for tag, pg in pages(['pt', 'phone', 'desk'], play=False):
    r = pg.evaluate(JS); print(tag, r)
    ok(r['vis'], f'{tag}: the credits line is on screen')
    ok(not r['over'] or (r['a'] >= .7 and r['op'] >= .9), f'{tag}: where it meets art ({r["over"]} pieces) it has a backing of 70% or more and is not faded {r}')
done()
