# the three loosest sound mappings, measured on the decoded clips in a real browser: a ship's shot is a short percussive tick (not a menu blip), a win is a short jingle
# (not a 4 s music track), a countdown tick is a low thump (most of its energy under 600 Hz, not a leather rustle)
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
JS = """async()=>{const {SOUNDS}=await import('./sound.js'), ac=new AudioContext(), out={};
 for(const k of ['shot','win','countdown']){ out[k]=[]; for(const f of SOUNDS[k].files){ const b=await ac.decodeAudioData(await (await fetch('sound/'+f)).arrayBuffer()), x=b.getChannelData(0), sr=b.sampleRate;
  let tot=0, low=0, y=0, pk=0; const a=1-Math.exp(-2*Math.PI*600/sr); for(const v of x) pk=Math.max(pk,Math.abs(v)); let last=0; x.forEach((v,i)=>{ if(Math.abs(v)>.02*pk) last=i; y+=a*(v-y); tot+=v*v; low+=y*y });
  out[k].push({f, d:last/sr, low:Math.sqrt(low/tot)}) } } return out}"""
for tag, pg in pages(['desk'], play=False):
    r = pg.evaluate(JS)
    s, w, c = r['shot'], r['win'], r['countdown']
    ok(len(s) >= 2 and all(x['d'] <= .4 for x in s) and not [x for x in s if x['f'].startswith('menu')], f'a shot is two or more short ticks of 0.4 s or less, no menu blip {[(x["f"], round(x["d"], 2)) for x in s]}')
    ok(len(w) == 1 and w[0]['d'] <= 1.5 and not w[0]['f'].startswith('music'), f'a win is one jingle of 1.5 s or less {[(x["f"], round(x["d"], 2)) for x in w]}')
    ok(c and all(x['low'] >= .6 and x['d'] <= .8 for x in c), f'a countdown tick is a short low thump (share under 600 Hz >= 0.6) {[(x["f"], round(x["d"], 2), round(x["low"], 2)) for x in c]}')
cr = open(pathlib.Path(__file__).parent.parent / 'CREDITS', encoding='utf8').read().splitlines()
src = [l for l in cr if c and l.startswith(c[0]['f'] + ' ')]
ok(src and 'Impact Sounds' in src[0], f'the countdown thump is a recorded impact, not a handled-leather rustle {src[:1]}')
done()
