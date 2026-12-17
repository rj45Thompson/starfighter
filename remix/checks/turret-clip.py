# RJ 12-17: "For miner in turret mode the turret clips": no part of the hull may reach up into the gun, on any ship, at any heading, turning or not
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, drawn
for tag, pg in pages(['phone', 'desk']):
    pg.click('#gun'); pg.wait_for_function('game.gun.on && game.cams.on()', timeout=90000); drawn(pg)
    pg.evaluate("""(async()=>{window.T = await import('/3d/lib/three.module.min.js');
      const f = game.cams.extra; game.cams.extra = (a) => { window.sc = a.scene; f(a); };
      window.turn = 0; let last = performance.now();
      window.pin = setInterval(() => { const n = performance.now(); game.me.a += turn * (n - last) / 1000; last = n; game.me.vx = game.me.vy = 0; game.me.hp = 999; game.gun.aim = 1; }, 8);
      window.look = () => {
        const size = game.v3.SIZE[game.me.cls], g = sc.children.filter(o => o.isGroup && o.visible && Math.hypot(o.position.x, o.position.z) < size * .2);
        const hull = g.find(o => Math.abs(o.scale.x - size) < .01), gun = g.find(o => Math.abs(o.scale.x - size * .46) < .01);
        if (!hull || !gun) return null;
        sc.updateMatrixWorld(true);
        const yaw = gun.rotation.y; gun.rotation.y = 0; gun.updateMatrixWorld(true);
        const b = new T.Box3().setFromObject(gun, true); gun.rotation.y = yaw; gun.updateMatrixWorld(true);
        const r = Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2, ray = new T.Raycaster(); let top = -1e9;
        for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { if (x * x + z * z > 25) continue;
          ray.set(new T.Vector3(x / 5 * r, 500, z / 5 * r), new T.Vector3(0, -1, 0));
          const hit = ray.intersectObject(hull, true)[0]; if (hit) top = Math.max(top, hit.point.y); }
        return {into: top - b.min.y, bank: Math.abs(hull.rotation.x), size};
      };})()""")
    for cls in ['cinder', 'kite', 'maul', 'heron', 'bastion']:
        pg.evaluate("""async (cls) => { const {me, w} = game; me.cls = cls; me.safe = 1e9; w.refill = 1e9; w.gems = []; w.rocks = [{x: (me.x + 1500) % 4000, y: me.y, r: 30, vx: 0, vy: 0, hp: 1e9}]; await game.v3.want(cls); }""", cls)
        worst, bank = -1e9, 0
        for turn in [0, 2.5]:
            pg.evaluate(f'turn = {turn}')
            for i in range(4):
                pg.wait_for_timeout(330); drawn(pg)
                m = pg.evaluate('look()')
                if not m: ok(False, f'{tag} {cls}: hull and turret are drawn'); break
                worst = max(worst, m['into']); bank = max(bank, m['bank'])
        ok(worst < .5, f'{tag} {cls}: the hull stays under the gun (deepest {worst:.1f} units)')
        ok(bank < .02, f'{tag} {cls}: the hull does not bank up into the gun while turning (bank {bank:.2f})')
done()
