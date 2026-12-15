# when there is not enough energy for a volley, FIRE and the energy bar say so, and stop when there is
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
LOOK = "(()=>{const s=(id)=>getComputedStyle(document.getElementById(id)); return {fire:+s('fire').opacity, bar:s('energy').borderTopColor, text:document.getElementById('energy').textContent}})()"
for tag, pg in pages(['phone', 'desk']):
    pg.evaluate("(()=>{const {me,w}=game; w.rocks=[]; w.refill=1e9; me.safe=1e9})()"); drawn(pg); full = pg.evaluate(LOOK)
    pg.evaluate("game.me.energy=1"); drawn(pg); dry = pg.evaluate(LOOK)
    ok(dry['bar'] != full['bar'] and 'LOW' in dry['text'], f"{tag}: the energy bar is marked ({dry['text']})")
    if tag == 'phone': ok(dry['fire'] < full['fire'] * .7, f"{tag}: FIRE dims ({dry['fire']})")
    pg.evaluate("game.me.energy=50"); drawn(pg); back = pg.evaluate(LOOK)
    ok(back == {**full, 'text': back['text']} and 'LOW' not in back['text'], f'{tag}: with enough for a volley both are as before')
done()
