// every piece, every moment one of its clocks starts again: does the picture jump?
import fs from 'fs'; import vm from 'vm'; const w={}; const c={window:w,Float32Array,Math,console,Error,Promise}; vm.runInNewContext(fs.readFileSync('engine.js','utf8'),c); const B=w.LandView.prototype.build;
let bad=0; for(const l of (process.argv.length>2?process.argv.slice(2):fs.readdirSync('out'))){const d=JSON.parse(fs.readFileSync(`out/${l}/land.json`));let n=0,per=new Set();
 for(const [i,p] of d.pieces.entries()){const f=t=>B.call({L:{d:{pieces:[p],atlas:d.atlas},at:{w:2048,h:2048}},off:{}},t);
  for(const k of ['dx','dy','rot','sc','sx','sy','sk','a'])for(const q of p[k]||[]){if(q[0]=='k')continue; if(Math.abs(5040/q[2]-Math.round(5040/q[2]))>1e-3)per.add(q[2]);
   for(const z of q[0]=='half'?[0,.5]:[0]){for(let m=1;m<4;m++){const T=(m+z-q[3])*q[2],e=.004,a=f(T-e),b=f(T+e);const al=x=>x.length?x[4]:0,sz=x=>x.length?Math.hypot(x[7]-x[0],x[8]-x[1]):0;
     const area=Math.max(sz(a),sz(b)); if(area<2)continue; const da=Math.abs(al(a)-al(b)); let dp=0; if(a.length&&b.length)for(let j=0;j<6;j++)dp=Math.max(dp,Math.hypot(a[j*7]-b[j*7],a[j*7+1]-b[j*7+1]));
     const off=x=>{if(!x.length)return true;let X0=1e9,X1=-1e9,Y0=1e9,Y1=-1e9;for(let j=0;j<6;j++){X0=Math.min(X0,x[j*7]);X1=Math.max(X1,x[j*7]);Y0=Math.min(Y0,x[j*7+1]);Y1=Math.max(Y1,x[j*7+1]);}return X1<0||X0>1664||Y1<0||Y0>928;};
     if(off(a)&&off(b))continue; if(da>.08||(dp>4&&Math.min(al(a),al(b))>.06)){n++;if(n<6)console.log('  ',l,i,p.i,p.loop,k,q.join(','),'alpha',al(a).toFixed(2),al(b).toFixed(2),'move',dp.toFixed(1),'size',area.toFixed(0));break;}}}}}
 bad+=n;console.log(l,d.pieces.length,'pieces, jumps',n,per.size?'periods that do not fit 5040: '+[...per]:'');}
console.log('total jumps',bad);
