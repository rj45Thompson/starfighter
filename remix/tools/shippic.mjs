// usage: node tools/shippic.mjs  (needs a browser turn) -> art/ship-block.png
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright-core');
const root=path.resolve(import.meta.dirname,'..','..');const mime={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.css':'text/css'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');
await new Promise(r=>srv.once('listening',r));
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:640,height:440}});
await p.goto(`http://127.0.0.1:${srv.address().port}/remix/tools/shippic.html`);await p.waitForFunction('window.done',null,{timeout:20000});
await p.locator('#c').screenshot({path:path.resolve(import.meta.dirname,'..','art','ship-block.png'),omitBackground:true});
await b.close();srv.close();console.log('ok');
