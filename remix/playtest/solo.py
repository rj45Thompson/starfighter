# A long solo play-test as a phone player (844x390, touch): the bot flies, every tap goes through the real buttons.  python playtest/solo.py [seed] [shots-dir]
import sys, pathlib, json, tempfile; sys.path.insert(0, str(pathlib.Path(__file__).parent.parent / 'checks'))
from page import pages
seed = sys.argv[1] if len(sys.argv) > 1 else '5'; out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else tempfile.mkdtemp()); out.mkdir(exist_ok=True, parents=True)
SPEED = 3
FAST = "(()=>{const r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>f(t*%d));})()" % SPEED
DRIVE = """async () => {
  const src = (await (await fetch('./sim.js')).text()).replace('+s.id.slice(3) % 3 === 0', 'true').replace(/\\+s\.id\.slice\(3\)/g, '0'); const S = await import(URL.createObjectURL(new Blob([src], {type: 'text/javascript'}))); const g = window.game;
  window.__log = []; let lastCls = null, lastOwn = 0, lastDeaths = 0, lastNote = '';
  setInterval(() => {
    const w = g.w, me = g.me; if (!me || w.winner) return;
    const o = S.botInput(w, me); const keep = {turn: o.turn || 0, thrust: o.thrust || 0, fire: o.fire || 0, aim: undefined, spend: o.spend, evolve: o.evolve, build: o.build, rally: o.rally};
    g.inputs = keep;
    const t = (sel) => { const e = document.querySelector(sel); if (e) e.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true})); };
    if (o.spend) t(`#stats button[data-k="${o.spend}"]`);
    if (o.evolve) { const b = [...document.querySelectorAll('#tier button')]; if (b.length) b[0].dispatchEvent(new PointerEvent('pointerdown', {bubbles: true})); }
    if (o.build) { const id = o.build.split(':')[0]; const p = w.worlds.find(q => q.id == id); const i = w.worlds.filter(q => q.owner === me.id).indexOf(p); const c = document.querySelectorAll('#colonies button')[i]; if (c) c.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true})); }
    if (Math.floor(w.t) % 20 === 0 && g.__s !== Math.floor(w.t)) { g.__s = Math.floor(w.t); window.__log.push({t: g.__s, ev: ['state'], hp: Math.round(me.hp), sh: Math.round(me.shield), pts: me.points, bar: me.bar, cls: me.cls, stat: S.STATS.map(k => me.stat[k]).join(''), at: me.at, lives: me.lives, safe: +me.safe.toFixed(1), v: Math.round(Math.hypot(me.vx, me.vy)), o: o.turn?.toFixed(1)+'/'+o.thrust+'/'+o.fire}); }
    const own = w.worlds.filter(p => p.owner === me.id).length;
    const ev = []; if (me.cls !== lastCls) ev.push('class ' + me.cls); if (own !== lastOwn) ev.push('worlds ' + own); if (me.deaths !== lastDeaths) ev.push('wrecked #' + me.deaths);
    const note = document.getElementById('note').innerText; if (note && note !== lastNote) ev.push('note: ' + note.replace(/\\n/g, ' | ')); lastNote = note;
    lastCls = me.cls; lastOwn = own; lastDeaths = me.deaths;
    if (ev.length) window.__log.push({t: +w.t.toFixed(0), ev, hp: Math.round(me.hp), pts: me.points, bar: me.bar});
  }, 16);
}"""
for tag, pg in pages(['phone'], query=f'seed={seed}'):
    pg.add_init_script(FAST); pg.reload(); pg.wait_for_function('window.game', timeout=60000); pg.wait_for_timeout(500)
    pg.screenshot(path=str(out / 'start.png')); pg.click('#play'); pg.wait_for_timeout(300)
    pg.evaluate(DRIVE); shots = 0; seen = 0; last = -1
    while True:
        pg.wait_for_timeout(1500)
        st = pg.evaluate("({t:game.w.t, win:game.w.winner, why:game.w.why, me:game.me.id, end:document.getElementById('end').innerText})")
        log = pg.evaluate('window.__log'); 
        for e in log[seen:]:
            print(json.dumps(e)); seen += 1
            if shots < 14 and any(k in x for x in e['ev'] for k in ('class', 'wrecked', 'worlds')): pg.screenshot(path=str(out / f"{int(e['t']):04d}.png")); shots += 1
        if st['win'] or st['t'] > 1300: break
        if int(st['t']) // 200 != last: last = int(st['t']) // 200; pg.screenshot(path=str(out / f"t{int(st['t']):04d}.png"))
    pg.wait_for_timeout(1500); pg.screenshot(path=str(out / 'end.png'))
    print('END', st['t'], st['win'], st['why'], 'me=', st['me']); print(st['end'])
print('shots in', out)
