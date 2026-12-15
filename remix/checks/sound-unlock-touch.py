# review (sound code paths): WebKit lets a touch unlock audio on pointerup/touchend, not on a touch's pointerdown; the arena has no PLAY tap, so the first touch there could leave the page silent
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
SPY = """window.__res = 0; window.AudioContext = class { constructor(){ this.state='suspended'; this.currentTime=0; this.destination={}; }
 resume(){ window.__res++; return Promise.resolve() } suspend(){ return Promise.resolve() } createGain(){ return {gain:{setValueAtTime(){},linearRampToValueAtTime(){}}, connect(){}} }
 createDynamicsCompressor(){ return {threshold:{setValueAtTime(){}}, ratio:{setValueAtTime(){}}, connect(){}} } decodeAudioData(){ return Promise.reject(new Error('x')) } }; window.webkitAudioContext = undefined"""
for tag, pg in pages(['phone'], play=False):
    pg.add_init_script(SPY); pg.reload(); pg.wait_for_function('window.game', timeout=60000)
    pg.evaluate("dispatchEvent(new Event('pointerdown'))"); n = pg.evaluate('window.__res')
    pg.evaluate("dispatchEvent(new Event('pointerup'))"); m = pg.evaluate('window.__res')
    ok(n >= 1, f'{tag}: a touch start wakes the audio ({n})')
    ok(m > n, f'{tag}: the touch release tries to unlock it again ({n} -> {m})')
    pg.evaluate("dispatchEvent(new Event('touchend'))"); k = pg.evaluate('window.__res')
    ok(k > m, f'{tag}: so does touchend ({m} -> {k})')
done()
