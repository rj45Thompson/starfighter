# fresh eyes on a computer: the colony and research cards said "tap" to somebody holding a mouse
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk'], query='seed=7'):
    want = 'click' if tag == 'desk' else 'tap'
    pg.wait_for_timeout(600); drawn(pg)
    t = pg.eval_on_selector_all('#colonies .tap', 'a => a.map(e => e.textContent)')
    ok(t and all(x == want for x in t), f'{tag}: the cards say {want} ({t})')
done()
