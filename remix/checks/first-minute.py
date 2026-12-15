# the start card explains the six upgrades, the empty start, the hunters, Cinder 1 / marks and what a wreck keeps; the first wreck says what was kept
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, play, drawn
for tag, pg in pages(['phone', 'desk'], play=False):
    t = pg.inner_text('#help').lower()
    ok(all(k in t for k in ('shield', 'energy', 'speed', 'turn', 'damage', 'fire rate')), f'{tag}: names the six upgrades')
    ok('start with a home world' in t, f'{tag}: says you start with a home world')
    ok('rivals want it' in t, f'{tag}: says rivals want it')
    ok('rustbucket 1' in t and 'mark' in t, f'{tag}: says what Rustbucket 1 and a mark are')
    ok('wreck' in t and 'cargo' in t and 'keeps' in t, f'{tag}: says what a wreck keeps')
    b = pg.evaluate("Math.max(...['help','play','online'].map(i=>document.getElementById(i).getBoundingClientRect().bottom))")
    ok(pg.is_visible('#play') and pg.is_visible('#online') and b <= pg.viewport_size['height'], f'{tag}: all of it and PLAY are on the screen ({b:.0f})')
    play(pg)
    pg.evaluate("(()=>{const {me,S}=game; me.safe=0; me.bar=5; S.hurt(game.w, me, 1e6, null)})()"); drawn(pg); drawn(pg)
    n = pg.inner_text('#note').lower()
    ok('cargo' in n and 'upgrades stay' in n, f'{tag}: a first-mark wreck says what was kept: {n!r}')
    pg.evaluate("(()=>{const {me,S}=game; me.hp=60; me.down=0; me.cls='heron'; me.safe=0; S.hurt(game.w, me, 1e6, null)})()"); drawn(pg); drawn(pg)
    n = pg.inner_text('#note').lower()
    ok('cargo' in n and 'upgrades stay' in n, f'{tag}: a bigger ship says it keeps its upgrades too: {n!r}')
done()
