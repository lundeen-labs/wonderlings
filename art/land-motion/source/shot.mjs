// node shot.mjs <land> <outdir> <t0> <dt> <n> [x y w h scale]
import chromium from '/home/user/br/node_modules/@sparticuz/chromium/build/index.js'; import {chromium as pw} from '/home/user/br/node_modules/playwright-core/index.mjs';
import http from 'http'; import fs from 'fs'; import path from 'path';
const [land,out,t0,dt,n,...v]=process.argv.slice(2); const root='/home/user/lm';
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return;}const x=path.extname(f);r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp'}[x]||'text/plain'});r.end(b);});}).listen(0);
const port=srv.address().port; const p=await chromium.executablePath();
const b=await pw.launch({executablePath:p,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const g=await b.newPage(); g.on('console',m=>console.log('page:',m.text())); g.on('pageerror',e=>console.log('ERR',e.message));
await g.goto(`http://127.0.0.1:${port}/test.html`); const [x,y,w,h,s]=v.length?v.map(Number):[0,0,1664,928,1];
fs.mkdirSync(out,{recursive:true});
await g.evaluate(async([land,x,y,w,h,s])=>{const c=document.getElementById('c');c.width=Math.round(w*s);c.height=Math.round(h*s);window.V=new LandView(c);await V.load(land,'out/');V.view=[x/1664,y/928,w/1664,h/928];},[land,x,y,w,h,s]);
const T=Date.now();
for(let i=0;i<+n;i++){const u=await g.evaluate(t=>{V.draw(t);return document.getElementById('c').toDataURL('image/jpeg',.93);},+t0+i*+dt);fs.writeFileSync(`${out}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64'));}
console.log(n,'frames',Date.now()-T,'ms'); await b.close(); srv.close();
