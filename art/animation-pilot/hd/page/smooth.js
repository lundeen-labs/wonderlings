let Actor;
{
const {D,B,L,A,I,G={}}=SM,$=i=>document.getElementById(i),cache={},FPS=30;
const load=(dir,j)=>cache[dir+j[0]]??=new Promise((r,x)=>{const i=new Image();i.onload=()=>i.decode().then(()=>r(i),()=>r(i));i.onerror=x;i.src='s/'+dir+'/'+j[0]});
const actors=new Set();
Actor=class{
 constructor(btn,dir,M,rest,k=1,light=0){this.k=k;this.light=light;this.c=btn.querySelector('canvas');this.g=this.c.getContext('2d');this.dir=dir;this.M=M;this.rest=rest;this.t0=0;this.cur=null;this.on=false;this.slow=1;this.size();new ResizeObserver(()=>{this.size();this.last=-1}).observe(btn);
  new IntersectionObserver(e=>{this.on=e[0].isIntersecting;if(this.light&&!this.on){for(const j of Object.values(M))delete cache[dir+j[0]];this.i=this.j=this.cur=null;this.busy=false}if(this.on&&!this.cur)this.play(rest)}, {rootMargin:'200px'}).observe(btn);actors.add(this)}
 size(){const r=Math.min(3,devicePixelRatio||1),w=this.c.clientWidth||300;this.c.width=this.c.height=Math.round(w*r)}
 async play(m,then){const j=this.M[m];if(!j)return;const k=this.want=Symbol();const i=await load(this.dir,j).catch(()=>null);if(!i||this.want!==k)return;this.cur=m;this.j=j;this.i=i;this.t0=performance.now();this.last=-1;this.then=then;this.fix=null}
 draw(n){if(n===this.last)return;this.last=n;const [,c,w,h,x,y]=this.j,s=this.c.width/(this.dir=='before'?470:752.7*this.k),g=this.g;g.clearRect(0,0,this.c.width,this.c.height);g.imageSmoothingQuality='high';g.drawImage(this.i,n%c*w,Math.floor(n/c)*h,w,h,this.c.width/2+x*s,this.c.height*.93+y*s,w*s,h*s)}
 step(t){if(!this.on||!this.j)return;const p=this.j[6];if(this.fix!=null){this.draw(this.fix);return}
  let f=Math.floor((t-this.t0)/1000*FPS/this.slow);if(f>=p.length){if(this.j[7]||this.hold){if(this.cur=='breathe'&&this.M.blink&&this.eye!==0&&!this.busy&&Math.random()<.75){this.play('blink');return}f%=p.length;if(!this.j[7]&&this.hold){this.t0=t;f=0}}else{f=p.length-1;if(this.then){const q=this.then;this.then=null;q()}else if(this.cur!==this.rest)this.play(this.rest)}}
  this.draw(p[f])}
};
(function loop(t){for(const a of actors)a.step(t);requestAnimationFrame(loop)})(performance.now());
const ids=Object.keys(D);$('smn').textContent=ids.length==1&&Object.keys(D[ids[0]]).length<20?'Beaker is the first, not finished yet':ids.length+(ids.length==1?' animal so far':' animals so far');
if(D.beaker){
 const M={...D.beaker},a=new Actor($('b0'),'before',B,'tap'),b=new Actor($('b1'),'beaker',M,'tap');let m='tap',slow=1;
 const go=()=>{a.slow=b.slow=slow;let n=0;const next=()=>{if(++n==2)setTimeout(go,500)};a.play(m,next);b.play(m,next);$('t0').textContent=B[m][8]+' pictures';$('t1').textContent=M[m][8]+' pictures';$('bach').innerHTML=Object.keys(B).filter(k=>M[k]).map(k=>`<button type="button" data-m="${k}" aria-pressed="${k==m}">${{tap:'You tap it',jump:'Jump',welcome:'Hello'}[k]}</button>`).join('')+`<button type="button" data-s aria-pressed="${slow>1}">Slow motion</button>`};
 $('bach').onclick=e=>{const t=e.target.closest('button');if(!t)return;if('s' in t.dataset)slow=slow>1?1:4;else m=t.dataset.m;go()};$('b0').onclick=$('b1').onclick=go;a.rest=b.rest=null;
 new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();a.on=b.on=true;go()}},{rootMargin:'300px'}).observe($('b0'));
}
$('pal').innerHTML=ids.map(i=>`<article><div class="n"><h3>${I[i][0]}</h3><span>${I[i][1]}</span></div><button class="st" id="p-${i}" type="button" aria-label="${I[i][0]}, tap to play"><canvas></canvas></button><div class="ch" data-i="${i}">${Object.keys(L).filter(m=>D[i][m]).map(m=>`<button type="button" data-m="${m}">${L[m]}</button>`).join('')}</div>${Object.keys(D[i]).some(m=>A[m])?`<h4>Its activities with the child</h4><div class="ch" data-i="${i}">${Object.keys(D[i]).filter(m=>A[m]).map(m=>`<button type="button" data-m="${m}" title="${A[m][2].replace(/"/g,'&quot;')}">${A[m][1]=='K'?'Kindergarten':'Grade '+A[m][1]}: ${A[m][0]}</button>`).join('')}</div>`:''}</article>`).join('');
for(const i of ids){const el=$('p-'+i),a=new Actor(el,i,D[i],D[i].breathe?'breathe':'idle');let n=0;
 el.onclick=()=>{if(!D[i].tap)return;a.busy=true;a.play(D[i].tickle&&n++%2?'tickle':'tap',()=>{a.busy=false;a.play(a.rest)})};
 el.onpointermove=e=>{if(a.busy||!D[i].follow||e.pointerType=='touch'&&!e.buttons)return;const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height*.4,j=D[i].follow;let u=1-Math.min(1,Math.max(0,(Math.atan2(-y,x)+Math.PI*.25)/(Math.PI*1.5)));if(Math.hypot(x,y)<r.width*.12)return;if(a.cur!='follow'){a.want=null;load(i,j).then(im=>{if(a.busy)return;a.cur='follow';a.j=j;a.i=im;a.goal=u;a.at??=.5})}else a.goal=u};
 el.onpointerleave=()=>{if(a.cur=='follow'){a.fix=null;a.at=null;a.play(a.rest)}};
 const st=a.step.bind(a);a.step=t=>{if(a.cur=='follow'&&a.goal!=null){a.at+=(a.goal-a.at)*.18;a.fix=Math.round(a.at*(D[i].follow[8]-1))}else a.fix=null;st(t)};
 document.querySelectorAll(`[data-i="${i}"]`).forEach(b=>b.onclick=e=>{const t=e.target.closest('button');if(!t)return;a.busy=true;a.goal=null;a.play(t.dataset.m,()=>{a.busy=false;a.play(a.rest)});if(D[i][t.dataset.m][7])setTimeout(()=>{if(a.cur==t.dataset.m){a.busy=false;a.play(a.rest)}},t.dataset.m=='idle'?5200:2600)});
}
}
{const {G={},I}=SM,ids=Object.keys(G),$=i=>document.getElementById(i);if(ids.length){$('galn').textContent=ids.length+' animals';
$('gal').innerHTML=ids.map(i=>`<button class="gt" id="g-${i}" type="button" aria-label="${I[i][0]}, tap and it reacts, tap again and it talks"><span class="st"><canvas></canvas></span><b>${I[i][0]}</b></button>`).join('');
for(const i of ids){const el=$('g-'+i),a=new Actor(el,'g/'+i,G[i],'breathe',.7,1);let n=0;el.onclick=()=>{if(a.busy)return;a.busy=true;clearTimeout(a.z);if(G[i].tap&&n++%2==0){a.play('tap',()=>{a.busy=false;a.play('breathe')});a.z=setTimeout(()=>{if(a.busy&&a.cur!='tap')a.busy=false},6000);return}a.play('talk');a.z=setTimeout(()=>{a.busy=false;a.play('breathe')},2700)}}}else $('galw').hidden=true}
{const box=document.getElementById('prog'),say=document.getElementById('progsay');if(box)box.onclick=e=>{const t=e.target.closest('[data-t]');if(!t)return;box.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));t.classList.add('on');say.textContent=t.closest('.pr').querySelector('b').textContent+', '+t.dataset.t}}
