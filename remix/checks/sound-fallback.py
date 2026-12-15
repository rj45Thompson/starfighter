# every Ogg Opus clip has an MP3 copy that a real browser decodes (same length, not silent): what Safari before 18.4 plays instead
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done, ROOT
names = sorted(p.stem for p in pathlib.Path(ROOT, 'sound').glob('*.ogg'))
JS = """async (names)=>{const ac=new AudioContext(), out=[]; for(const n of names){ const g=async(e)=>{const b=await ac.decodeAudioData(await (await fetch('sound/'+n+e)).arrayBuffer()); let m=0; for(let c=0;c<b.numberOfChannels;c++) for(const v of b.getChannelData(c)) m=Math.max(m,Math.abs(v)); return {d:b.duration,m}};
 try{ const a=await g('.ogg'), b=await g('.mp3'); out.push({n,a:a.d,b:b.d,m:b.m,am:a.m}) }catch(e){ out.push({n,err:String(e)}) } } return out}"""
for tag, pg in pages(['desk'], play=False):
    r = pg.evaluate(JS, names)
    ok(len(r) > 20 and not [x for x in r if 'err' in x], f'{len(r)} clips decode as ogg and mp3 {[x for x in r if "err" in x][:2]}')
    short = [x['n'] for x in r if 'err' not in x and abs(x['a'] - x['b']) > .12]; ok(not short, f'mp3 length matches the ogg within 0.12 s {short}')
    quiet = [x['n'] for x in r if 'err' not in x and (x['m'] < .02 or x['m'] < .5 * x['am'])]; ok(not quiet, f'no mp3 is silent or much quieter than its ogg {quiet}')
done()
