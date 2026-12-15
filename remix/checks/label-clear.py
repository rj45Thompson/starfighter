# a world's name and price are never drawn under the FIRE button or the stick (play-test: "Dunmere 28 gems" sat under FIRE)
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone']):
    for pos, name in (((730, 270), 'fire'), ((70, 270), 'stick')):
        pg.evaluate("""([sx, sy]) => { const {me, w, S} = game; const p = w.worlds[0]; Object.assign(p, {owner: null}); const [dx, dy] = S.delta(me.x, me.y, p.x, p.y);
          const z = Math.max(Math.max(.6, Math.min(1.1, innerHeight / 620, innerWidth / 600)), innerWidth / 1800, innerHeight / 1140); p.x = S.wrap(me.x + (sx - innerWidth / 2) / z, 2400); p.y = S.wrap(me.y + (sy - innerHeight / 2) / z, 2400); me.vx = me.vy = 0; }""", list(pos)); pg.evaluate("new Promise(r => setTimeout(r, 200))"); drawn = pg.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        l = pg.evaluate("game.labels[game.w.worlds[0].id]"); r = pg.evaluate("[document.getElementById('fire').getBoundingClientRect().top, document.getElementById('stick').getBoundingClientRect().top]")
        ok(l and l['y'] + l['line'] < min(r) + 5, f'{tag} {name}: label bottom {l and l["y"] + l["line"]} stays above the control top {min(r)}')
done()
