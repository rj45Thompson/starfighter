# the TAP FOR FULL SCREEN pill (fit.js) sits on nothing on the start screen: any first tap already asks for full screen
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
HIT = """() => { const p = document.getElementById('fsPrompt'); if (!p) return 'no pill'; if (!p.checkVisibility()) return [];
  const b = p.getBoundingClientRect(); return [...document.querySelectorAll('#start .title, #start .sub, #start .how header, #start .how p, #go button, #start .credit')].filter(e => {
  if (!e.checkVisibility()) return false; const r = document.createRange(); r.selectNodeContents(e);
  return [...r.getClientRects()].some(q => q.width && q.left < b.right && q.right > b.left && q.top < b.bottom && q.bottom > b.top) }).map(e => e.innerText.slice(0, 40)) }"""
for tag, pg in pages(['phone', 's740', 's568'], play=False):
    h = pg.evaluate(HIT); ok(h == [], f'{tag}: the pill is there and on no words of the start screen {h}')
done()
