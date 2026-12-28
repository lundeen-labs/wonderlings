"""Moves painted poses in code. A clip is a list of beats (which pose, how long, what motion) plus props and sparkles.
Coordinates: x from the middle of the stage, y up from the ground, pixels at full size."""
import cv2,numpy as np,math,json,os,sys
R='/mnt/project-files/animation-pilot'; FPS=24
def prem(a): a=a.astype(np.float32)/255; a[...,:3]*=a[...,3:]; return a
_c={}
def img(p):
    if p not in _c:
        a=cv2.imread(p,-1); 
        if a is None: raise SystemExit('missing '+p)
        _c[p]=prem(a[:,:,[2,1,0,3]])
    return _c[p]
def sm(t): t=min(max(t,0),1); return t*t*(3-2*t)
def back(t,s=1.7): t=min(max(t,0),1)-1; return t*t*((s+1)*t+s)+1
def lerp(a,b,t): return a+(b-a)*t
def over(c,s,x0,y0):
    H,W=c.shape[:2]; h,w=s.shape[:2]; a,b=max(x0,0),max(y0,0); e,f=min(x0+w,W),min(y0+h,H)
    if e<=a or f<=b: return
    p=s[b-y0:f-y0,a-x0:e-x0]; q=c[b:f,a:e]; q*=(1-p[...,3:]); q+=p
def warp(c,im,ax,ay,X,Y,sx=1,sy=1,rot=0,alpha=1,clip=None):
    """draw im with its point (ax,ay) at stage pixel (X,Y)"""
    h,w=im.shape[:2]; r=math.radians(rot); co,si=math.cos(r),math.sin(r); A=np.array([[co*sx,-si*sy],[si*sx,co*sy]])
    cs=np.array([[-ax,-ay],[w-ax,-ay],[-ax,h-ay],[w-ax,h-ay]])@A.T; x0,y0=np.floor(cs.min(0)+[X,Y]).astype(int)-1; x1,y1=np.ceil(cs.max(0)+[X,Y]).astype(int)+2
    if x1<0 or y1<0 or x0>c.shape[1] or y0>c.shape[0] or x1-x0<2 or y1-y0<2: return
    s=min(abs(sx),abs(sy)); src=im
    if 0<s<.7: src=cv2.GaussianBlur(im,(0,0),(1/s-1)*.42)
    t=np.array([X-x0,Y-y0])-A@np.array([ax,ay]); o=cv2.warpAffine(src,np.float32(np.c_[A,t]),(int(x1-x0),int(y1-y0)),flags=cv2.INTER_LINEAR if s<.98 or rot else cv2.INTER_CUBIC).clip(0,1)
    if alpha<1: o=o*alpha
    if clip is not None: # hide what is below stage line `clip`
        k=int(clip-y0); 
        if k<=0: return
        if k<o.shape[0]: o=o.copy(); o[k:]=0
    over(c,o,int(x0),int(y0))
def puppet(im,ax,ay,h,hr=0,hdx=0,hdy=0,neck=.47,lean=0):
    if not(hr or hdx or hdy or lean): return im,0
    P=26; im=cv2.copyMakeBorder(im,P,2,P,P,cv2.BORDER_CONSTANT,value=(0,0,0,0)); H,W=im.shape[:2]; y,x=np.mgrid[:H,:W].astype(np.float32); ax+=P; ay+=P
    ny=ay-h*neck; w=np.clip((ny+.09*h-y)/(.18*h),0,1); w=w*w*(3-2*w); a=np.radians(hr)*w; dx=x-ax-hdx*w+lean*(y-ay)/h; dy=y-ny-hdy*w
    X=ax+np.cos(a)*dx+np.sin(a)*dy; Y=ny-np.sin(a)*dx+np.cos(a)*dy
    return cv2.remap(im,X.astype(np.float32),Y.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0)).clip(0,1),P
def huerot(im,d):
    a=np.maximum(im[...,3:],1e-3); h=cv2.cvtColor((im[...,:3]/a).clip(0,1),cv2.COLOR_RGB2HSV); m=(h[...,0]>100)&(h[...,0]<215); h[...,0]=np.where(m,(h[...,0]+d)%360,h[...,0]); return np.dstack([cv2.cvtColor(h,cv2.COLOR_HSV2RGB)*im[...,3:],im[...,3]]).astype(np.float32)
