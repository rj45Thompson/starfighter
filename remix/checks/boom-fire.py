# an explosion is a fireball, not a flat orange button: its edge is ragged and its body is not one colour
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
M = """() => { const c = document.createElement('canvas'), S = 400; c.width = c.height = S; const g = c.getContext('2d', {willReadFrequently: true});
  const out = [];
  for (const [k, seed] of [[.25, 311.7], [.25, 1203.2], [.4, 77.4]]) {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S); game.burst(g, S / 2, S / 2, 40, k, seed);
    const d = g.getImageData(0, 0, S, S).data, lum = (x, y) => { const i = 4 * (Math.round(y) * S + Math.round(x)); return d[i] + d[i + 1] + d[i + 2]; };
    const edge = [], body = [];
    for (let a = 0; a < 72; a++) { let r = 2, last = 0, gap = 0; const cs = Math.cos(a * Math.PI / 36), sn = Math.sin(a * Math.PI / 36);
      for (; r < 195; r++) { if (lum(S / 2 + cs * r, S / 2 + sn * r) > 120) { last = r; gap = 0; } else if (++gap > 4) break; }
      edge.push(last); body.push(lum(S / 2 + cs * 22, S / 2 + sn * 22)); }
    const cv = (v) => { const m = v.reduce((a, b) => a + b) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) / (m || 1); };
    out.push({edge: cv(edge), body: cv(body), size: Math.max(...edge)}); }
  return out; }"""
for tag, pg in pages(['phone']):
    ok(pg.evaluate('typeof game.burst') == 'function', 'the page draws one burst on request')
    for o in pg.evaluate(M):
        ok(o['size'] > 30, f"there is an explosion {o}")
        ok(o['edge'] > .08, f"its edge is ragged {o}")
        ok(o['body'] > .02, f"its body is not one flat colour {o}")
done()
