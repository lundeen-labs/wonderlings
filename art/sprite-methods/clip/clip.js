// Frames of the parts version for the side-by-side clip. node clip.js i n  (piece i of n)
const fs=require('fs'),{draw,R}=require('./render.js');
const [,,I,N]=process.argv.map(Number);
// [seconds shown, speed, action, finger?]
const T=[[2.6,1,'wave'],[1.9,1,'tap'],[1.5,1,'nod'],[3.6,1,null,1],[6.4,.25,'tap']];
const fd=fs.openSync('clip/r'+I+'.raw','w');let f=0;const act=R.actor();
for(const [sec,sp,mv,fin] of T){const n=Math.round(sec*60);
 for(let i=0;i<n;i++,f++){if(mv&&i===12)act.play(mv);
  if(fin){const a=i/n*Math.PI*2;act.look([300+260*Math.sin(a),330-190*Math.sin(2*a)])}else act.look(null);
  const s=act.step(sp/60);if(f%N===I)fs.writeSync(fd,draw(s,2))}}
console.log(f);
