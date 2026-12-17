# RJ 12-16: "maybe you can just start off like a little intro": PLAY opens close on the 3D ship and pulls out into play, on either camera; a press skips it
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk'], query='seed=11&bots=0&intro=3', play=False):
    has = pg.evaluate("!!game.intro"); ok(has, f'{tag}: there is an opening shot')
    if not has: continue
    pg.wait_for_function('game.v3 && game.v3.loaded(game.me.cls)', timeout=90000)
    pg.click('#play'); drawn(pg); drawn(pg)
    ok(pg.evaluate("game.intro.running() && game.cams.on()"), f'{tag}: PLAY opens on the 3D ship')
    k = pg.evaluate("game.v3.project(game.me.x, game.me.y).k"); t0 = pg.evaluate("game.w.t")
    ok(pg.evaluate("['hud','mute','pause','colonies'].every(id => getComputedStyle(document.getElementById(id)).visibility === 'hidden')"), f'{tag}: nothing is over it')
    pg.wait_for_function('!game.intro.running()', timeout=30000)
    ok(pg.evaluate("game.w.t") < t0 + 1.5, f'{tag}: the match waited for it')
    pg.wait_for_timeout(900); drawn(pg)
    ok(pg.evaluate("!game.cams.on() && getComputedStyle(document.getElementById('c3')).display === 'none' && getComputedStyle(document.getElementById('hud')).visibility === 'visible'"), f'{tag}: it ends in play, on the top view')
    pg.evaluate("sessionStorage.clear()"); pg.reload(); pg.wait_for_function('window.game && game.v3 && game.v3.loaded(game.me.cls)', timeout=90000)
    pg.click('#play'); drawn(pg); pg.wait_for_timeout(600)
    ok(pg.evaluate("game.intro.running()"), f'{tag}: it is running again')
    pg.mouse.click(400, 250); drawn(pg)
    ok(pg.evaluate("!game.intro.running() && !document.body.classList.contains('intro')"), f'{tag}: one press skips it')
done()
