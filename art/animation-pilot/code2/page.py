"""Build the page that shows every animal's two loops."""
import json,os,shutil,glob
from PIL import Image,ImageSequence
P='/mnt/project-files/animation-pilot'; M=P+'/page2/m'
for i in ('atlas','beaker','luna'): # first test's loops, made smaller for the page
    s=f'{P}/{i}/{i}-loop-24fps.webp'; k=f'{i}-signature'
    if os.path.exists(f'{M}/{k}.json'): continue
    im=Image.open(s); fr=[];du=[]
    for f in ImageSequence.Iterator(im): fr.append(f.convert('RGBA')); du.append(f.info.get('duration',42))
    z=min(1,250/im.height,420/im.width); fr=[f.resize((round(im.width*z),round(im.height*z)),Image.LANCZOS) for f in fr]; fr[0].save(f'{M}/{k}.webp',save_all=True,append_images=fr[1:],duration=du,loop=0,quality=58,alpha_quality=60,method=4); fr[len(fr)//2].save(f'{M}/{k}-still.webp',quality=75); json.dump([*fr[0].size,round(sum(du)/1000,1)],open(f'{M}/{k}.json','w')); shutil.copy(s,f'{P}/{i}/{k}-loop-24fps.webp')
C=dict(nano=('#ffb38a','#6b2c4e'),jungle=('#a9dba0','#1d4a34'),reef=('#9fdcf0','#0f4560'),sky=('#c3d3fb','#2c3a75'),desert=('#fbd08a','#6a3d1c'),mountains=('#cfe6f7','#274868'),savanna=('#f3d574','#5c4413'),polar=('#d5d0f8','#3a2f66'),space=('#b3b0ee','#1d1b52'),waterfall=('#a6e3d8','#0f4f4d'),orchard=('#f9c2bb','#6a2530'),town=('#f3b9a0','#64301f'),grove=('#f8c3dc','#642a4c'),canyon=('#f0a883','#63291a'),wetlands=('#bcd7ae','#2f4a35'))
d=json.load(open('/home/claude/lundeen-labs/wonderlings/docs/product/chibi-spec.json')); d=d if isinstance(d,list) else d['lands']
D=[]; miss=[]
for L in d:
    A=[]
    for a in L['animals']:
        i=a['id']; q=[]
        for c in ('idle','signature'):
            f=f'{M}/{i}-{c}.json'
            if os.path.exists(f): q.append(json.load(open(f)))
            else: q.append(None); miss.append(i+'-'+c)
        A.append([i,a['name'],a['species'],a['signature_action']['name'],*q])
    D.append([L['land'],L['land_name'],A])
NB=[('sunny',2),('atlas',2),('beaker',1)]; al={a[0]:a for l in D for a in l[2]}; N0=[al[i] if n==2 else al[i][:5]+[None] for i,n in NB]
print('missing',miss,'animals',sum(len(x[2]) for x in D))
css='\n'.join(f'#{k}{{--g:light-dark({a},{b})}}' for k,(a,b) in C.items())
H='''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>All 67 animals moving</title>
<meta name="claude:search" content="A gallery of the 67 Wonderlings animals in finished chibi art, each playing two looping animations: an idle routine and a signature action. Grouped into 14 coloured bands, one per land, with links to jump between lands and a button that pauses everything. Also known as a sprite sheet preview or animation review page.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700&family=Nunito:wght@400;700&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#ffd84d,#2a2140);--ink:light-dark(#2b1a2e,#fff6e6);--dot:light-dark(#fff,#160f26)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:72px;scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 Nunito,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3{font-family:"Baloo 2",Nunito,sans-serif;line-height:1.08;margin:0;text-wrap:balance}
h1{font-size:clamp(36px,7vw,56px);font-weight:700}h2{font-size:clamp(28px,5vw,38px)}h3{font-size:22px}
.w{max-width:1240px;margin:auto;padding:0 16px}
header{padding:36px 0 0}header p{max-width:60ch;margin:12px 0 0;font-size:17px}
.hero{display:flex;align-items:flex-end;justify-content:center;gap:clamp(4px,2vw,24px);margin-top:24px}
.hero img{width:auto;height:auto;max-height:clamp(96px,19vw,220px);max-width:24%;object-fit:contain}
nav{position:sticky;top:0;z-index:5;background:var(--ink);color:var(--bg)}
nav .scroll{display:flex;gap:4px;overflow-x:auto;align-items:center}
nav a,nav button{flex:none;min-height:48px;padding:0 12px;display:flex;align-items:center;color:inherit;text-decoration:none;font:700 15px Nunito,sans-serif;white-space:nowrap}
nav a:hover{text-decoration:underline}nav button{background:var(--bg);color:var(--ink);border:0;border-radius:24px;min-height:44px;padding:0 18px;cursor:pointer;margin:4px 8px 4px 0}
:focus-visible{outline:3px solid #e0344f;outline-offset:2px}
section{background:var(--g);padding:40px 0 48px}
.top{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,540px),1fr));gap:36px 28px;margin-top:22px}
.c{display:grid;grid-template-columns:5fr 7fr;gap:4px 14px;align-items:end}
.c .n{grid-column:1/-1;display:flex;gap:8px;align-items:baseline;border-top:3px solid var(--ink);padding-top:8px}
figure{margin:0;display:flex;flex-direction:column;height:100%}
figure div{flex:1;display:flex;align-items:flex-end;justify-content:center;min-height:190px}
figure img{max-width:100%;max-height:250px;width:auto;height:auto;display:block;cursor:pointer}
figcaption{font-size:15px;padding-top:6px}figcaption b{display:block}
footer{padding:28px 0 48px}
@media(max-width:560px){.c{grid-template-columns:1fr}.c .n{order:0}figure div{min-height:0}figure:last-child{order:-0}}
'''+css+'''
</style></head><body>
<header><div class="w"><h1>67 animals, all moving</h1>
<p>Each animal has two loops: what it does while it waits, and its signature action. The first group has been repainted frame by frame in Nano Banana. The rest still show the earlier version.</p>
<div class="hero" id="hero"></div></div></header>
<nav aria-label="Lands"><div class="w scroll"><button id="pause" type="button" aria-pressed="false">Pause all</button><span id="links" style="display:contents"></span></div></nav>
<main id="main"></main>
<footer><div class="w"><p>Click or tap any animal to stop or start it on its own.</p></div></footer>
<script src="m/s1.js"></script><script src="m/s2.js"></script>
<script>
{
const D='''+json.dumps([['nano','Repainted in Nano Banana',N0]]+D,separators=(',',':'))+''';
const $=i=>document.getElementById(i);
const pic=(k,s,alt)=>`<img data-k="${k}" src="${S[k]}" width="${s[0]}" height="${s[1]}" alt="${alt}" loading="lazy" decoding="async">`;
$('links').innerHTML=D.map(([id,n])=>`<a href="#${id}">${n}</a>`).join('');
const all={};D.forEach(l=>l[2].forEach(a=>all[a[0]]=a));
$('hero').innerHTML=['leo','penny','atlas','inky','moss'].map(i=>pic(i+'-i',all[i][4],all[i][1]+' moving')).join('');
$('main').innerHTML=D.map(([id,n,A])=>`<section id="${id}"><div class="w"><div class="top"><h2>${n}</h2><span>${A.length} animals</span></div><div class="g">${A.map(([i,nm,sp,sig,a,b])=>`<article class="c"><div class="n"><h3>${nm}</h3><span>${sp}</span></div>${[['idle',a,'While waiting',a&&a[2]],['signature',b,sig,b&&b[2]]].map(([c,s,t,q])=>s?`<figure><div>${pic(i+'-'+c[0],s,nm+': '+t)}</div><figcaption><b>${t}</b>${q} seconds</figcaption></figure>`:'').join('')}</article>`).join('')}</div></div></section>`).join('');
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen=new Set(),own=new Map(),im=[...document.querySelectorAll('img[data-k]')];
const set=e=>{const on=seen.has(e)&&(own.has(e)?own.get(e):!paused),u=on?`m/${e.dataset.k}.webp`:S[e.dataset.k];if(e.getAttribute('src')!==u)e.src=u};
const lab=()=>{$('pause').textContent=paused?'Play all':'Pause all';$('pause').setAttribute('aria-pressed',paused)};
const io=new IntersectionObserver(L=>L.forEach(x=>{x.isIntersecting?seen.add(x.target):seen.delete(x.target);set(x.target)}),{rootMargin:'160px 0px'});
im.forEach(e=>{io.observe(e);e.addEventListener('click',()=>{own.set(e,!(own.has(e)?own.get(e):!paused));set(e)})});
$('pause').addEventListener('click',()=>{paused=!paused;own.clear();lab();im.forEach(set)});lab();
}
</script></body></html>'''
# short names, and the still pictures packed into two script files
import base64
O='/home/user/m'; shutil.rmtree(O,ignore_errors=True); os.makedirs(O); ids=[a[0] for l in D for a in l[2]]; tot=0
for i in ids:
    for c in ('idle','signature'): shutil.copy(f'{M}/{i}-{c}.webp',f'{O}/{i}-{c[0]}.webp'); tot+=os.path.getsize(f'{O}/{i}-{c[0]}.webp')
for n,part in (('s1',ids[:34]),('s2',ids[34:])): open(f'{O}/{n}.js','w').write('Object.assign(window.S??={},{\n'+',\n'.join(f'"{i}-{c[0]}":"data:image/webp;base64,'+base64.b64encode(open(f'{M}/{i}-{c}-still.webp','rb').read()).decode()+'"' for i in part for c in ('idle','signature'))+'\n});\n')
open(O+'/index.html','w').write(H); shutil.copy(O+'/index.html',P+'/page2/index.html'); print(len(H),tot//10**6,'MB',{n:os.path.getsize(f'{O}/{n}.js') for n in ('s1','s2')}); json.dump(ids,open('/tmp/w2/ids.json','w'))
