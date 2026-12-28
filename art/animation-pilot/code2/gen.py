"""Props made in code: words on signs, a dune, a water slide, a planet ring, bread quarters and so on."""
import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
R='/mnt/project-files/animation-pilot/cut/props/'; O=(38,30,52)
r=lambda n:cv2.imread(R+n+'.png',-1)
def w(n,a): cv2.imwrite(R+n+'.png',a)
def text(a,t,cx,cy,size,col=(70,38,30),font='/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',rot=0):
    im=Image.fromarray(a[:,:,[2,1,0,3]]); T=Image.new('RGBA',(im.width*3,im.height*3)); d=ImageDraw.Draw(T); d.text((cx*3,cy*3),t,font=ImageFont.truetype(font,size*3),fill=col+(255,),anchor='mm'); T=T.rotate(rot,center=(cx*3,cy*3),resample=Image.BICUBIC).resize(im.size,Image.LANCZOS); im=Image.alpha_composite(im,T); return np.array(im)[:,:,[2,1,0,3]].copy()
def on(src,out,t,cx,cy,size,**k): w(out,text(r(src),t,cx,cy,size,**k))
def draw(W,H,f,S=4):
    a=np.zeros((H*S,W*S,4),np.uint8); f(a,S); b=a.astype(np.float32); b[...,:3]*=b[...,3:]/255; b=cv2.resize(b,(W,H),interpolation=cv2.INTER_AREA); b[...,:3]=b[...,:3]*255/np.maximum(b[...,3:],1); return b.clip(0,255).astype(np.uint8)
def poly(a,S,p,c): cv2.fillPoly(a,[np.int32(np.array(p)*S)],c+(255,),cv2.LINE_AA)
def blob(W,H,pts,fill,hi=None,ow=4,extra=None):
    def f(a,S):
        poly(a,S,pts,O); m=np.zeros(a.shape[:2],np.uint8); cv2.fillPoly(m,[np.int32(np.array(pts)*S)],255); k=int(ow*S); i=cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1)))
        g=np.linspace(1.08,.80,a.shape[0])[:,None,None]; a[i>0]=np.dstack([np.clip(np.ones(a.shape[:2])[...,None]*np.array(fill)*g,0,255),np.full(a.shape[:2],255)])[i>0]
        if extra: extra(a,S,i)
    return draw(W,H,f)
# words and numbers
on('marker','marker100','100',74,60,46); on('marker','marker10','10',74,60,50); on('marker','marker1','1',74,60,54)
for i,c in enumerate('SUN'): on('woodtile','tile'+c,c,91,84,110)
on('woodtile','tilesh','sh',91,84,88); on('sign','signcap','cap',90,62,48); on('sign','signcape','cape',90,62,48)
for s in ('the','is','said'): on('cobble','cob_'+s,s,100,44,44)
on('sack','sackpumpkin','pumpkin',95,128,36); on('sack','sackpump','pump',95,128,46); on('sack','sackkin','kin',95,128,54)
def card(n,W,H,t,size):
    def f(a,S): cv2.rectangle(a,(2*S,2*S),((W-3)*S,(H-3)*S),O+(255,),-1); cv2.rectangle(a,(6*S,6*S),((W-7)*S,(H-7)*S),(236,248,253,255),-1)
    a=draw(W,H,f); w(n,text(a,t,W/2,H/2-1,size) if t else a)
card('cardcat',210,64,'The cat naps.',26); card('cardapple',110,48,'apple',28); card('slot',80,80,'',1)
for t,n in (('0','num0'),('1','num1'),('½','numhalf')):
    def f(a,S): cv2.circle(a,(26*S,26*S),24*S,O+(255,),-1,cv2.LINE_AA); cv2.circle(a,(26*S,26*S),20*S,(236,248,253,255),-1,cv2.LINE_AA)
    w(n,text(draw(52,52,f),t,26,25,28))
