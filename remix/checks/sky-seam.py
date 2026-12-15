# the sky's tiles meet without a line, at both zooms and wherever the camera is
# (the faint haze itself ripples by up to 11 levels when scaled; the tile seam was 38 to 46)
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
# paint only the backdrop, as the page does, and look for a column or row that dips below its neighbours on both sides
LOOK = """async([ux,uy])=>{await game.art.load(); const z=Math.max(.6,Math.min(1.1,innerHeight/620)), c=document.createElement('canvas'); c.width=innerWidth; c.height=innerHeight;
 const g=c.getContext('2d',{willReadFrequently:true}); g.setTransform(z,0,0,z,0,0); g.fillStyle='#05060f'; g.fillRect(0,0,c.width/z,c.height/z); game.art.drawBackdrop(g,{ux,uy},c.width/z,c.height/z);
 const d=g.getImageData(0,0,c.width,c.height).data, worst=(n,m,at)=>{const v=Array.from({length:n},(_,i)=>{let s=0; for(let j=0;j<m;j++){const k=at(i,j); s+=d[k]+d[k+1]+d[k+2]} return s/m});
  let w=0; for(let i=3;i<n-3;i++) w=Math.max(w, Math.min(v[i-2],v[i+2])-v[i]); return w};
 return [worst(c.width,c.height,(x,y)=>(y*c.width+x)*4), worst(c.height,c.width,(y,x)=>(y*c.width+x)*4)]}"""
for tag, pg in pages(['phone', 'desk']):
    dips = [pg.evaluate(LOOK, [ux, uy]) for ux, uy in ((1200, 1200), (3333, 5000), (-777, 9100), (6100, 2500))]
    worst = max(max(d) for d in dips)
    ok(worst < 16, f'{tag}: no column or row is darker than both sides by more than {worst:.2f} levels')
done()
