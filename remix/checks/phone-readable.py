# on a phone every word is at least 10 px on screen and the buttons can be hit with a finger
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
SPY = """(()=>{const P=CanvasRenderingContext2D.prototype, main=document.getElementById('c'), f=P.fillText; window.spy=[];
 P.fillText=function(...a){ if(this.canvas===main) spy.push({text:a[0], px:parseFloat(/([\\d.]+)px/.exec(this.font)[1])*this.getTransform().a/(main.width/innerWidth)}); return f.apply(this,a)}})()"""
SCENE = """()=>{const {me,w,S}=game; me.safe=1e9; const t=S.addShip(w,'t'); Object.assign(t,{name:'Tester',x:S.wrap(me.x+200,S.W),y:me.y,safe:1e9});
 for(const p of w.worlds){p.owner=me.id;p.pop=3;p.levels={foundry:1,battery:1}} const far=w.worlds[1]; far.claim={t:3}; Object.assign(far,{x:S.wrap(me.x+900,S.W),y:S.wrap(me.y+500,S.H),paid:{t:w.t}});
 Object.assign(w.worlds[0],{owner:'t',x:S.wrap(me.x-220,S.W),y:me.y}); me.tech=['lodestone']; me.studying='lattice'; me.points=1; for(const k of S.STATS) me.stat[k]=S.cap(me);
 w.drones.push({id:'d1',by:me.id,home:'w2',x:me.x,y:me.y,vx:0,vy:0,a:0,hp:22,cool:1})}"""
SMALL = """()=>{const out=[]; for(const e of document.querySelectorAll('body *')){ if(e.tagName==='SCRIPT'||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())) continue;
 const s=getComputedStyle(e); if(!e.getClientRects().length||s.visibility==='hidden') continue; if(parseFloat(s.fontSize)>0&&parseFloat(s.fontSize)<10) out.push((e.id||e.parentElement.id||e.tagName)+' '+s.fontSize)} return [...new Set(out)]}"""
tall = lambda pg, sel: pg.evaluate(f"[...document.querySelectorAll('{sel}')].filter(e=>e.getClientRects().length).map(e=>Math.round(e.getBoundingClientRect().height))")
for tag, pg in pages(['phone']):
    pg.evaluate(SPY); pg.evaluate(SCENE); pg.wait_for_function("document.querySelectorAll('#colonies button').length >= 8 && document.querySelectorAll('#tier button').length === 2", timeout=20000)
    pg.evaluate('spy.length=0'); pg.wait_for_timeout(300)
    drawn = pg.evaluate('spy.slice()'); low = sorted({(c['text'], round(c['px'], 1)) for c in drawn if c['px'] < 9.99})
    import os
    ok(((True if os.environ.get('CAM') == 'b' else any(c['text'] == 'Tester' for c in drawn))) and not low, f'labels in the arena are 10 px or more {low[:4]}')
    small = pg.evaluate(SMALL); ok(not small, f'page words are 10 px or more {small[:6]}')
    pg.evaluate("document.body.classList.add('tray')")   # sound, camera, gunner and retreat live in the MORE tray on a phone
    for sel in ('#mute', '#pause', '#tray', '#stats button', '#tier button'):
        h = tall(pg, sel); ok(h and min(h) >= 40, f'{sel}: {min(h) if h else 0} px high')
    pg.evaluate("document.body.classList.remove('tray')")
    cards = tall(pg, '#colonies button'); ok(cards and min(cards) >= 22, f'cards: {min(cards)} px high, as much as nine can have above the stick')
    low = pg.evaluate("document.getElementById('colonies').getBoundingClientRect().bottom"); top = pg.evaluate("document.getElementById('stick').getBoundingClientRect().top")
    ok(low <= top, f'and they still end above the stick ({low:.0f} of {top:.0f})')
    pg.evaluate("window.__trayHold = 1; if (document.body.classList.contains('touch')) document.body.classList.add('tray')"); pg.click('#pause'); h = tall(pg, '#menu button'); ok(min(h) >= 40, f'menu buttons: {min(h)} px high')
done()
