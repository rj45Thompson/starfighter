# review (412x800): the hint pill ("Left thumb flies...") was drawn over the research and world cards at the top left; it now sits below them
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import page
from page import pages, ok, done, play, drawn
page.SIZES['port'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
for tag, pg in pages(['port', 'phone'], query='seed=5&intro=0', play=False):
    play(pg); pg.wait_for_timeout(800); drawn(pg)
    r = pg.evaluate("""(() => { const n = document.getElementById('note').firstElementChild || document.getElementById('note'), a = n.getBoundingClientRect(), hit = [];
      for (const c of document.getElementById('colonies').children) { const b = c.getBoundingClientRect(); if (a.width && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) hit.push(c.innerText.slice(0, 14)); }
      return {hit, text: n.innerText, cards: document.getElementById('colonies').children.length}; })()""")
    ok(r['text'] and r['cards'] >= 1, f'{tag}: hint and cards both showing ({r["text"][:20]!r}, {r["cards"]} cards)')
    ok(not r['hit'], f'{tag}: hint pill overlaps no card {r["hit"]}')
done()
