# every screen on a phone on its side (and desktop): words big enough, buttons big enough, solid panels, on screen, the ship never covered
# usage: menus.py start|hud|cards|overlays
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn, SIZES
for n, w, h in (('p740', 740, 360), ('p932', 932, 430)): SIZES[n] = dict(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True)
PHONES = ('p740', 'phone', 'p932')
# every visible element holding words of its own inside the given roots, with its size
WORDS = """(roots)=>{const out=[]; for(const root of document.querySelectorAll(roots)) for(const e of [root,...root.querySelectorAll('*')]){
 if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!e.getClientRects().length) continue; const s=getComputedStyle(e); if(s.visibility==='hidden') continue;
 const g=document.createRange(); g.selectNodeContents(e); const r=g.getBoundingClientRect(); if(!r.width) continue;
 out.push({px:parseFloat(s.fontSize), t:e.textContent.trim().slice(0,18), l:r.left, top:r.top, r:r.right, b:r.bottom})} return out}"""
BOXES = """(sel)=>[...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect(), s=getComputedStyle(e);
 const a=(c)=>{const m=c.match(/[\\d.]+/g); return !m?0:m.length>3?+m[3]:1};
 const solid=a(s.backgroundColor)>=.9 || /gradient/.test(s.backgroundImage) && (s.backgroundImage.match(/rgba?\\([^)]*\\)/g)||[]).every(c=>a(c)>=.9);
 return {id:e.id||e.className||e.parentElement.id, l:r.left, t:r.top, r:r.right, b:r.bottom, h:r.height, solid, clip:e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1}})"""
def hit(a, b): return min(a['r'], b['r']) - max(a['l'], b['l']) > 1 and min(a['b'], b['b']) - max(a['t'], b['t']) > 1
def screen(pg, tag, what, roots, buttons, panels):
    W, H = pg.viewport_size['width'], pg.viewport_size['height']; need = 14 if tag in PHONES else 14
    words = pg.evaluate(WORDS, roots); small = [(w['t'], w['px']) for w in words if w['px'] < need - .01]
    ok(words and not small, f'{tag} {what}: every word is {need} px or more {small[:4]}')
    out = [w['t'] for w in words if w['l'] < -1 or w['top'] < -1 or w['r'] > W + 1 or w['b'] > H + 1]
    ok(not out, f'{tag} {what}: all words are on the screen {out[:4]}')
    bt = pg.evaluate(BOXES, buttons); low = [(b['id'], round(b['h'])) for b in bt if b['h'] < 39.5]
    ok(bt and not low, f'{tag} {what}: buttons are 40 px or more {low[:4]}')
    pile = [(a['id'], b['id']) for i, a in enumerate(bt) for b in bt[i + 1:] if hit(a, b)]
    cut = [b['id'] for b in bt if b['clip']]
    off = [(b['id'], round(b['l']), round(b['t']), round(b['r']), round(b['b'])) for b in bt if b['l'] < -1 or b['t'] < -1 or b['r'] > W + 1 or b['b'] > H + 1]
    ok(not pile and not cut and not off, f'{tag} {what}: no button is piled on another, cut or off screen {pile[:3]} {cut[:3]} {off[:3]}')
    pn = pg.evaluate(BOXES, panels); thin = [p['id'] for p in pn if not p['solid']]
    ok(pn and not thin, f'{tag} {what}: the panels are solid {thin[:4]}')
def ship_clear(pg, tag, what, sel):
    W, H = pg.viewport_size['width'], pg.viewport_size['height']; ship = {'l': W / 2 - 24, 't': H / 2 - 24, 'r': W / 2 + 24, 'b': H / 2 + 24}
    on = [b['id'] for b in pg.evaluate(BOXES, sel) if hit(b, ship)]
    ok(not on, f'{tag} {what}: nothing covers the ship {on[:4]}')
def crossed(pg, tag, what, sel):
    on = [(a['id'], b['id']) for a in pg.evaluate(BOXES, sel) for b in pg.evaluate(BOXES, '#colonies button, #mute, #pause, #fire') if hit(a, b)]
    ok(not on, f'{tag} {what}: no card or button is crossed by a message {on[:3]}')
EMPIRE = """(n)=>{const {me,w,S}=game; me.safe=1e9; w.rocks=[]; w.refill=1e9; me.founded=true; w.ships[1].founded=true; w.ships[1].safe=1e9; me.tech=['lodestone']; me.studying='lattice';
 w.worlds.forEach((p,i)=>{p.owner=i<n?me.id:null; p.pop=3; p.levels=i<n?{yard:1,lab:1,foundry:1}:{}; p.x=S.wrap(me.x+900+i*7,S.W); p.y=S.wrap(me.y+900,S.H)});
 w.drones=n?[{id:'d1',by:me.id,home:'w0',x:me.x+70,y:me.y,vx:0,vy:0,a:0,hp:22,cool:9}]:[]; }"""
