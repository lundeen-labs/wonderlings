// Software renderer, only to check the rig by eye and by number.  node render.js script out.raw
const fs=require('fs'),R=require('./rig/rig.js'),A=JSON.parse(fs.readFileSync('rig/parts.json'));
const px=fs.readFileSync('atlas.raw'),W=700,H=700,M=R.meshes(A);
const pm=new Float32Array(A.w*A.h*4);for(let i=0;i<A.w*A.h;i++){const a=px[i*4+3]/255;for(let k=0;k<3;k++)pm[i*4+k]=px[i*4+k]*a;pm[i*4+3]=a*255}
function draw(s,SS=2){const w=W*SS,h=H*SS,F=new Float32Array(w*h*4);
 for(const n of R.ORDER){const al=R.alpha(n,s);if(al<.004)continue;const m=M[n],P=m.pts.map(p=>R.move(n,p[0],p[1],s));
  for(let t=0;t<m.tri.length;t+=3){const [a,b,c]=[m.tri[t],m.tri[t+1],m.tri[t+2]],pa=P[a],pb=P[b],pc=P[c],ua=m.uv[a],ub=m.uv[b],uc=m.uv[c];
   const d=(pb[0]-pa[0])*(pc[1]-pa[1])-(pc[0]-pa[0])*(pb[1]-pa[1]);if(Math.abs(d)<1e-6)continue;
   const x0=Math.max(0,Math.ceil(Math.min(pa[0],pb[0],pc[0])*SS-.5)),x1=Math.min(w-1,Math.floor(Math.max(pa[0],pb[0],pc[0])*SS-.5)),y0=Math.max(0,Math.ceil(Math.min(pa[1],pb[1],pc[1])*SS-.5)),y1=Math.min(h-1,Math.floor(Math.max(pa[1],pb[1],pc[1])*SS-.5));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const X=(x+.5)/SS,Y=(y+.5)/SS,v=((X-pa[0])*(pc[1]-pa[1])-(pc[0]-pa[0])*(Y-pa[1]))/d,q=((pb[0]-pa[0])*(Y-pa[1])-(X-pa[0])*(pb[1]-pa[1]))/d;
    if(v<0||q<0||v+q>=1)continue;const U=ua[0]+(ub[0]-ua[0])*v+(uc[0]-ua[0])*q-.5,V=ua[1]+(ub[1]-ua[1])*v+(uc[1]-ua[1])*q-.5,i=Math.max(0,Math.min(A.w-2,Math.floor(U))),j=Math.max(0,Math.min(A.h-2,Math.floor(V))),f=U-i,g=V-j,o=(j*A.w+i)*4,r=o+A.w*4,z=(y*w+x)*4;
    const S=k=>(pm[o+k]*(1-f)+pm[o+4+k]*f)*(1-g)+(pm[r+k]*(1-f)+pm[r+4+k]*f)*g;const sa=S(3)*al/255;if(sa<=0)continue;for(let k=0;k<4;k++)F[z+k]=S(k)*al+F[z+k]*(1-sa)}}}
 const O=Buffer.alloc(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<4;k++){let v=0;for(let j=0;j<SS;j++)for(let i=0;i<SS;i++)v+=F[((y*SS+j)*w+x*SS+i)*4+k];O[(y*W+x)*4+k]=Math.round(v/(SS*SS))}
 return O}
module.exports={draw,R};
if(require.main===module){const [,,script,out]=process.argv,ev=JSON.parse(script),fd=fs.openSync(out,'w'),act=R.actor(),fps=ev.fps||60;let e=0;
 for(let f=0;f<ev.sec*fps;f++){while(e<ev.do.length&&ev.do[e][0]<=f/fps){const [,what,arg]=ev.do[e++];act[what](arg)}if(ev.path){const p=ev.path;if(f/fps>=p.t0&&f/fps<p.t1){const a=(f/fps-p.t0)/(p.t1-p.t0)*Math.PI*2;act.look([300+p.r*Math.cos(a),330+p.r*.8*Math.sin(a)])}else act.look(null)}
  const s=act.step(1/fps);if(f%(ev.every||1)===0)fs.writeSync(fd,draw(s,ev.ss||2))}}
