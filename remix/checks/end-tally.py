# the end card tells wrecks you made and wrecks you suffered apart (play-test: "8 wrecks to your name" after being wrecked 12 times)
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone']):
    pg.evaluate("(()=>{const {me,w}=game; me.kills=2; me.deaths=5; w.winner='bot1'; w.why='time'})()"); pg.wait_for_timeout(800)
    t = pg.inner_text('#end'); print(t.replace('\n', ' | '))
    ok('wrecked 2 ' in t.lower() or '2 rivals' in t.lower(), f'{tag}: says you wrecked 2')
    ok('played. You' in t, f'{tag}: a sentence, not a comma splice')
    ok('5 time' in t, f'{tag}: says you were wrecked 5 times')
done()
