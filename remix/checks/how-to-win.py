# the how-to says how to win, how you are knocked out, and what pays for a world
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone', 'desk'], play=False):
    t = pg.inner_text('#help').lower()
    ok('4 of the 7 worlds' in t and 'countdown' in t and 'the most after 14 minutes' in t, f'{tag}: the majority rule and how a long match ends')
    ok('last captain with a world' in t, f'{tag}: the last-captain rule')
    ok('lose every world and the next wreck puts you out' in t, f'{tag}: the knockout rule')
    ok('hover over a world to buy it with spare gems' in t, f'{tag}: which gems pay for a world')
    b = pg.evaluate("Math.max(...['help','play'].map(i=>document.getElementById(i).getBoundingClientRect().bottom))")
    ok(pg.is_visible('#play') and b <= pg.viewport_size['height'], f'{tag}: all of it and PLAY are on the screen ({b:.0f})')
done()
