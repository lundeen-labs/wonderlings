import chromium from '/home/user/br/node_modules/@sparticuz/chromium/build/index.js'; import {chromium as pw} from '/home/user/br/node_modules/playwright-core/index.mjs';
import http from 'http'; import fs from 'fs'; import path from 'path'; const root='/home/user/lm/site';
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0].replace(/\/$/,'/index.html')));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp'}[path.extname(f)]||'text/plain'});r.end(b);});}).listen(0);
const b=await pw.launch({executablePath:await chromium.executablePath(),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const hash=process.argv[2]||'';
await Promise.all([[1280,900,'d'],[390,844,'m']].map(async([w,h,n])=>{const g=await b.newPage({viewport:{width:w,height:h}});g.on('console',m=>console.log(n,m.text()));g.on('pageerror',e=>console.log(n,'ERR',e.message));
await g.goto(`http://127.0.0.1:${srv.address().port}/${hash}`,{waitUntil:'domcontentloaded'});await g.waitForFunction(()=>document.getElementById('msg').hidden,null,{timeout:25000});await g.click('#play');await g.waitForTimeout(300);await g.screenshot({path:`/home/user/w/p${n}${hash.slice(1)}.jpg`,type:'jpeg',quality:80});
console.log(n,await g.evaluate(()=>document.documentElement.scrollWidth+'/'+innerWidth));}));
await b.close();srv.close();
