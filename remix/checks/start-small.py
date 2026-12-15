# the start screen (bots off) at the smallest phone sizes: everything fits, nothing scrolls, nothing overlaps, PLAY is on screen
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
J = """(()=>{const s=document.getElementById('start'), W=innerWidth, H=innerHeight, out={sh:s.scrollHeight-s.clientHeight, off:[], over:[]};
 const els=[...s.querySelectorAll('.title,.sub,.how>section,.how>p,#play,#online')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden');
 const R=els.map(e=>[e.id||e.className||e.tagName,e.getBoundingClientRect()]);
 for(const [n,r] of R){ if(r.top<-1||r.left<-1||r.bottom>H+1||r.right>W+1) out.off.push(n+':'+[r.left,r.top,r.right,r.bottom].map(Math.round)) }
 for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i][1],b=R[j][1]; if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1) out.over.push(R[i][0]+'x'+R[j][0])}
 const p=document.getElementById('play').getBoundingClientRect(); out.play=[p.height,p.bottom,H]; return out})()"""
for tag, pg in pages(['s740', 's667', 's568'], play=False):
    o = pg.evaluate(J)
    ok(o['sh'] <= 1, f"{tag}: start screen does not scroll (overflow {o['sh']})")
    ok(not o['off'], f"{tag}: all inside the screen {o['off']}")
    ok(not o['over'], f"{tag}: no overlaps {o['over']}")
    ok(o['play'][0] >= 40, f"{tag}: PLAY at least 40 px tall {o['play']}")
done()