OUT=(.27,.13,.10)
def shape(kind,r,col,seed=0):
    k=(kind,round(r,1),col,seed)
    if k in _c: return _c[k]
    S=4; n=int(r*2.8)+8; o=np.zeros((n*S,n*S),np.uint8); i=o.copy(); m=n*S/2; ow=max(1.6,r*.14)
    def poly(R):
        if kind=='star': return [(m+math.cos(math.radians(j*45-90))*(R if j%2==0 else R*.38)*S,m+math.sin(math.radians(j*45-90))*(R if j%2==0 else R*.38)*S) for j in range(8)]
        if kind=='star5':
            return [(m+math.cos(math.radians(j*36-90))*(R if j%2==0 else R*.55)*S,m+math.sin(math.radians(j*36-90))*(R if j%2==0 else R*.55)*S) for j in range(10)]
        if kind=='heart': return [(m+16*math.sin(t)**3/16*R*S,m-(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16*R*S) for t in np.linspace(0,2*math.pi,60)]
        if kind=='tri': return [(m,m-R*S),(m+R*.95*S,m+R*.72*S),(m-R*.95*S,m+R*.72*S)]
        if kind=='square': return [(m-R*.8*S,m-R*.8*S),(m+R*.8*S,m-R*.8*S),(m+R*.8*S,m+R*.8*S),(m-R*.8*S,m+R*.8*S)]
        if kind=='drop': return [(m+math.sin(t)*R*.72*S*(1-.0*math.cos(t)) if math.cos(t)<0 else m+math.sin(t)*R*.72*S*(1-math.cos(t))**.8,m-math.cos(t)*R*S) for t in np.linspace(0,2*math.pi,50)]
        if kind=='leaf': return [(m+math.sin(t)*R*.55*S,m-math.cos(t)*R*S) for t in np.linspace(0,2*math.pi,40)]
        return [(m+math.cos(t)*R*S,m+math.sin(t)*R*S) for t in np.linspace(0,2*math.pi,48)]
    if kind=='note':
        for q,e in((o,ow),(i,0)):
            cv2.ellipse(q,(int(m-r*.35*S),int(m+r*.62*S)),(int((r*.42+e)*S),int((r*.32+e)*S)),-20,0,360,255,-1); cv2.rectangle(q,(int(m-(r*.03+e)*S),int(m-(r*.9+e)*S)),(int(m+(r*.13+e)*S),int(m+(r*.6)*S)),255,-1); cv2.fillPoly(q,[np.int32([(m,m-(r*.9+e)*S),(m+(r*.75+e)*S,m-(r*.45)*S),(m+(r*.7+e)*S,m+(r*.0+e)*S),(m+r*.1*S,m-(r*.42-e)*S)])],255)
    elif kind=='z':
        for q,e in((o,ow*1.3),(i,0)): cv2.polylines(q,[np.int32([(m-r*.5*S,m-r*.6*S),(m+r*.5*S,m-r*.6*S),(m-r*.5*S,m+r*.6*S),(m+r*.5*S,m+r*.6*S)])],False,255,int((r*.26+2*e)*S))
    elif kind=='puff':
        rg=np.random.RandomState(seed)
        for q,e in((o,ow*.7),(i,0)):
            rg=np.random.RandomState(seed)
            for j in range(6): t=j*math.pi/3; cv2.circle(q,(int(m+math.cos(t+.3)*r*.62*S),int(m+math.sin(t+.3)*r*.46*S)),int((r*(.36+.12*rg.rand())+e)*S),255,-1)
            cv2.circle(q,(int(m),int(m)),int(r*.5*S),255,-1)
    else:
        cv2.fillPoly(o,[np.int32(poly(r+ow))],255); cv2.fillPoly(i,[np.int32(poly(r))],255)
    a=cv2.resize(o,(n,n),interpolation=cv2.INTER_AREA)/255.; b=cv2.resize(i,(n,n),interpolation=cv2.INTER_AREA)/255.; oc=OUT if kind!='puff' else tuple(v*.62 for v in col)
    yy=np.linspace(1.12,.86,n)[:,None]; c=np.dstack([oc[j]*(a-b).clip(0)+np.clip(col[j]*yy,0,1)*b for j in range(3)]+[np.maximum(a,b)]).astype(np.float32); _c[k]=c; return c
def bubble(r,col):
    k=('bub',round(r,1),col)
    if k in _c: return _c[k]
    n=int(r*2.4)+6; y,x=np.mgrid[:n,:n]-(n-1)/2; d=np.hypot(x,y); rim=np.clip(1.4-abs(d-r),0,1); ins=np.clip(r-d+.5,0,1)*(.16+.34*(d/r)**3); hi=np.clip(1-np.hypot(x+r*.35,y+r*.4)/(r*.24),0,1)
    a=np.maximum(np.maximum(rim*.9,ins),hi); c=np.dstack([np.clip(col[j]*(ins+rim*.75)+hi,0,1) for j in range(3)]+[a]); c[...,:3]=np.minimum(c[...,:3],a[...,None]); _c[k]=c.astype(np.float32); return _c[k]
def ringim(r,th,col):
    n=int(r*2+th*2)+6; y,x=np.mgrid[:n,:n]-(n-1)/2; m=np.clip(th/2+.7-abs(np.hypot(x,y)-r),0,1); return np.dstack([m*col[0],m*col[1],m*col[2],m]).astype(np.float32)
def glow(r,col):
    k=('glow',round(r),col)
    if k not in _c:
        n=int(r*2)+2; y,x=np.mgrid[:n,:n]-(n-1)/2; m=np.clip(1-np.hypot(x,y)/r,0,1)**1.8; _c[k]=np.dstack([m*col[0],m*col[1],m*col[2],m]).astype(np.float32)
    return _c[k]
GOLD=(1,.86,.30); PINK=(1,.50,.64); BLUE=(.45,.78,1); WHITE=(1,1,1); SAND=(.96,.84,.62); SNOW=(.93,.97,1); GREEN=(.52,.80,.38); LILAC=(.80,.68,1); MINT=(.62,.95,.85); ORANGE=(1,.62,.25); GREY=(.85,.85,.88); RED=(.95,.35,.35)
class B:
    """one beat"""
    def __init__(s,d,pose,**k): s.d=d; s.pose=str(pose); s.k=k
class Clip:
    def __init__(s,id,name,beats,props=(),fx=(),W=640,H=480,g=52,scale=1,ps={},off={},neck=.47,still=False,water=None):
        s.id,s.name,s.beats,s.props,s.fx,s.W,s.H,s.g,s.scale,s.ps,s.off,s.neck,s.still=id,name,beats,list(props),list(fx),W,H,g,scale,ps,off,neck,still
        s.meta=json.load(open(f'{R}/cut/{id}/meta.json')); s.T=sum(b.d for b in beats); s.N=round(s.T*FPS); s.water=water; s.props.sort(key=lambda p:p.get('z',0))
    def state(s,t):
        """where the animal is at time t"""
        x=y=rot=0.; sc=1.; al=1.; tilt=0.; hue=0.; acc=0; prev=None; pop0=-9
        for i,b in enumerate(s.beats):
            k=b.k; last=t<acc+b.d or i==len(s.beats)-1; u=min(max((t-acc)/b.d,0),1) if last else 1; tl=t-acc
            if prev is not None and prev!=(b.pose,k.get('flip',False)): pop0=acc
            prev=(b.pose,k.get('flip',False)); e=(back if k.get('ez')=='back' else (lambda z:z) if k.get('ez')=='lin' else (lambda z:z*z) if k.get('ez')=='in' else (lambda z:1-(1-z)**2) if k.get('ez')=='out' else sm)(u)
            def tr(n,cur):
                v=k.get(n)
                if v is None: return cur
                if isinstance(v,(int,float)): return lerp(cur,v,e)
                q=(cur if v[0] is None else v[0],)+tuple(v[1:]); m=len(q)-1; z=e*m; j=min(int(z),m-1); return lerp(q[j],q[j+1],sm(z-j) if m>1 else z-j)
            x=tr('x',x); y=tr('y',y); rot=tr('rot',rot); sc=tr('s',sc); al=tr('a',al); tilt=tr('tilt',tilt); hue=tr('hue',hue)
            if last: break
            acc+=b.d
        o=dict(x=x,y=y,rot=rot,s=sc,a=al,hr=tilt,hdx=0,hdy=0,sq=1,fx=1,pose=b.pose,flip=k.get('flip',False),clip=k.get('clip'),lean=0,hue=hue)
        if k.get('breathe',1): o['sq']*=1+.011*k.get('breathe',1)*math.sin(2*math.pi*t*round(s.T/2.4 or 1)/s.T)
        pt=t-pop0
        if 0<=pt<.6 and k.get('pop',1): o['sq']*=1-.085*k.get('pop',1)*math.exp(-pt*8)*math.cos(pt*24)
        if 'hop' in k:
            n,h=k['hop']; z=u*n%1 if u<1 else 0; a=4*z*(1-z); o['y']+=h*a; o['sq']*=(1+.05*a)-.10*max(0,1-min(z,1-z)/.13)*(1 if u<1 else 0)
        if 'walk' in k: n=k['walk']; p=math.pi*u*n; o['rot']+=k.get('wr',5)*math.sin(p); o['y']+=k.get('wh',7)*abs(math.sin(p))
        if 'sway' in k: n,dg=k['sway']; o['lean']+=dg*3*math.sin(2*math.pi*u*n)
        if 'roll' in k: n,dg=k['roll']; o['rot']+=dg*math.sin(2*math.pi*u*n)
        if 'shake' in k: n,px=k['shake']; o['x']+=px*math.sin(2*math.pi*u*n)*math.sin(math.pi*u)**.5
        if 'hshake' in k: n,dg=k['hshake']; o['hr']+=dg*math.sin(2*math.pi*u*n)*math.sin(math.pi*u)**.5
        if 'nod' in k: n,px=k['nod']; o['hdy']+=px*(1-math.cos(2*math.pi*u*n))/2
        if 'bob' in k: n,px=k['bob']; o['y']+=px*math.sin(2*math.pi*u*n)
        if 'pulse' in k: n,am=k['pulse']; o['sq']*=1+am*math.sin(2*math.pi*u*n)
        if 'squash' in k: o['sq']*=lerp(1,k['squash'],math.sin(math.pi*u)) 
        if 'spin' in k: o['fx']=math.cos(2*math.pi*k['spin']*sm(u)); o['fx']=math.copysign(max(abs(o['fx']),.3),o['fx'])
        if 'alt' in k:
            p,hz=k['alt']; 
            if int(tl*hz*2)%2: o['pose']=str(p)
        if 'loop' in k: # (rx,ry,turns) circle in the air starting at the bottom
            rx,ry,n=k['loop'][:3]; an_=2*math.pi*(n*e+(k['loop'][3] if len(k['loop'])>3 else 0)); o['x']+=rx*math.sin(an_); o['y']+=ry*(1-math.cos(an_))
        if k.get('blink'): 
            for bt in (k['blink'] if isinstance(k['blink'],(tuple,list)) else (k['blink'],)):
                if 0<=tl-bt<.13: o['pose']='2'
        return o
    def pval(s,p,t):
        ks=p['keys']; q=ks[0]; 
        if t<=ks[0][0]: return dict(zip('xysra',s.pk(ks[0])))
        for a,b in zip(ks,ks[1:]):
            if a[0]<=t<=b[0]:
                u=(t-a[0])/max(b[0]-a[0],1e-6); A,Bk=s.pk(a),s.pk(b); o=b[2+1] if len(b)>3 and isinstance(b[3],dict) else {}
                e={'lin':u,'in':u*u,'out':1-(1-u)**2,'back':back(u),'bounce':1-abs(math.cos(u*math.pi*2.5))*(1-u)**1.6 if u<1 else 1}.get(o.get('e'),sm(u)); v=[lerp(m,n,e) for m,n in zip(A,Bk)]; v[1]+=o.get('arc',0)*4*u*(1-u); return dict(zip('xysra',v))
        return dict(zip('xysra',s.pk(ks[-1])))
    def pk(s,k): o=k[3] if len(k)>3 else {}; return [k[1],k[2],o.get('s',1),o.get('r',0),o.get('a',1)]
    def frame(s,t):
        c=np.zeros((s.H,s.W,4),np.float32); cx,gy=s.W/2,s.H-s.g; st=s.state(t)
        def prop(p):
            v=s.pval(p,t); sc=v['s']*p.get('s',1)
            if p.get('t') and not p['t'][0]<=t<p['t'][1]: return
            if v['a']<=0 or sc<=.01: return
            if p.get('on'): f=-1 if st['flip'] else 1; v['x']+=st['x']; v['y']+=st['y']
            if 'bob' in p: v['y']+=p['bob'][1]*math.sin(2*math.pi*(t/s.T*p['bob'][0]+p.get('ph',0)))
            if 'swing' in p: v['r']+=p['swing'][1]*math.sin(2*math.pi*(t/s.T*p['swing'][0]+p.get('ph',0)))
            if p.get('im'): im=img(f"{R}/cut/props/{p['im']}.png"); an=p.get('an',(.5,1)); 
            elif p.get('pose'): im=img(f"{R}/cut/{p.get('id',s.id)}/{p['pose']}.png"); an=p.get('an',(.5,1))
            elif p.get('sh')=='bubble': im=bubble(p['r'],p.get('col',BLUE)); an=(.5,.5)
            elif p.get('sh')=='glow': im=glow(p['r'],p.get('col',GOLD)); an=(.5,.5)
            else: im=shape(p['sh'],p['r'],p.get('col',GOLD)); an=(.5,.5)
            warp(c,im,an[0]*im.shape[1],an[1]*im.shape[0],cx+v['x'],gy-v['y'],sc*(-1 if p.get('flip') else 1),sc*p.get('sy',1),v['r'],min(v['a'],1),clip=None if p.get('clip') is None else gy-p['clip'])
        for p in s.props:
            if p.get('z',0)<0: prop(p)
        s.effects(c,t,cx,gy,-1)
        if st['a']>0:
            i=int(st['pose'])-1; m=s.meta[i]; im=img(f"{R}/cut/{s.id}/{st['pose']}.png"); of=s.off.get(st['pose'],(0,0)); im=huerot(im,st['hue']) if abs(st['hue'])>.5 else im; im,P=puppet(im,m['ax'],m['ay'],m['h'],st['hr'],st['hdx'],st['hdy'],s.neck,st['lean'])
            z=s.scale*s.ps.get(st['pose'],1)*st['s']; f=(-1 if st['flip'] else 1)*st['fx']; q=st['sq']
            piv=0 if abs(st['rot'])<14 else .45*m['h'] # small tilts turn on the feet, big ones on the middle
            r=math.radians(st['rot']); X=cx+st['x']+of[0]*z*(1 if f>0 else -1); Y=gy-st['y']+of[1]*z-piv*z*q
            L=np.zeros_like(c) if s.water else c
            warp(L,im,m['ax']+P,m['ay']+P-piv,X,Y,z*f/math.sqrt(q),z*q,st['rot'],st['a'],clip=None if st['clip'] is None else gy-st['clip'])
            if s.water: # sinks out of sight
                lv,dp=s.water[:2]; yy=np.arange(s.H)-(gy-lv); L*=np.clip((dp*.86-yy)/(dp*.4),0,1)[:,None,None].astype(np.float32); over(c,L,0,0)
        if s.water: over(c,s.sea(t,cx,gy),0,0)
        for p in s.props:
            if p.get('z',0)>=0: prop(p)
        s.effects(c,t,cx,gy,1); return c
    def sea(s,t,cx,gy):
        lv,dp,hw=s.water[:3]; col=s.water[3] if len(s.water)>3 else (.36,.74,.93); y,x=np.mgrid[:s.H,:s.W].astype(np.float32); ph=2*math.pi*t/s.T; n=max(1,round(s.T/2))
        top=gy-lv-5*np.sin(x/38+ph*n)-2.5*np.sin(x/17-ph*n*2); d=y-top; e=np.clip((hw-abs(x-cx))/46,0,1); e=e*e*(3-2*e); a=np.clip(d,0,1)*np.clip((dp-d)/(dp*.45),0,1)*.62*e; f=np.clip(1-abs(d-4)/3.2,0,1)*.85*e
        c=np.dstack([np.full(a.shape,v,np.float32) for v in col]); c=c*(1-.18*np.clip(d/dp,0,1))[...,None]; A=a+f*(1-a); rgb=(c*(a*(1-f))[...,None]+f[...,None]); return np.dstack([np.minimum(rgb,A[...,None]),A]).astype(np.float32)
    def effects(s,c,t,cx,gy,layer):
        for f in s.fx:
            kind,t0,x,y=f[:4]; o=f[4] if len(f)>4 else {}; d=o.get('d',.8); u=(t-t0)/d
            if (o.get('z',1)<0)!=(layer<0) or not 0<=u<1: continue
            if o.get('on'): st=s.state(t); x+=st['x']; y+=st['y']
            X,Y=cx+x,gy-y; n=o.get('n',6); r=o.get('r',9)*{'sparkle':1.45,'twinkle':1.4,'puff':1.6,'notes':1.2,'hearts':1.2,'drops':1.2}.get(kind,1); col=o.get('col'); rg=np.random.RandomState(int(t0*97)+int(x)%50+7); fade=min(1,(1-u)*2.5); up=1-(1-u)**2
            if kind=='sparkle':
                for j in range(n): an=2*math.pi*(j/n+.13*rg.rand()); rr=o.get('R',46)*(.55+.6*rg.rand())*up+8; q=r*(.6+.6*rg.rand())*math.sin(math.pi*min(u*1.15+.08,1)); q>1 and warpc(c,shape('star',round(q),col or GOLD),X+math.cos(an)*rr,Y-math.sin(an)*rr*.85,1)
            elif kind=='twinkle':
                for j in range(n): px,py=(rg.rand()-.5)*2*o.get('R',60),(rg.rand()-.5)*2*o.get('Ry',o.get('R',60)); ph=rg.rand()*.5; v=(u-ph)/.5; q=r*(.6+.6*rg.rand())*math.sin(math.pi*v) if 0<v<1 else 0; q>1 and warpc(c,shape('star',round(q),col or GOLD),X+px,Y-py,1)
            elif kind in('hearts','notes','bubbles','zs'):
                for j in range(n):
                    v=(u-j*.18)/(1-.18*(n-1)) if n>1 else u
                    if not 0<=v<1: continue
                    q=r*(.8+.4*rg.rand()); px=X+(j-(n-1)/2)*o.get('gap',16)+7*math.sin(v*7+j*2)+o.get('dx',0)*v; py=Y-o.get('up',70)*v; al=min(1,v*6,(1-v)*4)
                    im=bubble(round(q),col or BLUE) if kind=='bubbles' else shape({'hearts':'heart','notes':'note','zs':'z'}[kind],round(q),(col if not isinstance(col,list) else col[j%len(col)]) or {'hearts':PINK,'notes':LILAC,'zs':BLUE}[kind])
                    warpc(c,im,px,py,al,s=.5+.5*min(1,v*4))
            elif kind=='puff':
                for j in range(n): sd=(j-(n-1)/2)/max(n/2,1); q=r*(.7+.5*rg.rand())*(1-.35*u); warpc(c,shape('puff',round(q),col or SAND,j),X+sd*o.get('R',40)*(.4+.8*up),Y-r*.5-o.get('up',14)*up*(1-abs(sd)*.5)-r*.9*rg.rand(),min(1,(1-u)*1.8))
            elif kind=='drops':
                for j in range(n): an=math.radians(o.get('a0',35)+(180-2*o.get('a0',35))*(j+.5)/n); v=o.get('v',95)*(.75+.5*rg.rand()); px=X+math.cos(an)*v*u; py=Y-(math.sin(an)*v*u*1.7-150*u*u*o.get('gr',1)); warpc(c,shape('drop',max(3,round(r*(.7+.5*rg.rand()))),col or BLUE),px,py,fade)
            elif kind=='ring':
                for j in range(n if 'n' in o else 1):
                    v=u*1.3-j*.15
                    if 0<v<1: q=lerp(o.get('r0',8),o.get('R',50),1-(1-v)**2); warpc(c,ringim(q,o.get('th',4)*(1-.5*v),col or WHITE),X,Y,min(1,(1-v)*1.6),sy=o.get('sy',1))
            elif kind=='fall': # leaves, petals, snow, sand
                for j in range(n): px=X+(rg.rand()-.5)*2*o.get('R',150); ph=rg.rand()*.35; v=(u-ph)/.65; 0<v<1 and warpc(c,shape(o.get('sh','leaf'),round(r*(.75+.5*rg.rand())),(col if not isinstance(col,list) else col[j%len(col)]) or GREEN),px+16*math.sin(v*6+j),Y-o.get('h',330)*(1-v),min(1,(1-v)*6,v*6),rot=rg.rand()*360+140*v)
            elif kind=='glow': warpc(c,glow(o.get('R',70),col or GOLD),X,Y,o.get('a',.7)*math.sin(math.pi*u))
            elif kind=='speed':
                for j in range(n): py=Y-(j-(n-1)/2)*o.get('gap',26); L=o.get('L',60)*(1-u); xx=int(X+o.get('dir',-1)*(20*u+10*rg.rand())); im=np.zeros((8,int(L)+8,4),np.float32); cv2.line(im,(4,4),(4+int(L),4),(1,1,1,1),4,cv2.LINE_AA); warpc(c,im,xx,py,.85*fade)
    def render(s): return [s.frame(i/FPS) for i in range(s.N)]
def warpc(c,im,X,Y,a,s=1,sy=1,rot=0): warp(c,im,(im.shape[1]-1)/2,(im.shape[0]-1)/2,X,Y,s,s*sy,rot,a)
def to8(c): a=c[...,3:]; return (np.dstack([np.where(a>1e-3,c[...,:3]/np.maximum(a,1e-3),0),a]).clip(0,1)*255+.5).astype(np.uint8)
def P(im=None,keys=((0,0,0),),**k): d=dict(im=im,keys=list(keys)); d.update(k); return d
