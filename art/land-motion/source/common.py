"""What every land shares: loading, the motion mask from the repo, common pieces and the final write."""
from landkit import *; import sprites as sp, math
REPO='/home/claude/lundeen-labs/wonderlings/public/sprites'
class Land:
    def __init__(s, id, name, up=None):
        s.id=id; s.name=name; s.M=load(f'{UP}/{up or id}.png'); s.base=s.M.copy(); s.PC=[]; s.A=Atlas(); s.rng=np.random.default_rng(7); s.wat=np.zeros((H,W),np.float32); s.fall=s.wat.copy(); s.strokes=[]; s.radials=[]
        s.glow=s.wat.copy(); s.clip=None; s.rings=[]; s.hsv=hsvof(s.M); q=s.hsv
        try: s.mm=np.asarray(Image.open(f'{REPO}/lands/{id}/mask_map.webp').convert('RGB').resize((W,H),Image.BICUBIC)).astype(np.float32)/255
        except FileNotFoundError: s.mm=np.asarray(Image.open(f'{REPO}/jungle/mask_map_landscape.webp').convert('RGB').crop((576,144,576+W,144+H))).astype(np.float32)/255
        s.veg=nd.gaussian_filter(((q[...,0]>42)&(q[...,0]<165)&(q[...,1]>.28)).astype(np.float32),1.5)
        s.u=dict(per=[3.5,2.4,1.5,1.0],look=[.26,.12,.30,.18],hi=[.86,.96,.95],fallc=[.90,.34,.62],sway=[5,8,900,2],glow=[6,.3],glowc=[1,.9,.6],heat=[0,0,0,1],shade=[0,1,1,0],caus=[0,1,0,1])
        s.lam=(110,64); s.parts={}; s.loops=[]; s.sw=dict()
    def add(s,name,im):
        if name not in s.A.im: s.A.add(name,im)
        return name
    def p(s,*a,**k): s.PC.append(piece(*a,**k))
    def water(s, w, sigma=12, calm_amt=1.):
        s.wat=np.maximum(s.wat,w); c=calm(s.base,w,sigma); a=(np.clip(w,0,1)*calm_amt)[...,None]; s.base=s.base*(1-a)+c*a
    def glints(s, pts, loop, size=(.3,.5), pers=(4,5,6), col=(1,1,1), add=.5, a=.9, name='glint'):
        s.add(name,sp.glint(40,col))
        for k,(x,y) in enumerate(pts): s.p(name,x,y,.5,.5,s.rng.uniform(*size),a=[['tw',a,pers[k%len(pers)],round(k*.61%1,3)]],rot=[osc('sin',12,6,k*.2)],add=add,loop=loop)
    def scatter(s, area, n, gap=40):
        ys,xs=np.where(area>.6); out=[]
        for _ in range(n*60):
            i=s.rng.integers(len(xs)); q=(int(xs[i]),int(ys[i]))
            if all((q[0]-a)**2+(q[1]-b)**2>gap*gap for a,b in out): out.append(q)
            if len(out)>=n: break
        return out
    def motes(s, pts, loop, name, im, per, rise=-60, side=30, size=(.3,.7), a=.8, add=.6, clip=None):
        s.add(name,im)
        for k,(x,y) in enumerate(pts):
            q=s.rng.random(); s.p(name,x,y,.5,.5,s.rng.uniform(*size),dx=[osc('sin',side*.4,per,q+.2),osc('saw',side*s.rng.uniform(-1,1),per,q)],dy=[osc('saw',rise*s.rng.uniform(.7,1.3),per,q)],a=[['fade',a,per,round(q,3)]],add=add,loop=loop,clip=clip)
    def fallers(s, n, loop, names, per=(8,14), size=(.4,1.), drift=60, spin=0, y0=-40, y1=960, x=(-60,1720), sway=26, a=1., flip=False, clip=None, wob=4):
        for k in range(n):
            pr=float(s.rng.choice([v for v in range(per[0],per[1]+1) if 5040%v==0])); q=s.rng.random(); X=s.rng.uniform(*x); z=s.rng.uniform(*size)
            s.p(names[k%len(names)],X,y0,.5,.5,z,dx=[osc('saw',drift*s.rng.uniform(.6,1.4),pr,q),osc('sin',sway*z,pr/round(pr/wob) if pr>=wob else pr,s.rng.random())],dy=[osc('saw',(y1-y0),pr,q)],rot=([osc('saw',360*s.rng.choice([-1,1])*spin,pr,q)] if spin else None),sx=([['cos',1,pr/3,s.rng.random().__round__(3)]] if flip else None),a=[['fade',a,pr,round(q,3)]],loop=loop,clip=clip)
    def smoke(s, x, y, loop, n=4, per=6, rise=90, size=.6, side=14, a=.8, col=(1,1,1), name='steam', grow=.9, clip=None):
        for i in range(3): s.add(f'{name}{i}',sp.puff(96,seed=40+i,light=col,shade=tuple(c*.86 for c in col),soft=16))
        for k in range(n):
            q=k/n; s.p(f'{name}{k%3}',x,y,.5,.6,size*.5,dx=[osc('saw',side,per,q),osc('sin',4,per/2,q)],dy=[osc('saw',-rise,per,q)],sc=[osc('saw',grow*1.6,per,q)],a=[['fade',a,per,round(q,3)]],loop=loop,clip=clip)
    def cutout(s, name, alpha, box, grow=5, fill=True):
        x0,y0,x1,y1=box; s.add(name,cut(s.base,alpha,box))
        if fill: s.patch(alpha,grow)
    def patch(s, alpha, grow=5, src=None, extra=None, mode='lap'):
        """Paint an object out. lap: smooth fill from the rim (sky, soft ground). shift: copies matching bits of the picture (grass, rock)."""
        m=alpha>.12
        m=nd.binary_dilation(m,iterations=grow) if grow else m
        if extra is not None: m|=extra>.5
        if not m.any(): return
        h=nd.gaussian_filter(m.astype(np.float32),.9); hole=nd.binary_dilation(m,iterations=2); f=(shiftfill if mode=='shift' else lapfill)(s.base,hole,None if src is None else src>.5); s.base=s.base*(1-h[...,None])+f*h[...,None]
    def butterflies(s, items, loop, pre='bf'):
        """items: (picture name, x, y, rx, ry, size, period, flap)"""
        for k,(n,x,y,rx,ry,z,per,fl) in enumerate(items):
            ph=k*.37; s.p(n,x,y,.5,.5,z,dx=[osc('sin',rx,per,ph)],dy=[osc('sin',ry,per/2,ph),osc('sin',5,1.,k*.3)],rot=[osc('sin',9,per/2,ph)],sx=[['k',.42],['ease',2.38,fl,round(k*.2%1,2)]] if 0 else [['flap',1,fl,round(k*.23%1,2)]],loop=loop)
    def write(s, sigma=1):
        D=direction(s.strokes,s.radials) if s.strokes or s.radials else np.dstack([np.ones((H//2,W//2),np.float32),np.zeros((H//2,W//2),np.float32)])
        if s.wat.max()>0 or s.fall.max()>0:
            f=half(s.fall)>.4; A=nd.gaussian_filter(np.where(f,190,s.lam[0]).astype(np.float32),5); B=nd.gaussian_filter(np.where(f,110,s.lam[1]).astype(np.float32),5); C1=wave(D,A,1.35,1,.9); C2=wave(D,B,1.0,2,.9)
        else: C1=C2=None
        V,P=sway(s.veg,**s.sw); save(s.id,np.clip(s.base,0,1),s.wat*(1-s.fall),s.fall,C1,C2,V,P,glow=np.clip(s.glow,0,1),clip=s.clip)
        if not s.A.im: s.A.add('dot',sp.orb(8))
        pos,sz=s.A.pack(f'out/{s.id}/atlas.webp'); r=[list(map(float,q)) for q in s.rings][:12]; r+=[[0,0,0,1]]*(12-len(r)); s.u['rings']=r
        json.dump(dict(id=s.id,name=s.name,atlas=pos,pieces=s.PC,loops=s.loops,parts=s.parts,u=s.u),open(f'out/{s.id}/land.json','w'),separators=(',',':')); print(s.id,len(s.PC),'pieces',sz)
import scipy.sparse as ss, scipy.sparse.linalg as sl, subprocess, tempfile
def _lap(rgb, hole):
    """Membrane through the hole, held by the pixels round it."""
    h,w=hole.shape; idx=-np.ones((h,w),np.int64); n=int(hole.sum()); idx[hole]=np.arange(n); ys,xs=np.where(hole); g=(~hole).astype(np.float32); rim=np.stack([nd.gaussian_filter(rgb[...,c]*g,1.5) for c in range(3)],-1)/np.maximum(nd.gaussian_filter(g,1.5),1e-3)[...,None]
    I=[];J=[];V=[];D=np.zeros(n);B=np.zeros((n,3))
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        y,x=ys+dy,xs+dx; ok=(y>=0)&(y<h)&(x>=0)&(x<w); D+=ok; k=np.where(ok)[0]; t=idx[y[k],x[k]]; q=t>=0; I.append(k[q]);J.append(t[q]);V.append(-np.ones(q.sum())); e=k[~q]; B[e]+=rim[y[e],x[e]]
    A=ss.csc_matrix((np.concatenate(V+[D+1e-9]),(np.concatenate(I+[np.arange(n)]),np.concatenate(J+[np.arange(n)]))),shape=(n,n)); lu=sl.splu(A); out=rgb.copy(); out[hole]=np.stack([lu.solve(B[:,c]) for c in range(3)],-1); return out
def lapfill(rgb, hole, src=None, pad=10):
    out=rgb.copy(); lab,n=nd.label(nd.binary_dilation(hole,iterations=4)); rng=np.random.default_rng(1)
    for i,b in enumerate(nd.find_objects(lab)):
        y0,y1,x0,x1=max(0,b[0].start-pad),min(H,b[0].stop+pad),max(0,b[1].start-pad),min(W,b[1].stop+pad); hh=hole[y0:y1,x0:x1]&(lab[y0:y1,x0:x1]==i+1); want=hh.copy()
        if src is not None:
            hh=hh|~nd.binary_erosion(src[y0:y1,x0:x1],iterations=2)
            if hh.all(): continue
        c=rgb[y0:y1,x0:x1]; z=2 if hh.sum()>60000 else 1
        if z==2:
            s2=(c.shape[1]//2,c.shape[0]//2); g=(~hh).astype(np.float32); q=cv2.resize(c*g[...,None],s2,interpolation=cv2.INTER_AREA); gg=cv2.resize(g,s2,interpolation=cv2.INTER_AREA); f=cv2.resize(_lap(q/np.maximum(gg,1e-3)[...,None],gg<.5),(c.shape[1],c.shape[0]),interpolation=cv2.INTER_CUBIC)
        else: f=_lap(c,hh)
        t=out[y0:y1,x0:x1]; t[want]=f[want]
    return np.clip(out,0,1).astype(np.float32)
def shiftfill(rgb, hole, src=None, pad=70):
    out=rgb.copy(); lab,n=nd.label(nd.binary_dilation(hole,iterations=6))
    for i,b in enumerate(nd.find_objects(lab)):
        y0,y1,x0,x1=max(0,b[0].start-pad),min(H,b[0].stop+pad),max(0,b[1].start-pad),min(W,b[1].stop+pad); hh=hole[y0:y1,x0:x1].copy()
        if src is not None: hh|=~src[y0:y1,x0:x1]
        with tempfile.TemporaryDirectory() as t:
            np.savez(t+'/a.npz',im=u8(rgb[y0:y1,x0:x1]),hole=hh.astype(np.uint8),bad=hh); subprocess.run(['/home/user/xv/bin/python','/home/user/lm/shiftfill.py',t+'/a.npz',t+'/b.npy'],check=True); f=np.load(t+'/b.npy').astype(np.float32)/255
        w=hole[y0:y1,x0:x1]; k=out[y0:y1,x0:x1]; k[w]=f[w]
    return out
def halo(xy, r, size=(H,W)):
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); return np.exp(-(((xx-xy[0])**2+(yy-xy[1])**2)/(r*r)))
def patch_regions(s, alpha, regions, grow=3):
    """Fill a hole region by region, so an edge between two things stays an edge. regions: polygons; the rest is the last region."""
    h=nd.gaussian_filter(nd.binary_dilation(alpha>.15,iterations=grow).astype(np.float32),.8); hole=np.clip(h*1.4,0,1); out=s.base.copy(); left=np.ones((H,W),np.float32)
    for r in list(regions)+[None]:
        m=left if r is None else np.minimum(left,poly(r)); left=np.clip(left-m,0,1) if r is not None else left
        core=nd.binary_erosion(m>.5,iterations=2); f=pushpull(s.base,1-(1-hole)*core); k=(h*nd.gaussian_filter(m,.8))[...,None]; out=out*(1-k)+f*k
    s.base=out
def specks(s, area, thr=.12, lo=4, hi=130, grow=2, val=.78):
    """Find small round white flecks (painted snow, rain drops) and paint them out."""
    g=s.base.mean(-1); m=np.asarray(cv2.medianBlur(u8(g),21)).astype(np.float32)/255; q=((g-m)>thr)&(g>val)&(hsvof(s.base)[...,1]<.3)&(area>.5); lab,n=nd.label(q)
    if not n: return 0
    sl=nd.find_objects(lab); keep=np.zeros(n+1,bool); sz=nd.sum(q,lab,range(1,n+1))
    for i,b in enumerate(sl):
        a,c=b[0].stop-b[0].start,b[1].stop-b[1].start; keep[i+1]=lo<=sz[i]<=hi and max(a,c)<=1.7*min(a,c)+1 and sz[i]>.55*a*c
    k=keep[lab]; s.patch(k.astype(np.float32),grow); return int(keep.sum())
def comps(q, lo, hi):
    lab,n=nd.label(q); 
    if not n: return []
    sz=nd.sum(q,lab,range(1,n+1)); c=nd.center_of_mass(q,lab,range(1,n+1)); b=nd.find_objects(lab); return [(int(sz[i]),c[i][1],c[i][0],(b[i][1].start,b[i][0].start,b[i][1].stop,b[i][0].stop),lab==i+1) for i in range(n) if lo<=sz[i]<=hi]
def lift(s, comp, name, pad=3, soft=.7):
    """Take one found object out of the painting as a sprite."""
    _,x,y,(x0,y0,x1,y1),m=comp; m=nd.binary_dilation(nd.binary_fill_holes(m),iterations=1); a=nd.gaussian_filter(m.astype(np.float32),soft); b=(max(0,x0-pad),max(0,y0-pad),min(W,x1+pad),min(H,y1+pad)); s.add(name,cut(s.base,a,b)); return a,(b[0]+b[2])/2,(b[1]+b[3])/2
def crossers(s, name, lanes, loop, clip=1, a=1., L=2100):
    """Clouds that cross the whole sky and come round again. lanes: (y, scale, period, phase)"""
    for y,z,per,q in lanes: s.p(name,-220,y,.5,.5,z,dx=[osc('saw',L,per,q)],dy=[osc('sin',4,10,q)],a=[['k',a]],clip=clip,loop=loop)
def steam_puffs(s, spots, loop, **k):
    for x,y in spots: s.smoke(x,y,loop,**k)
