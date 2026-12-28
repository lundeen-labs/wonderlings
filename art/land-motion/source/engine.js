"use strict";
/* Wonderlings land engine: draws one land (data textures + pieces) at time t. */
(function(){
const VS="#version 300 es\nin vec2 p;out vec2 v;uniform vec4 uView;void main(){vec2 q=p*.5+.5;v=uView.xy+vec2(q.x,1.-q.y)*uView.zw;gl_Position=vec4(p,0.,1.);}";
const HEAD="#version 300 es\nprecision highp float;precision highp int;const float LTAU=6.28318530718;const vec2 MAPSZ=vec2(1664.,928.);uniform float uT;uniform sampler2D uPlate,uMask,uWave1,uWave2,uSway;uniform vec4 uPer,uLook,uHeat,uShade,uCaus,uRings[12];uniform vec4 uSwayP;uniform vec3 uHi,uFallC,uGlowC;uniform vec2 uGlow;in vec2 v;out vec4 o;\n";
const PVS="#version 300 es\nin vec2 p;in vec2 u;in vec3 k;out vec2 v;out vec2 mp;out vec3 q;uniform vec4 uView;void main(){v=u;q=k;mp=p/vec2(1664.,928.);vec2 s=(mp-uView.xy)/uView.zw;gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.);}";
const PFS="#version 300 es\nprecision highp float;uniform sampler2D uAtlas,uMask,uWave2;in vec2 v;in vec2 mp;in vec3 q;out vec4 o;void main(){vec4 c=texture(uAtlas,v);float a=c.a*q.x;if(q.z>1.5){vec2 w=texture(uMask,mp).rg;a*=max(w.r,w.g);}else if(q.z>.5){a*=texture(uWave2,mp).b;}o=vec4(c.rgb*a,a*(1.-q.y));}";
const TAU=Math.PI*2, fr=x=>x-Math.floor(x);
const F={sin:u=>Math.sin(TAU*u),saw:u=>u,par:u=>4*u*(1-u),fade:u=>Math.min(1,u*5,(1-u)*5),pop:u=>u<.12?u/.12:Math.max(0,1-(u-.12)/.88),abs:u=>Math.abs(Math.cos(TAU*u)),tw:u=>{const c=Math.max(0,Math.cos(TAU*u));return c*c*c;},ease:u=>.5-.5*Math.cos(TAU*u),half:u=>u<.5?1:0,flap:u=>.36+.64*Math.abs(Math.cos(Math.PI*u)),cos:u=>Math.cos(TAU*u)};
const ch=(L,t,b)=>{let s=b;if(L)for(const q of L)s+=q[1]*F[q[0]](fr(t/q[2]+q[3]));return s;};
const chm=(L,t)=>{let s=1;if(L)for(const q of L)s*=q[0]==="k"?q[1]:(q[1]<0?1+q[1]*(1-F[q[0]](fr(t/q[2]+q[3]))):q[1]*F[q[0]](fr(t/q[2]+q[3])));return s;};
function sh(gl,ty,src){const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
function prog(gl,a,b){const p=gl.createProgram();gl.attachShader(p,sh(gl,gl.VERTEX_SHADER,a));gl.attachShader(p,sh(gl,gl.FRAGMENT_SHADER,b));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const f=gl.getActiveUniform(p,i);u[f.name.replace(/\[0\]$/,"")]=gl.getUniformLocation(p,f.name);}return{p,u};}
function tex(gl,url){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);t.w=im.naturalWidth;t.h=im.naturalHeight;ok(t);};im.onerror=()=>no(new Error("picture did not load: "+url));im.src=url;});}
class LandView{
  constructor(cv){this.cv=cv;const gl=this.gl=cv.getContext("webgl2",{antialias:false,alpha:false,preserveDrawingBuffer:true});if(!gl)throw new Error("This page needs WebGL2.");
    this.A=prog(gl,VS,HEAD+window.LAND_CORE+"\nvoid main(){o=vec4(landColor(v),1.);}");this.B=prog(gl,PVS,PFS);
    this.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    this.va=gl.createVertexArray();gl.bindVertexArray(this.va);const lp=gl.getAttribLocation(this.A.p,"p");gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
    this.vb=gl.createBuffer();this.vb2=gl.createVertexArray();gl.bindVertexArray(this.vb2);gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);
    [["p",2,0],["u",2,8],["k",3,16]].forEach(([n,c,o])=>{const l=gl.getAttribLocation(this.B.p,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,c,gl.FLOAT,false,28,o);});
    this.view=[0,0,1,1];this.cache={};this.off={};this.hold={};}
  async load(id,base){if(!this.cache[id]){const gl=this.gl,b=(base||"lands/")+id+"/";const d=await(await fetch(b+"land.json")).json();
      const[pl,ma,w1,w2,sw,at]=await Promise.all(["plate.webp","mask.png","wave1.png","wave2.png","sway.png","atlas.webp"].map(f=>tex(gl,b+f)));this.cache[id]={d,pl,ma,w1,w2,sw,at};}
    this.L=this.cache[id];this.off={};this.hold={};return this.L.d;}
  /* switch one motion on or off: loops name the shader parts they own in d.parts, e.g. {river:["water"],ferns:["sway"]} */
  mix(k,on){for(const p of(this.L.d.parts||{})[k]||[])this.hold[p]=!on;}
  /* place of every piece at time t; the Godot script does the same sums */
  build(t){const{d,at}=this.L,out=[];for(const p of d.pieces){if(this.off[p.loop])continue;const fn=p.fr?p.i+(Math.floor(fr(t/p.fr[1]+(p.fr[2]||0))*p.fr[0])):p.i;const r=d.atlas[fn];if(!r)continue;
      let a=chm(p.a,t);if(a<=.003)continue;const x=ch(p.dx,t,p.x),y=ch(p.dy,t,p.y),ro=ch(p.rot,t,p.r||0)*Math.PI/180;
      const s=ch(p.sc,t,1)*p.s,sx=s*chm(p.sx,t)*(p.flip?-1:1),sy=s*chm(p.sy,t),c=Math.cos(ro),n=Math.sin(ro);
      const x0=-p.px*r[2]*sx,x1=(1-p.px)*r[2]*sx,y0=-p.py*r[3]*sy,y1=(1-p.py)*r[3]*sy,u0=r[0]/at.w,u1=(r[0]+r[2])/at.w,v0=r[1]/at.h,v1=(r[1]+r[3])/at.h,sk=ch(p.sk,t,0),qx=p.qx||1;a*=Math.min(1,Math.abs(x1-x0)/3,Math.abs(y1-y0)/3);if(a<=.003)continue;
      const V=(X,Y,U,W)=>{X+=sk*Y;out.push(x+(X*c-Y*n)*qx,y+X*n+Y*c,U,W,Math.min(1,a),p.add||0,p.clip||0);};
      V(x0,y0,u0,v0);V(x1,y0,u1,v0);V(x0,y1,u0,v1);V(x1,y0,u1,v0);V(x1,y1,u1,v1);V(x0,y1,u0,v1);}
    return new Float32Array(out);}
  draw(t){const gl=this.gl,{d,pl,ma,w1,w2,sw,at}=this.L,u=this.A.u,U=d.u;t=t%5040;gl.viewport(0,0,this.cv.width,this.cv.height);
    gl.disable(gl.BLEND);gl.useProgram(this.A.p);[pl,ma,w1,w2,sw].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x);});
    ["uPlate","uMask","uWave1","uWave2","uSway"].forEach((n,i)=>u[n]&&gl.uniform1i(u[n],i));gl.uniform1f(u.uT,t);gl.uniform4fv(u.uView,this.view);
    const o=this.hold,z=(k,v,w)=>o[k]?w:v,STOP=1e9;
    gl.uniform4fv(u.uPer,[...z("water",U.per.slice(0,2),[STOP,STOP]),...z("fall",U.per.slice(2),[STOP,STOP])]);gl.uniform4fv(u.uLook,U.look);gl.uniform4fv(u.uHeat,z("heat",U.heat,[0,0,0,1]));gl.uniform4fv(u.uShade,z("shade",U.shade,[0,1,1,0]));gl.uniform4fv(u.uCaus,z("caus",U.caus,[0,1,0,1]));
    gl.uniform4fv(u.uRings,z("rings",U.rings,U.rings.map(r=>[0,0,0,1])).flat());gl.uniform3fv(u.uHi,U.hi);gl.uniform3fv(u.uFallC,U.fallc);gl.uniform3fv(u.uGlowC,U.glowc);gl.uniform4fv(u.uSwayP,[...z("sway",U.sway.slice(0,2),[STOP,STOP]),U.sway[2],z("flag",U.sway[3],STOP)]);gl.uniform2fv(u.uGlow,z("glow",U.glow,[STOP,U.glow[1]]));
    gl.bindVertexArray(this.va);gl.drawArrays(gl.TRIANGLES,0,3);
    const b=this.build(t);if(b.length){gl.useProgram(this.B.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(this.vb2);gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);gl.bufferData(gl.ARRAY_BUFFER,b,gl.DYNAMIC_DRAW);
      gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,at);gl.uniform1i(this.B.u.uAtlas,5);gl.uniform1i(this.B.u.uMask,1);gl.uniform1i(this.B.u.uWave2,3);gl.uniform4fv(this.B.u.uView,this.view);gl.drawArrays(gl.TRIANGLES,0,b.length/7);}}
}
window.LandView=LandView;
})();
