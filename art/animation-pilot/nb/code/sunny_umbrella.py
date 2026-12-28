"""Sunny's umbrella loop: the painted body and faces stay; the umbrella is one layer (painted canopy, drawn pole and
underside) moved in code, so the pole runs unbroken from the hand to the canopy. No new pictures needed.
python3 sunny_umbrella.py [out folder]"""
import sys; sys.path.insert(0,'/mnt/project-files/animation-pilot/nb/code'); from play import *; import play
F=[f.astype(np.float32) for f in split(key(cv2.imread(NB+'/raw/sunny-signature.png')),5)]
PAD=70; H=F[0].shape[0]; K=320/(H/1.36); DARK=(28,28,112); UNDER=(48,80,200)
roll=lambda f,dx,dy: np.roll(f,(dy,dx),(0,1))
pm=lambda f: np.dstack([f[...,:3]*f[...,3:]/255,f[...,3]])
over=lambda b,t: t+b*(1-t[...,3:]/255)
def aa(draw,w,h):                                                        # smooth mask drawn at 8x
    m=np.zeros((h*8,w*8),np.uint8); draw(m); return cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
P=lambda pts: (np.array(pts,np.float32)*8).round().astype(np.int32)
# body: frame 9 without the closed umbrella (edge of the head from frame 25)
q=np.zeros((H,H),bool); q[:256,:142]=1; q[235:256,:150]=1
def clean(i): b=F[i].copy(); b[q]=F[24][q]; return b
B=clean(8); BIG=[(143,178),(152,152),(172,147),(196,150),(210,170),(226,150),(250,147),(272,152),(281,178),(287,205),(278,232),(250,248),(174,248),(148,232),(138,205)]
def face(src,dx,dy,pts=[(146,178),(160,166),(196,166),(210,172),(224,166),(262,166),(277,178),(284,205),(276,228),(250,240),(174,240),(148,228),(140,205)]):
    m=cv2.GaussianBlur(aa(lambda m:cv2.fillPoly(m,[P(pts)],255),H,H),(0,0),2.2)[...,None]
    o=B.copy(); o[...,:3]=o[...,:3]*(1-m)+roll(F[src-1],dx,dy)[...,:3]*m; return o
BODY=dict(calm=B,wide=face(8,0,0,BIG),joy=face(6,0,0,BIG),laugh=face(18,0,-7),rest=face(20,2,-5))
# canopy: painted front from frame 18, drawn underside; all in frame 18's own coordinates
LOW=[(78,139),(83,141.5),(88,140.5),(92,136),(100,128),(110,125),(122,124.6),(133,126.2),(143,130.5),(142,134),(144,137),(148,137.3),(151,134),(153,130.6),(165,127.6),(182,126),(200,128),(218,132),(232,137.4),(244,145),(245.5,150),(250,153.6),(253.6,150),(255,147),(265,145.6),(278,147.2),(290,152.6),(300,160),(306,166.5),(307,171),(311,174.5),(317,172),(330,150),(330,50),(70,50)]
front=pm(F[17]); front*=aa(lambda m:cv2.fillPoly(m,[P(LOW)],255),H,H)[...,None]
def quad(a,c,b,n=14): return [tuple((1-t)**2*np.array(a)+2*t*(1-t)*np.array(c)+t*t*np.array(b)) for t in np.linspace(0,1,n)]
rim=quad((86,136),(114,136),(127,159))+quad((127,159),(182,150),(240,175))+quad((240,175),(276,163),(311,169))
under=np.zeros((H,H,4),np.float32)
def put(m,col): global under; under=over(under,np.dstack([m*c for c in col]+[m*255]))
put(aa(lambda m:cv2.fillPoly(m,[P(rim+[(300,150),(250,130),(200,115),(147,118),(100,120)])],255),H,H),UNDER)
put(aa(lambda m:[cv2.line(m,*map(tuple,P([(199,124),e])),255,12) for e in ((127,159),(240,175))],H,H)*.75,DARK)
put(aa(lambda m:cv2.polylines(m,[P(rim)],False,255,22,cv2.LINE_AA),H,H),DARK)
for e in ((127,159),(240,175)):
    put(aa(lambda m:cv2.circle(m,tuple(P([e])[0]),30,255,-1),H,H),DARK); put(aa(lambda m:cv2.circle(m,tuple(P([e])[0]),16,255,-1),H,H),(176,180,190))
