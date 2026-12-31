# RJ on the phone: "some of the buttons I couldn't press in the menu, it would just exit the menu". Every shop tile is tapped by touch at its centre and its four corners,
# in three states (no gems, 14 gems, everything affordable), after scrolling too: the shop stays open every time and every tap answers (a line inside the card).
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn, SIZES
SIZES['pt'] = dict(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
OPEN = "(()=>{const {me,w,S}=game; me.safe=1e9; me.hp=999; const h=S.baseOf(w,me); me.x=h.x; me.y=h.y; me.vx=me.vy=0; me.bank=%d; game.base.hide && game.base.hide(); game.base.show();})()"
for tag, pg in pages(['phone', 'pt'], query='seed=11&bots=0&intro=0&tut=0&rts=1', tray=False):
    for bank in (0, 14, 999):
        pg.evaluate(OPEN % bank); pg.wait_for_timeout(600)
        shown = pg.evaluate("getComputedStyle(document.getElementById('base')).display") != 'none'
        if not shown: ok(bank == 0, f'{tag} bank {bank}: the shop opens' if bank else f'{tag} bank 0: nothing to buy, a line instead of the shop'); continue
        ids = pg.evaluate("['build','ship'].flatMap(t => { game.hq.tab = t; game.hq.render(); return [...document.querySelectorAll('#base .tile')].map(e=>e.dataset.id) })"); n = len(ids); closed = []; silent = []
        for i in ids:
            sel = f"document.querySelector('#base .tile[data-id=\"{i}\"]')"
            if not pg.evaluate(f"!!{sel}"): pg.evaluate("game.hq.tab = game.hq.tab === 'ship' ? 'build' : 'ship'; game.hq.render()")   # it is in the other tab
            if not pg.evaluate(f"!!{sel}"): continue
            pg.evaluate(f"{sel}.scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(120)
            for dx, dy in ((.5, .5), (.1, .15), (.9, .15), (.1, .85), (.9, .85)):
                if not pg.evaluate(f"!!{sel}"): break
                pg.evaluate(f"{sel}.scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(80)
                r = pg.evaluate(f"(()=>{{const b={sel}.getBoundingClientRect(); return [b.x,b.y,b.width,b.height]}})()")   # measured again before every tap: buying changes the list
                x, y = r[0] + r[2] * dx, r[1] + r[3] * dy
                if not (0 <= x <= pg.viewport_size['width'] and 0 <= y <= pg.viewport_size['height']): continue
                pg.evaluate("document.getElementById('shopmsg') && (document.getElementById('shopmsg').textContent='')")
                pg.touchscreen.tap(x, y); pg.wait_for_timeout(420)   # (a second tap on the same tile within 400 ms is a double tap and buys nothing)
                if pg.evaluate("getComputedStyle(document.getElementById('base')).display") == 'none':
                    if not i.startswith('ship:') and i != 'yard': closed.append((i, dx, dy))   # buying a new hull closes the shop on purpose (the new ship flies in), and so does the first shipyard (the guard ship lifts off)
                    pg.evaluate(OPEN % bank); pg.wait_for_timeout(300); break
                if not pg.evaluate("(document.getElementById('shopmsg')||{}).textContent"): silent.append((i, dx, dy, pg.evaluate('([x,y])=>{const e=document.elementFromPoint(x,y);return e&&(e.tagName+"."+e.className+"#"+e.id)}', [x, y])))
        ok(not closed, f'{tag} bank {bank}: {n} tiles, every tap leaves the shop open {closed[:3]}')
        ok(not silent, f'{tag} bank {bank}: every tap answers in a line inside the card {silent[:3]}')
done()
