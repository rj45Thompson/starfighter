# a waiting upgrade point says what to do, and each upgrade says what it does; without points the buttons stay small
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
ABOUT = {'shield': 'soaks more', 'energy': 'more shots', 'speed': 'zoom', 'turn': 'less crashing', 'damage': 'hits harder', 'fire': 'shoots faster'}
for tag, pg in pages(['phone', 'desk']):
    ok(not pg.is_visible('#prompt') if pg.query_selector('#prompt') else True, f'{tag}: no prompt without a point')
    pg.evaluate("game.me.points=1"); pg.wait_for_timeout(300)
    t = pg.inner_text('#prompt').lower() if pg.query_selector('#prompt') and pg.is_visible('#prompt') else ''
    ok('upgrade' in t and ('tap' in t if tag == 'phone' else '1-6' in t), f'{tag}: the prompt says what to do: {t!r}')
    for k, words in ABOUT.items():
        b = pg.inner_text(f'#stats button[data-k={k}]').lower().replace('\n', ' '); ok(words in b, f'{tag}: {k} says what it does: {b!r}')
    cut = pg.evaluate("[...document.querySelectorAll('#stats button')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.dataset.k)")
    ok(not cut, f'{tag}: no button text is cut {cut}')
done()