# bread quarters, fish bar in four
b=r('flatbread'); h,W=b.shape[:2]
for i,(y0,y1,x0,x1) in enumerate([(0,h//2,0,W//2),(0,h//2,W//2,W),(h//2,h,0,W//2),(h//2,h,W//2,W)]):
    q=b[y0:y1,x0:x1].copy(); m=q[...,3]>200; e=np.zeros_like(m); 
    if y0==0: e[-4:]=1
    else: e[:4]=1
    if x0==0: e[:,-4:]=1
    else: e[:,:4]=1
    q[e&m]=O+(255,); w(f'bread{i+1}',q)
b=cv2.resize(r('fishbar'),None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC); W=b.shape[1]
for i in range(4):
    q=b[:,i*W//4:(i+1)*W//4].copy(); m=q[...,3]>200
    if i<3: q[:,-3:][m[:,-3:]]=O+(255,)
    if i>0: q[:,:3][m[:,:3]]=O+(255,)
    w(f'fish{i+1}',q)
w('fishwhole',b)
# blue feather
f=r('feather'); g=f.copy(); g[...,0],g[...,2]=f[...,2],f[...,0]; w('featherblue',g)
# dune, ramp, water slide, rug, tongue
x=np.linspace(0,1,80); s=x*x*(3-2*x)
w('dune',blob(640,230,[(4+x_*632,220-190*q) for x_,q in zip(x,s)]+[(636,226),(4,226)],(120,196,240)))
w('ramp',blob(420,120,[(4,112),(410,14),(414,116),(4,116)],(90,140,214)))
def sl(a,S,i):
    for k in (0,1): cv2.polylines(a,[np.int32([(4+x_*560,24+k*16+200*q) for x_,q in zip(x,s)])*S],False,(255,240,222,255),3*S,cv2.LINE_AA)
w('slide',blob(570,262,[(4+x_*560,10+200*q) for x_,q in zip(x,s)]+[(4+x_*560,48+200*q) for x_,q in list(zip(x,s))[::-1]],(236,190,110),extra=sl))
def rg(a,S,i):
    for k in range(5): m=np.zeros(a.shape[:2],np.uint8); cv2.fillPoly(m,[np.int32(np.array([(70+k*80,0),(100+k*80,0),(60+k*92,120),(24+k*92,120)])*S)],255); a[(m>0)&(i>0)]=(92,190,240,255)
w('rug',blob(480,110,[(70,8),(410,8),(474,102),(6,102)],(84,84,200),extra=rg))
def tg(a,S): cv2.line(a,(10*S,20*S),(300*S,20*S),O+(255,),16*S,cv2.LINE_AA); cv2.circle(a,(306*S,20*S),15*S,O+(255,),-1); cv2.line(a,(10*S,20*S),(300*S,20*S),(140,120,245,255),9*S,cv2.LINE_AA); cv2.circle(a,(306*S,20*S),11*S,(150,130,250,255),-1)
w('tongue',draw(326,40,tg))
def ring(half):
    def f(a,S):
        a0,a1=(180,360) if half=='b' else (0,180)
        for t,c in ((34,O),(26,(120,205,255)),(8,(170,235,255))): cv2.ellipse(a,(300*S,85*S),(262*S,58*S),0,a0,a1,c+(255,),t*S,cv2.LINE_AA)
    return draw(600,170,f)
w('ringback',ring('b')); w('ringfront',ring('f'))
def st(a,S): cv2.polylines(a,[np.int32([(10+t*460,20+90*4*t*(1-t)) for t in np.linspace(0,1,60)])*S],False,(200,215,235,255),3*S,cv2.LINE_AA)
w('string',draw(480,124,st))
def gl(a,S): 
    for x0,l in ((20,.9),(120,1),(230,.95),(330,.85)): cv2.line(a,(int(x0*S),int(40*S)),(int((x0+80*l)*S),int(40*S)),O+(255,),4*S)
# first test's props
import shutil
for n in ('bamboo','banana','basket','leaf','snowball','bank'): a=cv2.imread(f'/mnt/project-files/animation-pilot/source/cut/p_{n}.png',-1); w('t_'+n,cv2.resize(a,None,fx=.62,fy=.62,interpolation=cv2.INTER_AREA))
# the sloth hugs a coconut, not a white ball
p='/mnt/project-files/animation-pilot/cut/zen/5.png'; z=cv2.imread(p,-1); m=(z[...,:3].min(2)>232)&(z[...,3]>200); 
from scipy import ndimage as ndi
l,n=ndi.label(m); sz=ndi.sum(m,l,range(1,n+1)); j=int(np.argmax(sz))+1
if sz[j-1]>3000:
    m=ndi.binary_dilation(l==j,iterations=2); ys,xs=np.where(m); c=r('coconut'); c=c[18:-18,18:-18]; c=cv2.resize(c,(int(xs.max()-xs.min()+1),int(ys.max()-ys.min()+1)),interpolation=cv2.INTER_CUBIC); B=np.zeros_like(z); B[ys.min():ys.max()+1,xs.min():xs.max()+1]=c; z[m]=B[m]; z[m,3]=255; cv2.imwrite(p,z)
