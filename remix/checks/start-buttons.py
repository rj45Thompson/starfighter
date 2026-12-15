# on the start screen PLAY and PLAY ONLINE are the same size and stacked or side by side without crowding
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone', 'desk'], play=False):
    a, b = pg.eval_on_selector('#play', 'e=>{const r=e.getBoundingClientRect();return [r.width,r.height]}'), pg.eval_on_selector('#online', 'e=>{const r=e.getBoundingClientRect();return [r.width,r.height]}')
    ok(abs(a[0] - b[0]) < 2 and abs(a[1] - b[1]) < 2, f'{tag}: same size {a} {b}')
done()
