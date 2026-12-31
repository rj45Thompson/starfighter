// the pictures are all there in both sizes, small, licensed and credited, and no raw model ships
import {readFileSync, readdirSync, statSync, existsSync} from 'node:fs';
import {FILES, SHIPS, SCALE} from '../art.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const dir = new URL('../', import.meta.url);
const all = readdirSync(new URL('art/', dir), {recursive: true, withFileTypes: true}).filter((e) => e.isFile());
const bytes = all.reduce((n, e) => n + statSync(`${e.parentPath}/${e.name}`).size, 0);
ok(bytes < 4 * 1024 * 1024, `art/ is ${(bytes / 1048576).toFixed(2)} MB, under 4`);
ok(all.every((e) => e.name.endsWith('.webp') || e.name === 'SOURCES.txt'), 'only webp pictures in art/, no raw models');
for (const tag of Object.keys(SCALE)) {
  const gone = FILES.filter((f) => !existsSync(new URL(`art/${tag}/${f}.webp`, dir)));
  ok(!gone.length, `${tag}: all ${FILES.length} pictures present ${gone.join(' ')}`);
}
const md = readFileSync(new URL('ART.md', dir), 'utf8'), rows = md.split('\n').filter((l) => /^\|.*meshy\.ai\/posts\//.test(l));
ok(rows.length >= 9 && rows.every((l) => /CC0/.test(l)), `ART.md credits ${rows.length} CC0 models with page, author and CC0`);
ok((md.match(/Tripo Studio, asset/g) || []).length >= 7, 'ART.md names the 7 Tripo-made models (5 hulls, guard drone, station)');
const own = md.split('\n').filter((l) => /^\|.*Tripo Studio.*owner's account/.test(l) || /our own blocks/.test(l)); // models the owner generated, and our own block models
ok(FILES.every((f) => [...rows, ...own].some((l) => new RegExp('`' + f + '`').test(l))), 'every picture is traced to a model');
ok(SHIPS.length === 12, 'twelve ship classes');
process.exit(bad ? 1 : 0);
