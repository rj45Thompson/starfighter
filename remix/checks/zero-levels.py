# a world card never lists a building at level 0
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['desk']):
    pg.evaluate("(()=>{const {me,w}=game; me.safe=1e9; Object.assign(w.worlds[0],{owner:me.id,pop:3,build:'foundry',levels:{yard:0,battery:1}})})()"); pg.wait_for_selector('#colonies button:has-text("Overdraft")', timeout=20000); pg.wait_for_timeout(300)
    t = pg.inner_text('#colonies button:has-text("Overdraft")').replace('\n', ' ')
    ok('Cranky gun 1' in t and 'Dockyard 0' not in t, f'{tag}: {t}')
done()
