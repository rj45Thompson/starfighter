# fresh eyes 3: scroll = a swipe down the colony cards changes no build (a tap still does); menu = the end card has a way back to PLAY ONLINE; blur = a solo match waits when the window loses focus
import sys, pathlib; here = pathlib.Path(__file__).parent; sys.path.insert(0, str(here)); import page; from page import pages, ok, done, drawn
case = sys.argv[1]
if case == 'scroll':
    page.SIZES['tall'] = dict(viewport={'width': 412, 'height': 800}, has_touch=True, is_mobile=True)
    for tag, pg in pages(['tall']):
        pg.evaluate("for (const p of game.w.worlds) p.owner = game.me.id"); pg.wait_for_timeout(700); drawn(pg)
        cdp = pg.context.new_cdp_session(pg)
        def touch(kind, x, y): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y}]})
        builds = "game.w.worlds.map(p => p.build).join() + '|' + game.me.studying"
        ok(pg.evaluate("colonies.scrollHeight > colonies.clientHeight + 20"), f'{tag}: with seven worlds the cards scroll')
        r = pg.evaluate("(() => { const r = colonies.getBoundingClientRect(); return [r.left + 60, r.bottom - 14] })()")
        before = pg.evaluate(builds)
        touch('touchStart', *r)
        for i in range(1, 13): touch('touchMove', r[0], r[1] - i * 9); pg.wait_for_timeout(40)
        touch('touchEnd', 0, 0); pg.wait_for_timeout(700)
        ok(pg.evaluate('colonies.scrollTop') > 20, f'{tag}: the swipe scrolls the cards')
        ok(pg.evaluate(builds) == before, f'{tag}: the swipe changes no build or research')
        pg.evaluate('colonies.scrollTop = 0'); pg.wait_for_timeout(500)
        p = pg.evaluate("(() => { const b = [...colonies.children].find(b => b.querySelector('.tap') && !b.classList.contains('wide')), r = b.getBoundingClientRect(); return [r.left + 60, r.top + 20] })()")
        before = pg.evaluate(builds)
        touch('touchStart', *p); pg.wait_for_timeout(80); touch('touchEnd', 0, 0); pg.wait_for_timeout(700)
        ok(pg.evaluate(builds) != before, f'{tag}: a tap on a card still changes what it builds')
elif case == 'menu':
    for tag, pg in pages(['phone', 'desk']):
        pg.evaluate("game.me.out = true"); pg.wait_for_timeout(600); drawn(pg)
        ok(pg.is_visible('#end'), f'{tag}: the end card is up')
        has = pg.is_visible('#end #home'); ok(has, f'{tag}: the end card has a Main menu button')
        if has:
            box = pg.locator('#end #home').bounding_box(); vh = pg.viewport_size['height']
            ok(box['height'] >= 40 and box['y'] + box['height'] <= vh, f'{tag}: it is finger sized and on the screen {box}')
            pg.screenshot(path=str(here.parent / f'_end-{tag}.png'))
            with pg.expect_navigation(): pg.click('#end #home')
            pg.wait_for_function('window.game', timeout=30000); pg.wait_for_timeout(500)
            ok(pg.is_visible('#start') and pg.is_visible('#online'), f'{tag}: it leads to the start screen, PLAY ONLINE included')
else:
    for tag, pg in pages(['desk']):
        pg.evaluate("dispatchEvent(new Event('blur'))"); drawn(pg)
        a = pg.evaluate('game.w.t'); pg.wait_for_timeout(600); b = pg.evaluate('game.w.t')
        ok(pg.is_visible('#menu') and a == b, f'{tag}: with the window unfocused the match waits in the menu (clock {a:.2f} -> {b:.2f})')
done()
