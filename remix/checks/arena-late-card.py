# someone who joins the arena while the end screen is up is not told they lost a match they never played
from page import pages, ok, done, drawn
for tag, pg in pages(['phone']):
    end = lambda: pg.evaluate("document.getElementById('end').innerText.toLowerCase()")
    pg.evaluate("""async () => { const S = await import('./sim.js'); const w = game.w; S.addShip(w, 'x').name = 'Captain 1'; w.winner = 'x'; w.why = 'most'; window.__late = S.addShip(w, 'late'); }""")
    ok(pg.evaluate('!!__late.late'), 'a ship added after the match is won is marked late')
    drawn(pg)
    t = end()
    ok('captain 1 wins' in t and 'you wrecked' in t, 'a captain who played gets the usual card')
    pg.evaluate('game.me.late = true'); drawn(pg)
    t = end()
    ok('arrived for the credits' in t, 'the late arrival is told so: ' + t[:120])
    ok('captain 1 won before you got here' in t, 'and who won')
    ok('you wrecked' not in t and 'keep the rock' not in t, 'no tally or loss line for a match not played')
done()