AX=np.array([199.,130.]); TILT=-11.; HAND=np.array([126.6,262.]); LEN=150.; SC=1.32
def warp(im,M): return cv2.warpAffine(im,M,(H+2*PAD,H+2*PAD),flags=cv2.INTER_CUBIC)
def pad(f): return cv2.copyMakeBorder(f,PAD,PAD,PAD,PAD,cv2.BORDER_CONSTANT,value=(0,0,0,0))
def compose(body,lean=3.,opn=1.):
    r=math.radians(lean); up=np.array([math.sin(r),-math.cos(r)]); top=HAND+up*LEN*min(1,.72+.3*opn); a=math.radians(lean+TILT)
    R=lambda t:np.array([[math.cos(t),-math.sin(t)],[math.sin(t),math.cos(t)]])
    # squeeze across the pole while opening
    A=R(r)@np.diag([SC*opn,SC*(1+.18*(1-min(opn,1)))])@R(math.radians(TILT)); M=np.hstack([A,(top+PAD-A@AX)[:,None]])
    S=H+2*PAD; h=HAND+PAD; e=top+up*14+PAD
    pole=np.zeros((S,S,4),np.float32); n=np.array([-up[1],up[0]])
    for off,w,col in ((0,9.4,DARK),(0,5.6,(158,152,160)),(-1.3,1.8,(205,200,206))):
        m=aa(lambda m:cv2.line(m,*[tuple(int(v) for v in p) for p in P([h+n*off,e+n*off])],255,int(w*8)),S,S); pole=over(pole,np.dstack([m*c for c in col]+[m*255]))
    b=pad(pm(BODY[body])); o=over(np.clip(warp(under,M),0,255),b); o=over(o,pole)
    hand=b.copy(); hand[:PAD+254]=0; hand[:,:PAD+100]=0; hand[:,PAD+170:]=0; o=over(o,hand)      # fist in front of the pole
    fr=np.clip(warp(front,M),0,255); fr[...,:3]=np.minimum(fr[...,:3],fr[...,3:]); return over(o,fr)
if __name__=='__main__':
    L=[pad(pm(f)) for f in F]; seq=[]; add=lambda im,d,**o:(L.append(im),seq.append((len(L),d,o)))
    seq+= [(1,.35),(2,.2),(3,.5),(4,.3),(5,.5),(6,.35),(7,.22),(8,.3)]
    f=1/24
    for lean,o in ((-6,.22),(-4,.55),(0,.95),(4,1.10),(5,1.05),(4,.98)): add(compose('wide',lean,o),f)
    n=0
    for body,d in (('wide',.3),('joy',.55),('laugh',.9),('calm',.75),('rest',.85),('calm',.35)):
        for _ in range(round(d*24)):
            u=n/(3.7*24); add(compose(body,3+3.6*math.sin(2*math.pi*u*2+math.pi*.1)*min(1,(1-u)*5),1+.015*math.sin(2*math.pi*u*4)),f); n+=1
    for lean,o in ((2,1.04),(0,.9),(-3,.55),(-6,.22)): add(compose('calm',lean,o),f)
    seq+=[(9,.25),(24,.2),(25,.35)]
    play._c['sunny-umbrella']=[cv2.resize(i,None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC) for i in L]
    out=sys.argv[1] if len(sys.argv)>1 else None
    R=render('sunny','signature',5,seq,src='sunny-umbrella',out=out); print(len(R),R[0].size); contact(R,'/tmp/n/ct.png',24)
    i=[r for r in range(len(R)) if 62<=r<=73 or 160<=r<=165]; contact([R[k] for k in i],'/tmp/n/open.png',18); contact([R[k] for k in (72,80,90,110,125,140)],'/tmp/n/z.png',6)
