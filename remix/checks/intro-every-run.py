# RJ 12-17: "the cinematic intro seemed gone": it opens every run - the first PLAY even when the ship is still downloading, Play again and Restart - and a tap skips it
import sys, pathlib, time, page
from page import pages, ok, done, drawn, play
cine = "document.body.classList.contains('intro') && game.intro.at !== null"
def runs(pg, what, tag):
    try: pg.wait_for_function(cine, timeout=20000); good = True
    except Exception: good = False
    ok(good, f'{tag}: the cinematic plays {what}')
    if not good: return
    pg.wait_for_timeout(600)
    if tag == 'phone': pg.evaluate("window.dispatchEvent(new PointerEvent('pointerdown', {pointerType: 'touch', bubbles: true}))")
    else: pg.mouse.click(400, 300)
    drawn(pg); drawn(pg)
    ok(pg.evaluate('!game.intro.running()'), f'{tag}: and a tap skips it')
for tag, pg in pages(['phone', 'desk'], query='seed=11&bots=0&intro=3', play=False):
    def slow(route): time.sleep(.9); route.continue_()
    cdp = pg.context.new_cdp_session(pg)
    cdp.send('Network.enable'); cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 400, 'downloadThroughput': 700000, 'uploadThroughput': 700000})
    pg.reload(); pg.wait_for_function('window.game', timeout=60000); play(pg)
    runs(pg, 'on the first PLAY, pressed before the ship has downloaded', tag)
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 0, 'downloadThroughput': -1, 'uploadThroughput': -1})
    pg.wait_for_timeout(1500)
    pg.evaluate("sessionStorage.emberGo = '1'"); pg.reload(); pg.wait_for_function('window.game', timeout=60000)
    runs(pg, 'after Play again / Restart', tag)
done()
