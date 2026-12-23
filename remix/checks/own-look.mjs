// own name, ships, art, sounds and text: nothing copied, nothing borrowed from a file
import {readFileSync, existsSync} from 'node:fs';
import {newWorld, addBot, step, CLASSES, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const dir = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, dir), 'utf8');
const files = ['index.html', 'sim.js', 'sound.js'].filter((f) => existsSync(new URL(f, dir))), all = files.filter((f) => f !== 'sound.js').map(read).join('\n').replace(/ data-home="[^"]*"/, ''); // (the arcade's BACK address on the fit.js tag is ours) sound.js names the recorded clips in sound/, credited in CREDITS (own check: sound-recorded)
ok(files.includes('sound.js'), 'there are sounds of our own');
ok(/<title>Broke Astro Miner Simulator<\/title>/.test(read('index.html')), 'the game has its own name in the title');
const borrowed = all.match(/starblast|master of orion|orion|neuronality|egosoft|star ?fighter|asteroids\.io/gi);
ok(!borrowed, 'no other game is named in what ships' + (borrowed ? ': ' + [...new Set(borrowed)].join() : ''));
ok(!/\.(png|jpe?g|gif|webp|mp3|ogg|wav|glb|obj|woff2?)\b|https?:\/\//i.test(all), 'the page and rules name no asset files or outside links (pictures: art.js and art/, CC0, credited in ART.md)');
if (files.includes('sound.js')) {
  const {SOUNDS} = await import('../sound.js');
  const w = newWorld(9), heard = new Set(); for (let i = 0; i < 4; i++) addBot(w);
  for (let i = 0; i < 2200 / DT && !w.winner; i++) { step(w, {}); for (const e of w.events || []) heard.add(e.k); }
  const want = ['shot', 'break', 'gem', 'hurt', 'wreck', 'claim', 'built', 'learned', 'point', 'win'];
  ok(want.every((k) => heard.has(k)), 'a match raises its own events: ' + [...heard].join(', '));
  ok([...heard].every((k) => SOUNDS[k]) && new Set(Object.values(SOUNDS).map((s) => s.files.join())).size === Object.keys(SOUNDS).length, 'each has its own recorded clips');
}
ok(new Set(Object.values(CLASSES).map((c) => c.name)).size === Object.keys(CLASSES).length, 'ship names are ours and distinct');
process.exit(bad ? 1 : 0);
