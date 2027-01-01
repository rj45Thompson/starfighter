# RJ 12-17: "you probably get them by builing things on your planet like a RTS ... Build the engineering bay on the planet": the BUILD plate, the shop, and the bay standing on the planet
import sys, pathlib, page
from page import pages, ok, done, drawn
page.SIZES.update({'side': dict(viewport={'width': 915, 'height': 412}, has_touch=True, is_mobile=True), 'tall': dict(viewport={'width': 412, 'height': 915}, has_touch=True, is_mobile=True)})
for tag, pg in pages(['desk', 'side', 'tall', 's568'], query='seed=11&bots=0&intro=0&raids=0&rts=1', tray=False):
    pg.evaluate("window.safe = setInterval(() => { game.me.safe = 1e9; game.me.hp = game.S.stats(game.me).hullMax; game.w.rocks = []; game.w.refill = 1e9; game.inputs = {}; }, 30)")
    pg.wait_for_timeout(500); drawn(pg)
    r = pg.evaluate("""(()=>{const b=document.getElementById('build'); if(!b) return null; const r=b.getBoundingClientRect();return {w:r.width,h:r.height,top:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
      over:['mute','pause','view','gun','fire','laser','retreat','vitals','barrow'].filter(id=>{if(document.body.classList.contains('tray')&&['pause','fire','laser','vitals','barrow','build','stick','mute','view','gun','retreat'].includes(id))return false;const e=document.getElementById(id),q=e.getBoundingClientRect();return q.width&&getComputedStyle(e).display!='none'&&q.left<r.right-1&&r.left<q.right-1&&q.top<r.bottom-1&&r.top<q.bottom-1})}})()""")
    ok(bool(r) and r['top'] and r['h'] >= 44 and not r['over'], f'{tag}: a BUILD button, thumb-sized, on nothing else {r}')
    if not r: continue
    ok(pg.evaluate("getComputedStyle(document.getElementById('stats')).display === 'none'"), f'{tag}: the old free upgrade row is gone')
    pg.evaluate("game.me.bank = 30"); drawn(pg)
    pg.click('#build', force=True); drawn(pg)
    ok(pg.evaluate("game.base.open && getComputedStyle(document.getElementById('base')).display === 'flex'"), f'{tag}: it opens the shop')
    t0 = pg.evaluate('game.w.t'); pg.wait_for_timeout(500)
    ok(pg.evaluate('game.w.t') == t0, f'{tag}: the match waits while you shop')
    small = pg.evaluate("[...document.querySelectorAll('#base .tile')].filter(b => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44 || b.scrollWidth > b.clientWidth + 2 }).map(b => b.dataset.id)")
    ok(not small, f'{tag}: every tile is thumb-sized and its words fit {small}')
    ok(pg.evaluate("[...document.querySelectorAll('#base .tile')].map(b => b.dataset.id).join() === 'bay' && ![...document.querySelectorAll('#base .tab')].some(b => b.offsetWidth)"), f'{tag}: until the bay stands it is the only thing in the shop')
    pg.locator('#base .tile[data-id=bay]').click(); pg.wait_for_timeout(900); drawn(pg)
    ok(pg.evaluate("game.me.bank === 18 && game.S.homeOf(game.w, game.me).levels.bay === 1"), f'{tag}: tapping the bay builds it for 12 gems')
    sp = pg.locator('#base .tile[data-id="up:speed"]'); sp.click(); drawn(pg)
    ok(pg.evaluate("game.me.stat.speed === 1 && game.me.bank === 12"), f'{tag}: and now an upgrade can be bought')
    pg.locator('#basedone').click(); drawn(pg); drawn(pg)
    ok(pg.evaluate('!game.base.open'), f'{tag}: BACK returns to the match')
    ok(pg.evaluate("(game.base.drawn[game.S.homeOf(game.w, game.me).id] || {}).bay === 1"), f'{tag}: the bay is standing on the planet')
done()
