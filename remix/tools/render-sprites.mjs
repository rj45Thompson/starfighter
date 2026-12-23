// Renders the top-down sprites (art/pc and art/phone) from the 3D models, nose up, transparent background.
// usage: node tools/render-sprites.mjs  (needs playwright-core and system Chrome; serves ../remix itself)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const root = path.resolve(import.meta.dirname, '..');
const mime = {'.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp'};
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': mime[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.once('listening', r));
// name: [glb, length in arena units, extra tilt about X in degrees (the station's ring axis is Z)]
const JOBS = {cinder: ['cinder', 40, 0], kite: ['kite', 42, 0], maul: ['maul', 56, 0], heron: ['heron', 62, 0], bastion: ['bastion', 78, 0], drone: ['guard', 25, 0], station: ['station', 50, -90]};
const SCALE = {pc: 2.4, phone: 1.3};
const only = process.argv.slice(2);
const b = await chromium.launch({channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']});
const p = await b.newPage({viewport: {width: 400, height: 400}});
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`).catch(() => {});
await p.setContent('<canvas id=c></canvas>');
await p.addScriptTag({type: 'module', content: `
import * as T from '/3d/lib/three.module.min.js'; import {GLTFLoader} from '/3d/lib/GLTFLoader.js'; import {MeshoptDecoder} from '/3d/lib/meshopt_decoder.module.js';
window.render = async (glb, lenUnits, tilt, pxPerUnit) => {
  const SS = 4, g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/3d/' + glb + '.glb'), m = g.scene;
  if (tilt) m.rotation.x = tilt * Math.PI / 180; m.updateMatrixWorld(true);
  let box = new T.Box3().setFromObject(m), size = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3());
  const k = lenUnits / (tilt ? Math.max(size.x, size.z) : size.z); m.scale.multiplyScalar(k); m.updateMatrixWorld(true);
  box = new T.Box3().setFromObject(m); size = box.getSize(new T.Vector3()); ctr = box.getCenter(new T.Vector3()); m.position.sub(ctr); m.updateMatrixWorld(true);
  const W = Math.ceil(size.x * pxPerUnit) + 2, H = Math.ceil(size.z * pxPerUnit) + 2;
  const c = document.getElementById('c'), r = new T.WebGLRenderer({canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true}); r.setSize(W * SS, H * SS, false); r.setClearColor(0, 0); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  const sc = new T.Scene(); sc.add(m); sc.add(new T.HemisphereLight(0xcfd8ff, 0x2a1a10, 1.3)); const key = new T.DirectionalLight(0xffe2b8, 3.0); key.position.set(-3, 10, -4); sc.add(key); const rim = new T.DirectionalLight(0x6fa0c0, 1.2); rim.position.set(4, 3, 5); sc.add(rim);
  const cam = new T.OrthographicCamera(-W / pxPerUnit / 2, W / pxPerUnit / 2, H / pxPerUnit / 2, -H / pxPerUnit / 2, .1, 400); cam.position.set(0, 100, 0); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0);
  r.render(sc, cam); const url = c.toDataURL('image/png'); r.dispose(); return {url, W, H};
};`});

// sheets: tumbling rocks (36 frames, 6 columns) and the spinning gem (12 frames in a row); name: [glb, frames, cols, frame px at pc scale 2.4, half-size in model units, camera tilt]
const SHEETS = {rock0: ['rock0_hi', 36, 6, 202, 1.06, 0], rock1: ['rock1_hi', 36, 6, 202, 1.06, 0], rock2: ['rock2_hi', 36, 6, 202, 1.06, 0], gem: ['gem', 12, 12, 41, 1.0, 0]};
await p.addScriptTag({type: 'module', content: `
import * as T from '/3d/lib/three.module.min.js'; import {GLTFLoader} from '/3d/lib/GLTFLoader.js'; import {MeshoptDecoder} from '/3d/lib/meshopt_decoder.module.js';
window.sheet = async (glb, frames, cols, fpx, half, tilt) => {
  const SS = 4, px = fpx * SS, g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/3d/' + glb + '.glb'), m = g.scene, holder = new T.Group(); holder.add(m); m.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(m), ctr = box.getCenter(new T.Vector3()); m.position.sub(ctr);
  const r = new T.WebGLRenderer({alpha: true, antialias: true, preserveDrawingBuffer: true}); r.setSize(px, px, false); r.setClearColor(0, 0); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.45;
  const sc = new T.Scene(); sc.add(holder); sc.add(new T.HemisphereLight(0xc8d4ff, 0x2a1c18, 1.9)); const key = new T.DirectionalLight(0xffe0b0, 4.6); key.position.set(-5, 8, -4); sc.add(key); const rim = new T.DirectionalLight(0x6fb0ff, 1.6); rim.position.set(5, 3, 5); sc.add(rim);
  const cam = new T.OrthographicCamera(-half, half, half, -half, .1, 100), t = tilt * Math.PI / 180; cam.position.set(0, 20 * Math.cos(t), 20 * Math.sin(t) * -1); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0);
  const rows = Math.ceil(frames / cols), out = document.createElement('canvas'); out.width = px * cols; out.height = px * rows; const o = out.getContext('2d'), axis = new T.Vector3(.35, .8, .5).normalize();
  for (let f = 0; f < frames; f++) { holder.quaternion.setFromAxisAngle(tilt ? new T.Vector3(0, 1, 0) : axis, f / frames * Math.PI * 2); r.render(sc, cam); o.drawImage(r.domElement, (f % cols) * px, Math.floor(f / cols) * px); }
  r.dispose(); return out.toDataURL('image/png');
};`});
await p.waitForFunction('window.render');
for (const [name, [glb, len, tilt]] of Object.entries(JOBS)) {
  if (only.length && !only.includes(name)) continue;
  for (const [set, ppu] of Object.entries(SCALE)) {
    const {url, W, H} = await p.evaluate(([g, l, t, s]) => window.render(g, l, t, s), [glb, len, tilt, ppu]);
    fs.mkdirSync(path.join(root, 'art', set), {recursive: true});
    fs.writeFileSync(path.join(root, 'art', set, name + '.4x.png'), Buffer.from(url.split(',')[1], 'base64')); console.log(set, name, W, H);   // 4x supersampled: tools/shrink-sprites.py brings them to W x H as webp
  }
}
for (const [name, a] of Object.entries(SHEETS)) {
  if (only.length && !only.includes(name)) continue;
  for (const [set, ppu] of Object.entries(SCALE)) {
    const fpx = Math.round(a[3] * ppu / 2.4), url = await p.evaluate(([g, f, c, px, h, t]) => window.sheet(g, f, c, px, h, t), [a[0], a[1], a[2], fpx, a[4], a[5]]);
    fs.writeFileSync(path.join(root, 'art', set, name + '.4x.png'), Buffer.from(url.split(',')[1], 'base64')); console.log(set, name, 'sheet', fpx);
  }
}
await b.close(); srv.close();
