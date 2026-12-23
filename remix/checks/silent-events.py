# paying a world, an attack on your world and a rival's countdown are heard; a rival's claim and win do not sound like yours
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
# every recorded clip the page starts (not the music loop), by its length in samples, which is different for every clip
SPY = """(()=>{window.heard=[]; const s=AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start=function(...a){ if(!this.loop&&this.buffer) heard.push(this.buffer.length); return s.apply(this,a)}})()"""
# me alone and quiet; a second captain 't' far off; then one thing happens
SCENE = """(kind)=>{const {me,w,S}=game; w.t=Math.max(w.t,601); me.done8=1; w.rocks=[]; w.gems=[]; w.refill=1e9; w.winner=null; w.lead=null; w.alone=null; w.ships.length=1; const t=S.addShip(w,'t'); t.name='Tester';
 for(const p of w.worlds){p.owner=null; p.claim={}; p.levels={}; p.stock=0}
 const on=(s,p)=>{s.x=p.x;s.y=p.y;s.vx=s.vy=0}, [a,b]=w.worlds; me.bar=0; me.safe=1e9; t.safe=1e9; t.x=S.wrap(a.x+1100,S.W); t.y=a.y; me.x=S.wrap(a.x+600,S.W); me.y=a.y;
 if(kind==='pay'){on(me,a); me.bar=6}
 if(kind==='threat'){a.owner=me.id; a.pop=3; on(t,a); t.bar=3}
 if(kind==='countdown'){for(const p of w.worlds.slice(0,4)){p.owner='t';p.pop=3}}
 if(kind==='mine'){a.claim[me.id]=S.price(a)-1; on(me,a); me.bar=1}
 if(kind==='theirs'){a.claim.t=S.price(a)-1; on(t,a); t.bar=1}
 if(kind==='win'||kind==='defeat'){const id=kind==='win'?me.id:'t'; for(const p of w.worlds.slice(0,4)){p.owner=id;p.pop=3} w.lead={id,left:.2}}
 heard.length=0}"""
for tag, pg in pages(['desk']):
    pg.evaluate(SPY); pg.keyboard.press('z'); pg.wait_for_timeout(200)
    def listen(kind):  # paying starts a second after arriving
        pg.wait_for_timeout(300); pg.evaluate(SCENE, kind); pg.wait_for_timeout(1900); return pg.evaluate('heard.slice()')
    paid, threat, count = listen('pay'), listen('threat'), listen('countdown')
    ok(paid, f'paying gems into a world is heard ({len(paid)} clips)')
    ok(threat, f'a claim on your world is heard ({threat[:4]})')
    ok(count and count != threat, f"a rival's countdown is heard, and differs ({count[:4]})")
    mine, theirs = listen('mine'), listen('theirs')
    claim = list(mine)
    ok(theirs and claim and not set(theirs) & set(claim), f"a rival's claim {theirs[:4]} is not your jingle {claim[:4]}")
    win, lose = listen('win'), listen('defeat')
    ok(lose and win and set(lose) != set(win), f"a rival winning {lose[:5]} does not sound like your win {win[:5]}")
done()
