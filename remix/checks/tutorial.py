# RJ 12-17: "Dis ftue tutorial and explain the gameplay redo again": a new player is walked through the game by doing it, one line at a time; SKIP ends it, MENU replays it
import sys, pathlib, page
from page import pages, ok, done, drawn, play
page.SIZES.update({'side': dict(viewport={'width': 915, 'height': 412}, has_touch=True, is_mobile=True), 'tall': dict(viewport={'width': 412, 'height': 915}, has_touch=True, is_mobile=True)})
line = "document.querySelector('#tut b') ? document.querySelector('#tut b').textContent : ''"
def at(pg, n):
    try: pg.wait_for_function(f'game.tut.on && game.tut.at === {n}', timeout=40000); return True
    except Exception: return False
for tag, pg in pages(['side', 'tall', 'desk'], query='seed=11&bots=0&intro=0&rts=1&tut=1', seen=False):
    pg.evaluate("""window.hold = null; window.pin = setInterval(() => { const {me, w, S} = game; me.safe = 1e9; me.hp = 999; w.rocks = []; w.refill = 1e9; game.inputs = {}; const p = S.baseOf(w, me);
        if (hold === 'home') { me.x = p.x; me.y = p.y; me.vx = me.vy = 0 } if (hold === 'away') { me.x = (p.x + 1000) % 2400; me.y = (p.y + 500) % 2400; me.vx = me.vy = 0 } }, 20); hold = 'away'""")
    drawn(pg); drawn(pg)
    ok(pg.evaluate('game.tut.on') and 'rock' in pg.evaluate(line), f'{tag}: a new run starts with one line: shoot a rock')
    r = pg.evaluate("""(()=>{const t=document.getElementById('adv').getBoundingClientRect();
      const hit=id=>{const e=document.getElementById(id),q=e.getBoundingClientRect();return q.width&&getComputedStyle(e).display!='none'&&q.left<t.right-1&&t.left<q.right-1&&q.top<t.bottom-1&&t.top<q.bottom-1};
      return {in:t.width>0&&t.left>=0&&t.right<=innerWidth, over:['pause','fire','laser','build','vitals','barrow','stick'].filter(hit), text:document.getElementById('advt').textContent, n:document.getElementById('advn').textContent}})()""")
    ok(r['in'] and not r['over'] and 'rock' in r['text'].lower() and r['n'] == '0/8', f'{tag}: the slim bottom line is on the screen, on no control, saying how far you are and the next thing {r}')
    pg.wait_for_timeout(1500)
    ok(pg.evaluate('game.tut.at') == 0, f'{tag}: it waits until you have done it')
    pg.evaluate("game.tut.m.broke = true"); ok(at(pg, 1) and 'gems' in pg.evaluate(line), f'{tag}: rock broken: now grab gems')
    pg.evaluate("game.me.bar = 12"); ok(at(pg, 2) and 'home' in pg.evaluate(line), f'{tag}: gems held: now fly them home')
    pg.evaluate("hold = 'home'"); ok(at(pg, 3), f'{tag}: gems banked: now BUILD')
    drawn(pg)
    ok(pg.evaluate("document.getElementById('build').classList.contains('tutpoint')"), f'{tag}: and the BUILD button flashes')
    pg.click('#build', force=True); drawn(pg); drawn(pg)
    ok('Engineering Bay' in pg.evaluate(line), f'{tag}: in the shop it says which one')
    pg.locator('#base .tile[data-id=bay]').click(); ok(at(pg, 4), f'{tag}: bay built: now buy an upgrade')
    drawn(pg)
    if not pg.evaluate('game.base.open'): pg.click('#build', force=True); drawn(pg)
    pg.wait_for_timeout(900); t = pg.locator('#base .tile[data-id="up:speed"]'); ok(t.count() == 1, f'{tag}: the ship\'s upgrades came forward by themselves')
    if not t.count(): pg.locator('.tab[data-tab=ship]').click()
    t.click()
    ok(at(pg, 5), f'{tag}: upgrade bought: now rent day')
    pg.evaluate("game.base.hide()")
    try: pg.wait_for_function('game.w.rent && game.w.rent.live > 0', timeout=40000); came = True
    except Exception: came = False
    ok(came, f'{tag}: and the repo men really come')
    pg.evaluate("for (const d of game.w.drones) if (d.repo) d.hp = 0"); ok(at(pg, 6) and 'away' in pg.evaluate(line), f'{tag}: seen off: now fly away from the planet')
    pg.evaluate("hold = 'away'"); pg.wait_for_timeout(700); drawn(pg)
    way = 'retreat' if tag == 'desk' else 'build'   # on a phone the button that flies you home is the house (BUILD, away from home); RETREAT stands beside it only with a mouse
    ok(('house button' if way == 'build' else 'to retreat') in pg.evaluate(line), f'{tag}: out there it names the button that flies you home ({pg.evaluate(line)})')
    ok(pg.is_visible('#' + way) and pg.evaluate(f"document.getElementById('{way}').classList.contains('tutpoint')"), f'{tag}: that button is on the screen and flashes')
    pg.click('#' + way, force=True); ok(at(pg, 7) and 'gun' in pg.evaluate(line), f'{tag}: retreating: now use the gun')
    pg.evaluate("game.tut.m.gunfire = 1"); ok(at(pg, 8) and '4 planets' in pg.evaluate(line), f'{tag}: and it ends on how to win')
    try: pg.wait_for_function('!game.tut.on', timeout=30000)
    except Exception: pass
    ok(pg.evaluate("!game.tut.on && localStorage.emberTut === '1' && getComputedStyle(document.getElementById('tut')).display === 'none'"), f'{tag}: then it is gone')
    # replay from the menu, and skip it
    pg.evaluate("game.retreat.end(); game.gun.leave()")
    pg.click('#pause', force=True); drawn(pg)
    ok(pg.is_visible('#teach'), f'{tag}: MENU has a Tutorial button')
    with pg.expect_navigation(): pg.click('#teach')
    pg.wait_for_function('window.game && game.tut && game.tut.on', timeout=60000)
    ok(pg.evaluate('game.tut.at') == 0, f'{tag}: it plays again from the start')
    drawn(pg); pg.evaluate('game.tut.end()'); drawn(pg)
    ok(pg.evaluate("!game.tut.on && getComputedStyle(document.getElementById('tut')).display === 'none'"), f'{tag}: and ending it works (the SKIP card is gone; the bottom line stays)')
done()