HUD = '#tier button, #stats button, #vitals .meter, #barrow, #prompt, #ship, #mute, #pause, #clock .pill, #alert .pill, #note .pill, #colonies button'
which = sys.argv[1]
for tag in (*PHONES, 'desk'):
    for _, pg in pages([tag], 'seed=11&bots=2', play=which != 'start', tray=False):
        if which == 'start':
            ok(pg.is_visible('#start') and pg.is_visible('#play'), f'{tag}: a start screen with a PLAY button')
            if not pg.is_visible('#play'): continue
            screen(pg, tag, 'start', '#start', '#play', '#start, #help > section')
            ok('BROKE ASTRO MINER SIMULATOR' in pg.inner_text('#start h1').upper(), f'{tag}: it has the title')
            t = pg.evaluate('game.w.t'); pg.wait_for_timeout(600); ok(pg.evaluate('game.w.t') == t, f'{tag}: the match waits')
            ok(len(pg.inner_text('#help').split()) <= 120, f"{tag}: short ({len(pg.inner_text('#help').split())} words)")
            ok(pg.evaluate("[...document.querySelectorAll('#start img, #start .art')].filter(e=>e.tagName!=='IMG'||e.complete&&e.naturalWidth).length") >= 4, f'{tag}: with art')
            pg.click('#play'); pg.wait_for_function(f'game.w.t > {t + .3}', timeout=30000)
            ok(not pg.is_visible('#start') and not pg.is_visible('#help'), f'{tag}: PLAY starts it and the screen is gone')
        if which == 'hud':
            pg.evaluate(EMPIRE, 0); pg.evaluate("(()=>{const {me,w}=game; me.points=2; me.bar=4; w.lead={id:w.ships[1].id,left:80}; w.worlds.slice(0,4).forEach(p=>p.owner=w.ships[1].id)})()"); drawn(pg)
            screen(pg, tag, 'upgrade', '#hud, #mute, #pause, #clock', '#stats button, #mute, #pause', '#stats button, #vitals .meter, #barrow, #mute, #pause, #clock .pill')
            ship_clear(pg, tag, 'upgrade', HUD)
            pg.evaluate("(()=>{const {me,S}=game; me.points=0; for(const k of S.STATS) me.stat[k]=2})()"); drawn(pg)
            screen(pg, tag, 'refit', '#hud', '#tier button', '#tier button, #vitals .meter, #barrow')
            ship_clear(pg, tag, 'refit', HUD)
            pg.wait_for_function("[...document.querySelectorAll('#tier img')].every(e=>e.complete)", timeout=20000)
            ok(pg.evaluate("[...document.querySelectorAll('#tier img')].filter(e=>e.complete&&e.naturalWidth).length") == pg.evaluate("game.S.CLASSES[game.me.cls].next.length"), f'{tag}: each refit shows its ship')
            pg.evaluate("(()=>{const {me,w,S}=game; w.worlds[6].owner=me.id; me.safe=0; S.hurt(w,me,9999)})()"); drawn(pg); drawn(pg)
            screen(pg, tag, 'destroyed', '#note', '#mute, #pause, #tray, #pauseq', '#note .pill')
            pg.evaluate("(()=>{const {w,me}=game; w.worlds.slice(0,6).forEach(p=>Object.assign(p,{owner:me.id,pop:3}))})()"); drawn(pg); drawn(pg)
            crossed(pg, tag, 'destroyed', '#note .pill, #clock .pill')
        if which == 'cards':
            for n in (1, 3, 7):
                pg.evaluate(EMPIRE, n); pg.evaluate("(()=>{const {w}=game; const p=w.worlds[0]; p.claim={[w.ships[1].id]:7}; p.paid={[w.ships[1].id]:w.t}})()"); drawn(pg); drawn(pg)
                screen(pg, tag, f'{n} worlds', '#colonies, #alert, #clock', '#colonies button', '#colonies button, #alert .pill')
                ship_clear(pg, tag, f'{n} worlds', HUD); crossed(pg, tag, f'{n} worlds', '#clock .pill, #alert .pill')
                pics = pg.evaluate("[...document.querySelectorAll('#colonies button img')].filter(e=>e.complete&&e.naturalWidth).length")
                ok(pics >= n, f'{tag} {n} worlds: each world card has its portrait ({pics})')
                if tag in PHONES:
                    low = max(b['b'] for b in pg.evaluate(BOXES, '#colonies button')); left = max(b['r'] for b in pg.evaluate(BOXES, '#colonies button'))
                    top = pg.evaluate("document.getElementById('stick').getBoundingClientRect().top")
                    ok(low <= top + .5 and left <= pg.viewport_size['width'] / 2 - 40, f'{tag} {n} worlds: clear of the thumb and the middle (to {left:.0f} across, {low:.0f} of {top:.0f} down)')
        if which == 'overlays':
            pg.evaluate(EMPIRE, 3); drawn(pg); pg.evaluate("window.__trayHold = 1; if (document.body.classList.contains('touch')) document.body.classList.add('tray')"); pg.click('#pause'); drawn(pg)
            screen(pg, tag, 'pause', '#menu', '#menu button', '#menu, #menu .how > section')
            pg.click('#resume'); pg.evaluate("(()=>{const {w}=game, id=w.ships[1].id; w.t=Math.max(w.t,601); game.me.done8=1; w.worlds.slice(3).forEach(p=>p.owner=id); w.lead={id,left:.02}})()"); pg.wait_for_function('game.w.winner', timeout=30000); drawn(pg)
            screen(pg, tag, 'end', '#end', '#end button', '#end, #end .box')
            ok(pg.evaluate("[...document.querySelectorAll('#holds img')].filter(e=>e.complete&&e.naturalWidth).length") == 7, f'{tag} end: the seven worlds are shown with who holds them')
            ok('Vesk' in pg.inner_text('#end') or 'BOT' in pg.inner_text('#end'), f'{tag} end: and who won')
            pg.click('#end button:not(#keep)'); pg.wait_for_function('window.game && !game.w.winner && game.w.t > .2', timeout=30000); ok(not pg.is_visible('#start'), f'{tag} end: Play again goes straight back in')
done()
