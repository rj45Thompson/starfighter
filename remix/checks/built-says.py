# fresh eyes on a phone: a building finished with no words at all (levels are hidden on a phone); it says what was built and what it does
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone'], query='seed=11&bots=0&intro=0'):
    for k, n, want in (('foundry', 0, 'Sweatshop 1: more industry'), ('battery', 1, 'Cranky gun 2: fires on strangers')):
        pg.evaluate("([k,n])=>{const {me,w,S}=game; me.safe=1e9; w.rocks=[]; w.refill=1e9; const h=S.homeOf(w,me); h.build=k; h.levels[k]=n; h.stock=S.cost(h)}", [k, n])
        try: pg.wait_for_function("t => document.querySelector('#alert').innerText.includes(t)", arg=want, timeout=4000)
        except Exception: pass
        t = pg.inner_text('#alert'); ok(want in t and 'Crashpad 1' in t, f'{tag}: "{want}" is said ({t!r})')
done()
