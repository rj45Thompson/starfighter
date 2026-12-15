# a winner who has left the arena is still named, and nothing throws
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['desk']):
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.evaluate("(()=>{const {w}=game; w.winner='p9'; w.winnerName='Captain 9'; w.why='most'; w.lead={id:'p9',left:1}})()"); pg.wait_for_timeout(700)
    ok(not errs, f'{len(errs)} page errors {errs[:1]}')
    ok('captain 9' in pg.inner_text('#end').lower(), 'the end card names them: ' + pg.inner_text('#end').replace('\n', ' | '))
done()
