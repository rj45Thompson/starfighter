# the arcade's BACK button (fit.js, top left) sits on nothing: not the game title, not a world or research card, not the line about your ship
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, SIZES, drawn
SIZES['pt'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
HIT = """sel => { const b = document.getElementById('fsBack').getBoundingClientRect(); return [...document.querySelectorAll(sel)].filter(e => {
  if (!e.checkVisibility() || !e.innerText.trim()) return false; const r = document.createRange(); r.selectNodeContents(e);
  const rs = e.matches('button') ? [e.getBoundingClientRect()] : [...r.getClientRects()];
  return rs.some(q => q.width && q.left < b.right && q.right > b.left && q.top < b.bottom && q.bottom > b.top) }).map(e => e.innerText.replace(/\\n/g, ' ').slice(0, 50)) }"""
for tag, pg in pages(['phone', 'pt', 'desk'], play=False):
    ok(pg.is_visible('#fsBack'), f'{tag}: the BACK button is there')
    h = pg.evaluate(HIT, '#start .title, #start .sub'); ok(not h, f'{tag}: not on the game title {h}')
    pg.click('#play'); drawn(pg)
    for n in (1, 5):
        pg.evaluate("""n => { const w = game.w, me = game.me; w.rocks = []; w.refill = 1e9; me.safe = 999;
          w.worlds.slice(0, n).forEach((p) => { p.owner = me.id; p.pop = 4; p.levels = {battery: 1, lab: 1}; p.build = 'yard'; }); }""", n)
        for _ in range(4): drawn(pg)
        ok(pg.evaluate("document.querySelectorAll('#colonies button').length") >= n, f'{tag}: {n} world cards up')
        h = pg.evaluate(HIT, '#colonies button, #tag, #clock'); ok(not h, f'{tag}, {n} worlds: not on a card {h}')
    pg.screenshot(path=f'C:/Users/r_jay/AppData/Local/Temp/claude/s/294370288184/scratchpad/back-{tag}.png')
    pg.click('#pause'); drawn(pg)
    ok(pg.is_visible('#fsBack'), f'{tag}: the BACK button is on the pause screen')
    h = pg.evaluate(HIT, '#menu .title'); ok(not h, f'{tag}: not on the pause title {h}')
done()
