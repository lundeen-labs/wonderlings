"""play.py: turns painted frames into a loop.
render(id, act, n, seq, size): seq = [(frame number, seconds[, opts])], opts: s scale, r degrees, dx, hop px, src raw name."""
import sys,json,math,os,cv2,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(__file__)); from cut import key,split
NB='/mnt/project-files/animation-pilot/nb'; _c={}
def frames(name,n):
    if name not in _c:
        F=split(key(cv2.imread(f'{NB}/raw/{name}.png')),n); k=320/ (F[0].shape[0]/1.36)     # every cell becomes 320 px
        _c[name]=[cv2.resize(np.dstack([f[...,:3].astype(np.float32)*(f[...,3:]/255.),f[...,3].astype(np.float32)]),None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC) for f in F]
    return _c[name]
def ground(name,n):
    b=[np.where(f[...,3].max(1)>60)[0].max() for f in frames(name,n)]; return float(np.median(b))
def render(id,act,n,seq,src=None,fps=24,W=None,H=None,out=None,breathe=.012):
    src=src or f'{id}-{act}'; T=sum(s[1] for s in seq); N=round(T*fps); fr=[]; S=frames(src,n)[0].shape[0]; g=ground(src,n)
    C=S+140; starts=np.cumsum([0]+[s[1] for s in seq])
    for i in range(N):
        t=i/fps; j=min(len(seq)-1,int(np.searchsorted(starts,t+1e-6,'right')-1)); s=seq[j]; o=s[2] if len(s)>2 else {}
        u=t-starts[j]; im=frames(o.get('src',src),o.get('n',n))[s[0]-1]
        pop=.030*math.exp(-u*16)*math.cos(u*34) if s[1]>.13 and seq[j-1][0]!=s[0] else 0
        br=breathe*math.sin(2*math.pi*t/T*max(1,round(T/1.6)))
        sy=o.get('s',1)*(1+br-pop); sx=o.get('s',1)*(1-br*.6+pop*.8); hop=o.get('hop',0)*math.sin(math.pi*min(1,u/s[1]))
        po=seq[j-1][2] if len(seq[j-1])>2 and j>0 else {}; e=1-(1-min(1,u/.14))**3; mix=lambda k:po.get(k,0)+(o.get(k,0)-po.get(k,0))*e
        r=math.radians(mix('r')); cx=S/2
        A=np.array([[sx*math.cos(r),-sy*math.sin(r)],[sx*math.sin(r),sy*math.cos(r)]]); d=np.array([C/2+mix('dx'),g+90-hop])-A@np.array([cx,g])
        fr.append(cv2.warpAffine(im,np.dstack([A,d[:,None]]).reshape(2,3) if 0 else np.hstack([A,d[:,None]]),(C,C),flags=cv2.INTER_LINEAR))
    a=np.max([f[...,3] for f in fr],0); ys,xs=np.where(a>12); x0,x1,y0,y1=max(0,xs.min()-6),min(C,xs.max()+7),max(0,ys.min()-6),min(C,ys.max()+7)
    L=[]
    for f in fr:
        f=f[y0:y1,x0:x1]; al=np.clip(f[...,3:],0,255); rgb=np.where(al>0,f[...,:3]*255/np.maximum(al,1),0)
        L.append(Image.fromarray(np.dstack([np.clip(rgb,0,255)[...,::-1],al]).astype(np.uint8),'RGBA'))
    d=out or f'{NB}/out/{id}'; os.makedirs(d,exist_ok=True); p=f'{d}/{id}-{act}'
    L[0].save(p+'-loop-24fps.webp',save_all=True,append_images=L[1:],duration=[round(1000*(i+1)/fps)-round(1000*i/fps) for i in range(N)],loop=0,quality=88,method=4)
    L[0].save(p+'-still.webp',quality=90)
    k=L[::2]; c=math.ceil(math.sqrt(len(k))); w,h=k[0].size; sh=Image.new('RGBA',(c*w,math.ceil(len(k)/c)*h))
    for i,m in enumerate(k): sh.paste(m,(i%c*w,i//c*h))
    sh.save(p+'-sheet-12fps.webp',quality=90,method=4); json.dump(dict(fps=12,frames=len(k),columns=c,width=w,height=h),open(p+'-sheet-12fps.json','w'))
    return L
def contact(L,p,k=12):
    w,h=L[0].size; f=250/h; W=[]
    for i in range(k):
        m=L[i*len(L)//k]; b=Image.new('RGBA',m.size,(200,225,245,255)); b.alpha_composite(m); W.append(b.resize((int(w*f),250)).convert('RGB'))
    o=Image.new('RGB',(W[0].width*6,250*math.ceil(k/6))); [o.paste(m,(i%6*m.width,i//6*250)) for i,m in enumerate(W)]; o.save(p)
