import numpy as np, json
from PIL import Image, ImageDraw, ImageFilter
from collections import deque
L=lambda n: np.asarray(Image.open(f'src/{n}.png').convert('RGBA')).astype(np.float32)
W=H=700
def poly(pts,blur=.8):
    m=Image.new('L',(W*4,H*4));ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in pts],fill=255)
    return np.asarray(m.resize((W,H),Image.BOX).filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)/255
def ell(cx,cy,rx,ry,blur=1):
    m=Image.new('L',(W*4,H*4));ImageDraw.Draw(m).ellipse([(cx-rx)*4,(cy-ry)*4,(cx+rx)*4,(cy+ry)*4],fill=255)
    return np.asarray(m.resize((W,H),Image.BOX).filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)/255
def cut(a,m):
    o=a.copy();o[...,3]*=m;return o
base=L('breathe0'); wv=L('welcome26')
lum=lambda a:a[...,:3]@np.array([.3,.59,.11],np.float32)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
# ---- chin line of the resting frame: last dark pixel near a guide curve
gx=[125,150,170,200,230,270,300,340,375,410,440,460,475,490]
gy=[397,414,429,441,449,454,455,453,447,436,420,409,403,392]
lu=lum(base); chin=np.zeros(W)
for x in range(W):
    g=np.interp(x,gx,gy); ys=[y for y in range(int(g-9),int(g+8)) if 0<=y<H and lu[y,x]<75 and base[y,x,3]>128]
    chin[x]=max(ys) if ys else g
