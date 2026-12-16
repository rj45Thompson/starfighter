# fresh eyes: a win with 4 of the 7 worlds was announced as "You own everything now"
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone'], query='seed=7'):
    for mine, want in ((4, 'You own most of it now. You are still broke.'), (7, 'You own everything now. You are still broke.'), (2, 'You win. You are still broke.')):
        pg.evaluate("n => {const {w}=game; w.worlds.forEach((p,i) => p.owner = i < n ? 'me' : null); w.winner='me'; w.why = n > 3 ? 'most' : 'last'}", mine); pg.wait_for_timeout(700); drawn(pg)
        t = pg.locator('#end b').text_content(); ok(t == want, f'{tag}: holding {mine} of 7 reads {want!r} ({t!r})')
done()
