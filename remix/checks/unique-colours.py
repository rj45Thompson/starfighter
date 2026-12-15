# every captain has a colour of its own, wherever yours is in the list
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['desk']):
    got = pg.evaluate("(()=>{const {w,S,me}=game; for(let i=0;i<3;i++)S.addBot(w); for(let i=2;i<=9;i++)S.addShip(w,'p'+i); w.ships.push(w.ships.shift()); return game.colour ? w.ships.map(s=>game.colour(s.id)) : []})()")
    ok(len(got) == 12 and len(set(got)) == 12, f'{len(set(got))} colours for {len(got)} captains')
done()