gl=np.interp(np.arange(W),gx,gy)
r=np.arange(165,425); keep=abs(chin[r]-gl[r])<6
pc=np.polyfit((r[keep]-300)/130,chin[r][keep],4)
fit=np.polyval(pc,(np.arange(W)-300)/130)
chin=np.where((np.arange(W)>170)&(np.arange(W)<415),fit,gl)
chin=np.convolve(np.pad(chin,6,'edge'),np.ones(13)/13,'valid')+1
headm=np.clip(chin[None,:]+.5-yy,0,1)
headm[(xx>480)&(yy>392)]=0; 
parts={}
# ---- eyes: clean whites from the looking frames
looks=[L(n) for n in('look0','look8','look_up_down0','look_up_down8')]
st=np.stack(looks);lw=np.stack([lum(a) for a in looks]);idx=lw.argmax(0)
clean=np.take_along_axis(st,idx[None,...,None],0)[0]
sat=clean[...,:3].max(-1)-clean[...,:3].min(-1)
eyes=[(230,313),(369,313)]
hole=np.zeros((H,W),np.float32);white=np.zeros_like(base)
for cx,cy in eyes:
    box=(abs(xx-cx)<46)&(abs(yy-cy)<46)
    ok=box&(lum(clean)>120)&(sat<70)
    c0=np.argwhere(ok);c0=c0[np.argsort(abs(c0-[cy,cx-22]).sum(1))][0]
    seen=np.zeros((H,W),bool);q=deque([tuple(c0)]);seen[c0[0],c0[1]]=1
    while q:
        y,x=q.popleft()
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
            if ok[y+dy,x+dx] and not seen[y+dy,x+dx]: seen[y+dy,x+dx]=1;q.append((y+dy,x+dx))
    m=Image.fromarray((seen*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.MinFilter(21))
    ys,xs=np.nonzero(np.asarray(m));print('eye',xs.min(),xs.max(),ys.min(),ys.max(),len(xs))
    hole=np.maximum(hole,np.asarray(m.filter(ImageFilter.GaussianBlur(.7))).astype(np.float32)/255)
Image.fromarray((hole*255).astype(np.uint8)).save('hole.png')
wm=np.asarray(Image.fromarray((hole*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))).astype(np.float32)/255
w=clean.copy(); good=((lum(clean)>165)&(sat<34)&(hole>.5)).astype(np.float32)
good=np.asarray(Image.fromarray((good*255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))).astype(np.float32)/255
def B1(a,r):
    for ax in(0,1):
        c=np.cumsum(np.pad(a.astype(np.float64),[(r+1,r) if k==ax else (0,0) for k in(0,1)]),ax)
        n=a.shape[ax];a=(np.take(c,np.arange(2*r+1,2*r+1+n),ax)-np.take(c,np.arange(0,n),ax))/(2*r+1)
    return a
B=lambda a,r:B1(B1(a,r),r)
near=[B(clean[...,k]*good,7) for k in range(3)];n0=B(good,7);far=[B(clean[...,k]*good,26) for k in range(3)];n1=B(good,26)
for k in range(3):
    w[...,k]=np.where(n0>.02,near[k]/np.maximum(n0,1e-4),far[k]/np.maximum(n1,1e-4))
w[...,3]=255*wm; parts['white']=w
parts['iris']=cut(base,np.maximum(ell(233,313,30.5,34.5),ell(367,313,30.5,34.5)))
h=cut(base,headm*(1-hole)); parts['head']=h
closed=L('blink4')
e=np.maximum(ell(230,312,50,50,3),ell(369,312,50,50,3)); parts['closed']=cut(closed,e)
# sliding lid: closed-eye skin above and including the lash line
ld=closed.copy(); lm=np.zeros((H,W),np.float32); cl=lum(closed)
for cx,cy in eyes:
    for x in range(cx-48,cx+49):
        ys=[y for y in range(cy-2,cy+42) if cl[y,x]<110]
        b=max(ys)+1.2 if ys else cy+12
        lm[cy-60:H,x]=np.clip(b-yy[cy-60:H,x],0,1)
parts['lid']=cut(ld,lm*(yy>250))
mm=ell(297,385,64,42,3)
mm*=np.clip((yy-352)/8,0,1)
for n,s in(('m_open','talk8'),('m_flat','talk12'),('m_oh','look_up_down0')): parts[n]=cut(L(s),mm)
# waving smile sits in another frame: line it up on the nose by searching the best shift
nose=(slice(325,350),slice(275,320)); best=None
for dy in range(-8,9):
    for dx in range(-8,9):
        d=np.abs(wv[325+dy:350+dy,275+dx:320+dx,:3]-base[nose][...,:3]).mean()
        if best is None or d<best[0]: best=(d,dx,dy)
print('nose shift',best)
sm=np.roll(np.roll(wv,-best[2],0),-best[1],1); parts['m_smile']=cut(sm,mm)
# ---- arm, with a round shoulder that has its own ink line
C=(212,480)
arm=cut(wv,poly([(60,398),(122,398),(136,408),(147,424),(152,430),(170,435),(188,445),(200,447),(212,447),(212,514),(170,521),(105,507),(92,482),(60,472)]))
ring=np.zeros_like(base);rr=np.hypot(xx-C[0],yy-C[1])
ring[...,:3]=np.where((rr<28.5)[...,None],np.array([226,232,242]),np.array([34,6,10])); ring[...,3]=255*np.clip(33.5-rr,0,1)
t=np.clip(rr-27.5,0,1)[...,None]; ring[...,:3]=np.array([222,229,241])*(1-t)+np.array([34,6,10])*t
ring[...,3]*=(xx>C[0]-2)
def over(a,b):
    A=a[...,3:]/255;B=b[...,3:]/255;o=A+B*(1-A);c=(a[...,:3]*A+b[...,:3]*B*(1-A))/np.maximum(o,1e-6);return np.dstack([c,o*255])
parts['arm']=over(arm,ring)
# ---- torso from the waving frame (its coat is painted without the hanging arm)
chin2=chin+best[2]
left=np.where(yy<=530,np.interp(yy,[440,505,530],[229,221,205]),0); 
tm=np.clip(yy-(np.roll(chin,best[1])[None,:]+best[2]+1.5),0,1)*np.clip(xx-left,0,1)
notail=1-poly([(700,360),(441,380),(441,500),(447,540),(446,562),(432,575),(412,578),(399,580),(375,598),(381,608),(400,640),(700,690)],.6)
tb=cut(wv,tm*notail*(xx<437))
# carry the coat up behind the chin so a tilted head never shows a gap
for x in range(231,402):
    col=np.nonzero(tb[:,x,3]>250)[0]
    if len(col):
        y0=col[0]+2; tb[y0-46:y0,x,:3]=tb[y0+1,x,:3] if x<374 else np.array([38,10,16]); tb[y0-(46 if x<368 else 5):y0,x,3]=255
parts['torso']=tb
parts['tail']=cut(base*(yy>398)[...,None],poly([(700,360),(441,380),(441,500),(447,540),(446,562),(432,575),(412,574),(392,572),(366,592),(368,606),(392,640),(700,690)],.6)*(1-headm*(xx<470)))
# ---- pack
meta={};items=[]
for n,a in parts.items():
    A=a[...,3];ys,xs=np.nonzero(A>3);x0,x1,y0,y1=xs.min()-2,xs.max()+3,ys.min()-2,ys.max()+3
    items.append((n,a[y0:y1,x0:x1],x0,y0));
items.sort(key=lambda t:-t[1].shape[0]);
AW=1024;x=y=rowh=0;pl=[]
for n,a,x0,y0 in items:
    h,wd=a.shape[:2]
    if x+wd>AW: x=0;y+=rowh+2;rowh=0
    pl.append((n,a,x,y,x0,y0));x+=wd+2;rowh=max(rowh,h)
AH=y+rowh; print('atlas',AW,AH)
AT=np.zeros((AH,AW,4),np.float32)
for n,a,x,y,x0,y0 in pl:
    h,wd=a.shape[:2];AT[y:y+h,x:x+wd]=a;meta[n]=dict(ax=x,ay=y,w=wd,h=h,x=int(x0),y=int(y0))
im=Image.fromarray(np.clip(AT,0,255).round().astype(np.uint8));im.save('rig/atlas.png');im.save('rig/atlas.webp',quality=92,method=6,exact=False)
json.dump(dict(w=AW,h=AH,parts=meta),open('rig/parts.json','w'))
import os;print({n:(m['w'],m['h']) for n,m in meta.items()},os.path.getsize('rig/atlas.webp'),AW*AH*4/1e6)
bg=Image.new('RGBA',im.size,(200,225,210,255));bg.alpha_composite(im);bg.convert('RGB').save('atlas_view.png')
