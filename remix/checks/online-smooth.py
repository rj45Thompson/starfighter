# the shared arena draws motion at screen rate: while turning and thrusting, nearly every frame shows something new
import sys, pathlib, subprocess; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
srv = subprocess.Popen(['node', str(pathlib.Path(__file__).parent / 'online-srv.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
port = srv.stdout.readline().strip()
for tag, pg in pages(['desk']):
    pg.goto(f'http://127.0.0.1:{port}/?online=1'); pg.wait_for_function("window.game && game.me.id==='p1'", timeout=20000)
    pg.keyboard.down('d'); pg.keyboard.down('w'); pg.wait_for_timeout(600)
    seen = pg.evaluate("""new Promise((done)=>{const out=[]; const tick=(t)=>{out.push([game.me.x,game.me.y,game.me.a,t]); out.length<120?requestAnimationFrame(tick):done(out)}; requestAnimationFrame(tick)})""")
    pg.keyboard.up('d'); pg.keyboard.up('w')
    moved = [b for a, b in zip(seen, seen[1:]) if (a[0], a[1]) != (b[0], b[1])]; turned = [1 for a, b in zip(seen, seen[1:]) if a[2] != b[2]]
    # per sixtieth of a second: a loaded machine drops frames, and twice the wait rightly shows twice the turn
    jump = max(abs(b[2] - a[2]) / max(1, (b[3] - a[3]) * .06) for a, b in zip(seen, seen[1:]))
    ok(len(moved) >= 108 and len(turned) >= 108, f'of 119 frames the ship moved in {len(moved)} and turned in {len(turned)}')
    ok(jump < .13, f'the largest turn between frames is {jump:.3f} rad')
srv.stdin.close(); srv.wait(timeout=10)
done()
