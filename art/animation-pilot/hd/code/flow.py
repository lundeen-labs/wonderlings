"""flow.py <animal> [movement ...]: turns painted steps into fluid movements, 30 different pictures a second.
raw/<id>-<sheet>.webp -> moves/<id>/<movement>.webp (atlas, trimmed) + moves/<id>/<id>.json (Godot data) + report.json
Steps: cut, put the feet on one line, drop a step that jumps, work out how far things move between steps, give bigger steps more time, draw the pictures in between, score every one of them."""
import os,sys,json,math,cv2,numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from hd import frames,un; from make import shift,foot,still; from moves import SHEETS,NAMES,ACT,WAY,OLD,NEWNAMES; from animals import A
import inb,torch
HD=os.path.dirname(HERE); S=820; OUT=820; FPS=30; FOOT=.90
# seconds, loop, hold = {step: extra seconds}; steps are counted inside the movement, from 1
T={'tap':(1.35,0,{17:.15}),'follow':(1.0,0,{}),'nod':(1.0,0,{8:.08}),'try_again':(2.3,0,{11:.25,18:.3}),'tickle':(2.0,0,{}),'your_turn':(2.2,0,{9:.15,17:.4}),'point':(1.5,0,{}),'hint':(2.4,0,{14:.3}),
 'welcome':(2.2,0,{}),'show_how':(2.1,0,{}),'you_can_do_it':(1.8,0,{16:.2}),'slow_breath':(2.6,0,{12:.4}),'proud':(2.5,0,{16:.3}),'clap':(.6,1,{}),'jump':(1.35,0,{}),'dance':(3.0,0,{}),'notebook':(3.4,0,{20:.4}),'surprise':(2.0,0,{15:.3}),'idle':(4.6,1,{}),'signature':(4.4,0,{}),'act':(4.0,0,{}),'point_left':(1.0,0,{}),'point_right':(1.0,0,{})}
# third method: seconds for the way out (to the turn), seconds for the part after the turn, seconds of rest at the far end
TW={'try_again':(1.25,0,.35),'tickle':(.7,1.2,0),'your_turn':(1.1,0,.45),'point_left':(.7,0,.35),'point_right':(.7,0,.35),'hint':(.75,1.0,.1),'welcome':(.65,.9,.05),'show_how':(.65,1.35,.1),'you_can_do_it':(.7,.8,.1),'slow_breath':(1.7,0,.4),'clap':(.32,0,0),'proud':(.7,1.4,.1),'jump':(.8,0,.03),'dance':(.75,0,.04),'notebook':(1.2,.8,.2),'surprise':(.75,.7,.25)}
AIR={'jump':range(8,18),'signature':range(1,26),'dance':range(10,20),'idle':(),'act':()}
def comp(f,bg=(150,190,150)): return f[...,:3]+np.array(bg,np.float32)*(1-f[...,3:]/255)
def pair(a,b,t=.5,ens=False):
    X,h,w=inb.T(a); Y,_,_=inb.T(b); fl,m,mg=inb.net()(torch.cat((X,Y),1),float(t),[8,4,2,1],ensemble=ens); return fl[3][0,:,:h,:w].numpy(),m[0,0,:h,:w].numpy(),mg[2][0][0,3:7,:h,:w].numpy().transpose(1,2,0)*255,mg[2][1][0,3:7,:h,:w].numpy().transpose(1,2,0)*255
def dist(a,b):
    """how far the drawing moves between two steps, in pixels of the 640 frame"""
    k=.4*640/S; g=lambda f:cv2.resize(f,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); f,_,_,_=pair(g(a),g(b)); v=np.hypot(f[2]-f[0],f[3]-f[1])/k*640/S; al=(g(a)[...,3]+g(b)[...,3])>128
    return float(np.sqrt((v[al]**2).mean()))+float(np.abs(comp(g(a))-comp(g(b)))[al].mean())*.12
def mid(a,b,t):
    fl,m,w0,w1=pair(a,b,t,True); w0,w1=w0.clip(0,255),w1.clip(0,255); 
    q=np.clip(m,1e-4,1-1e-4); l=np.log(q/(1-q))*2.2; m2=1/(1+np.exp(-l)); m2=cv2.GaussianBlur(m2.astype(np.float32),(0,0),1.0)[...,None]     # choose one side instead of blending two half-pictures
    o=w0*m2+w1*(1-m2); c=np.abs(comp(w0)-comp(w1)).max(2)*4*m2[...,0]*(1-m2[...,0]); al=np.maximum(w0[...,3],w1[...,3])>60
    bad=cv2.GaussianBlur((c*al).astype(np.float32),(0,0),5); return o,float(bad.max())
def crisp(f): g=cv2.cvtColor(comp(f).astype(np.float32),cv2.COLOR_BGR2GRAY); al=cv2.erode((f[...,3]>200).astype(np.uint8),np.ones((9,9),np.uint8))>0; return float(np.abs(cv2.Laplacian(g,cv2.CV_32F))[al].mean())
def sharpen(o,a,b):
    """a picture drawn in between comes out a little softer than the painted ones beside it: bring it back to the same crispness"""
    want=(crisp(a)+crisp(b))/2; best=o; k=0
    bl=cv2.GaussianBlur(o,(0,0),1.1)
    for _ in range(6):
        if crisp(best)>=want*.97 or k>=.9: break
        k+=.15; best=np.dstack(((o[...,:3]+k*(o[...,:3]-bl[...,:3])).clip(0,None),o[...,3])); best[...,:3]=np.minimum(best[...,:3],best[...,3:])
    return best
_f={}
def keys(a,sheet):
    if (a,sheet) not in _f:
        F,I,C=frames(f'{HD}/raw/{sheet if "fix" in sheet else a+"-"+sheet}.webp',out=S); src=F[0]
        if 'fix' in sheet: src=frames(f'{HD}/raw/{a}-{sheet.split("-",1)[1]}.webp',out=S)[0][0]      # a repair sheet is drawn at the size of the sheet it repairs
        if sheet!='rest' and os.path.exists(f'{HD}/raw/{a}-rest.webp'): F=match(F,src,keys(a,'rest')[0])
        _f[(a,sheet)]=F
    return _f[(a,sheet)]
def box(f): ys,xs=np.where(f[...,3]>60); return ys.min(),ys.max(),xs.min(),xs.max()
def match(F,src,ref):
    """same size and place as the resting pose, so nothing grows, shrinks or hops when one movement hands over to the next"""
    a,b=box(src),box(ref); k=((b[1]-b[0])/(a[1]-a[0])+(b[3]-b[2])/(a[3]-a[2]))/2; k=k if .8<k<1.25 else 1.0
    M=np.float32([[k,0,(b[2]+b[3])/2-k*(a[2]+a[3])/2],[0,k,b[1]-k*a[1]]]); return [cv2.warpAffine(f,M,(f.shape[1],f.shape[0]),flags=cv2.INTER_CUBIC).clip(0,255) for f in F]
def split(a,s):
    if s in NAMES and f'{a}-{s}' not in OLD and all(x in WAY for x in NEWNAMES[s]): return [(x,range(25)) for x in NEWNAMES[s]]
    if s in NAMES:
        n=NAMES[s]; k=SHEETS[s]; return [(n[0],range(0,k if len(n)>1 else 25))]+([(n[1],range(k,25))] if len(n)>1 else [])
    i=int(s[3:])-1; return [('act:'+ACT[a][i]['id'],range(25))]
def ground(F,name):
    kind=name.split(':')[0]; ft=[foot(f) for f in F]; g=np.median([ft[0],ft[-1]]) if kind not in('follow','point','clap') else np.median(ft); air=AIR.get(kind,())
    return [shift(f,0,S*FOOT-(ft[i] if (i+1) not in air and (kind not in AIR or abs(ft[i]-g)<S*.03) else g)) for i,f in enumerate(F)]
FIX=os.path.join(HD,'fixes.json')   # {"beaker/jump":[[first step, last step, fix sheet, row, [cells]], ..., ["drop", step, ...], ["bad", picture, ...]]}: painted steps that go between two painted steps
def fixes(a,name): return json.load(open(FIX)).get(f'{a}/{name}',[]) if os.path.exists(FIX) else []
def mirror(a,name,F):
    """["mirror", step, ...]: a step that was painted facing the other way is turned back round, feet on the same spot"""
    m={x-1 for f in fixes(a,name) if f[0]=='mirror' for x in f[1:]}
    def fx_(f): y0,y1,_,_=box(f); xs=np.where(f[int(y1-(y1-y0)*.05):y1+1,:,3]>60)[1]; return (xs.min()+xs.max())/2
    if not m: return F
    F=list(F)
    for i in m: g=np.ascontiguousarray(F[i][:,::-1]); F[i]=shift(g,fx_(F[0])-fx_(g),0)
    return F
def smooth(a,name,F):
    kind=name.split(':')[0]; sec,loop,hold=T[kind]; F=mirror(a,name,F); F=ground(F,name); pt=[f[1:] for f in fixes(a,name) if f[0]=='path']
    if pt: F=[F[i-1] for i in pt[0]]; hold={pt[0].index(k)+1:v for k,v in hold.items() if k in pt[0]}      # ["path", step, ...]: the painted steps in another order, for instance back the way it came; every other fix then counts along this order
    idx=list(range(len(F))); drop=[]; fx=[f for f in fixes(a,name) if f[0] not in('mirror','path')]; skip={x for f in fx if f[0]=='skip' for x in f[1:]}; bad_={x-1 for f in fx if f[0]=='bad' for x in f[1:]}; fx=[f for f in fx if f[0] not in('skip','bad')]
    if fx:
        N=[]; H={}; i=0; out_=[y for x in fx if x[0]=='drop' for y in x[1:]]; fx=[x for x in fx if x[0]!='drop']
        while i<len(F):
            if i+1 in out_: i+=1; continue
            N.append(F[i]); 
            if i+1 in hold: H[len(N)]=hold[i+1]
            q=[x for x in fx if x[0]==i+1]
            if q:
                z=q[0][1]; K=[keys(a,x[2])[(x[3]-1)*5+c-1] for x in q for c in (x[4] if len(x)>4 else [1,2,3,4,5])]; fa,fb=foot(F[i]),foot(F[z-1])
                for n,k in enumerate(K): t=(n+1)/(len(K)+1); N.append(shift(k,0,fa+(fb-fa)*t-foot(k)))
                i=z-1
            else: i+=1
        F=N; hold=H; idx=list(range(len(F)))
    d=[dist(F[i],F[i+1]) for i in range(len(F)-1)]
    i=1
    while i<len(idx)-1:                                                          # a step that jumps out and back again
        x,y,z=idx[i-1],idx[i],idx[i+1]; dd=dist(F[x],F[z]); e=dist(F[x],F[y])+dist(F[y],F[z])
        if e>3.2*dd+5 and kind not in('clap','signature') and (y+1) not in hold: drop.append(y+1); idx.pop(i)
        else: i+=1
    G=[F[i] for i in idx]; 
    if loop: G.append(G[0])
    d=np.array([dist(G[i],G[i+1]) for i in range(len(G)-1)]); w=.30/len(d)+.70*(d**.65)/max(1e-6,(d**.65).sum()); dur=sec*w
    for i in range(len(d)): dur[i]=max(dur[i],1/FPS)
    out=[G[0]]; seq=[]; rep=[]
    # time line
    for i in range(len(d)):
        h=hold.get(idx[i]+1,0) if i<len(idx) else 0; n=max(1,int(round(dur[i]*FPS))); ahead=0; seq+= [len(out)-1]*(1+int(round(h*FPS)))
        for j in range(1,n):
            if idx[i]+1 in skip:                                                # looked at and not clean: show the nearest painted step instead
                if j/n<=.5: seq.append(len(out)-1)
                else: ahead+=1
                continue
            o,b=mid(G[i],G[i+1],j/n); o=sharpen(o,G[i],G[i+1]); out.append(o); seq.append(len(out)-1); rep.append((idx[i]+1,round(j/n,2),round(b,1),len(out)))
        out.append(G[i+1]); seq+=[len(out)-1]*ahead
    if loop: out.pop()
    else: seq+=[len(out)-1]*2
    if bad_:                                                                       # pictures looked at and turned down: their time goes to the good ones on either side
        q=list(seq); i=0
        while i<len(q):
            if seq[i] in bad_:
                e=i
                while e+1<len(q) and seq[e+1] in bad_: e+=1
                for z in range(i,e+1): q[z]=seq[i-1] if (z-i)<(e-i+1)/2 and i else seq[e+1]
                i=e
            i+=1
        good=[i for i in range(len(out)) if i not in bad_]; new={g:n for n,g in enumerate(good)}; out=[out[g] for g in good]; seq=[new[x] for x in q]
    return out,seq,dict(name=name,painted=len(idx),dropped=drop,frames=len(out),seconds=round(len(seq)/FPS,2),biggest_step=round(float(d.max()),1),worst=sorted(rep,key=lambda r:-r[2])[:4])
def there_and_back(a,name,K,R0):
    """third method: the painted steps show the way out; the way back is the same pictures backwards. No picture is stored twice."""
    global T
    o,q,reps=[],[],[]
    for z,(cells,turn) in enumerate(WAY[name]):
        fx=[[f[0],*[(x-(100*z if f[0]!='mirror' else 0)) for x in f[1:]]] if f[0] in('bad','drop','skip') else f for f in fixes(a,name) if f[0]=='mirror' or z==(f[1]//100 if f[0] in('bad','drop','skip') else 0)]      # the second part counts from 101
        out_t,after,rest_=TW[name]; tn=cells.index(turn)+1; F=[R0 if c==0 or (c==1 and name!='clap') else K[c-1] for c in cells]
        m={x for f in fx if f[0]=='mirror' for x in f[1:]}
        for i,c in enumerate(cells):
            if c in m: y0,y1,_,_=box(F[i]); mx=lambda f:(lambda xs:(xs.min()+xs.max())/2)(np.where(f[int(box(f)[1]-(box(f)[1]-box(f)[0])*.05):box(f)[1]+1,:,3]>60)[1]); g=np.ascontiguousarray(F[i][:,::-1]); F[i]=shift(g,mx(R0)-mx(g),0)
        ft=[foot(f) for f in F]; g0=S*FOOT; h=box(R0)[1]-box(R0)[0]
        if name=='jump': lo=np.median(ft[:14]); F=[shift(f,0,g0-(ft[i] if i<14 or abs(ft[i]-lo)<h*.03 else lo)) for i,f in enumerate(F)]
        else: F=[shift(f,0,g0-ft[i]) for i,f in enumerate(F)]
        if turn!=cells[-1]: F[-1]=F[tn-1]
        drop={x for f in fx if f[0]=='drop' for x in f[1:]}; skip={x for f in fx if f[0]=='skip' for x in f[1:]}; bad_={x-1 for f in fx if f[0]=='bad' for x in f[1:]}
        idx=[i for i in range(len(F)) if i+1 not in drop]; G=[F[i] for i in idx]; d=np.array([dist(G[i],G[i+1]) for i in range(len(G)-1)]); t0=[i for i in range(len(G)-1) if idx[i]+1<tn]; t1=[i for i in range(len(G)-1) if idx[i]+1>=tn]; dur=np.zeros(len(d))
        for L,sec in((t0,out_t),(t1,after)):
            if L: w=d[L]**.65; w=.30/len(L)+.70*w/max(1e-6,w.sum()); dur[L]=np.maximum(sec*w,1/FPS)
        # soft start and soft stop on the way out
        if name not in('clap','jump') and len(t0)>4: e=np.ones(len(t0)); e[0]=e[-1]=1.6; e[1]=e[-2]=1.25; dur[t0]*=e
        P=[G[0]]; seq=[]; at={}
        for i in range(len(d)):
            at[idx[i]+1]=len(seq); n=max(1,int(round(dur[i]*FPS))); ahead=0; seq.append(len(P)-1)
            for j in range(1,n):
                if idx[i]+1 in skip:
                    if j/n<=.5: seq.append(len(P)-1)
                    else: ahead+=1
                    continue
                x,b=mid(G[i],G[i+1],j/n); P.append(sharpen(x,G[i],G[i+1])); seq.append(len(P)-1); reps.append((idx[i]+1+100*z,round(j/n,2),round(b,1),len(P)+100*z))
            if i==len(d)-1 and turn!=cells[-1]: P_end=seq[at[max(k for k in at if k<=tn)]]; seq+=[P_end]*(ahead+1)
            else: P.append(G[i+1]); seq+=[len(P)-1]*ahead
        if turn==cells[-1]: seq.append(len(P)-1); cut=len(seq)-1
        else: cut=at[max(k for k in at if k<=tn)]
        if bad_:
            good=[i for i in range(len(P)) if i not in bad_]; near=lambda x:min(good,key=lambda g:abs(g-x)); new={g:n for n,g in enumerate(good)}; seq=[new[near(x)] for x in seq]; P=[P[g] for g in good]
        full=seq+[seq[-1]]*int(round(rest_*FPS))+seq[:cut][::-1]
        if name=='clap': full=full[:-1]
        q+=[x+len(o) for x in full]; o+=P; big=float(d.max())
    return o,q,dict(name=name,painted=sum(len(c) for c,_ in WAY[name]),dropped=[],frames=len(o),seconds=round(len(q)/FPS,2),biggest_step=round(big,1),worst=sorted(reps,key=lambda r:-r[2])[:4],way='there and back')
def save(a,name,out,seq,loop):
    d=f'{HD}/moves/{a}'; os.makedirs(d,exist_ok=True); al=np.max([f[...,3] for f in out],0); ys,xs=np.where(al>8); x0,x1,y0,y1=max(0,xs.min()-4),min(S,xs.max()+5),max(0,ys.min()-4),min(S,ys.max()+5)
    k=OUT/S; w,h=int(round((x1-x0)*k)),int(round((y1-y0)*k)); n=len(out); c=max(1,min(n,4096//w)); 
    while c>1 and math.ceil(n/(c-1))*h<=c*w: c-=1
    at=Image.new('RGBA',(c*w,math.ceil(n/c)*h))
    for i,f in enumerate(out): at.paste(un(f[y0:y1,x0:x1] if OUT==S else cv2.resize(f[y0:y1,x0:x1],(w,h),interpolation=cv2.INTER_AREA)),(i%c*w,i//c*h))
    fn=name.replace(':','_').replace('.','_')+'.webp'; at.save(f'{d}/{fn}',quality=int(os.environ.get('Q',80)),alpha_quality=90,method=5)
    return dict(sheet=fn,columns=c,w=w,h=h,x=round((x0-S/2)*k,1),y=round((y0-S*FOOT)*k,1),count=n,play=seq,fps=FPS,loop=bool(loop))
SUB={'inchy':{14:15},'kip':{14:12}}   # mouth shapes that came out wrong in the painted sheet, and the one to use instead
STEP={'kip','hummy','palette'}
LONG={'kip','hummy'}   # a beak that reaches outside the head: the talking rows are used whole
def rest(a,J,R,only=None):
    """blink, looks and mouth shapes: only the face changes, the body is one picture; breathing is drawn in between"""
    F=[shift(f,0,S*FOOT-foot(f)) for f in keys(a,'rest')]
    for r in (range(5,10),range(10,16)):                                         # a row drawn a little larger or lower than the first: same size and place as the resting picture
        p,q=box(F[r[0]]),box(F[0])
        if max(abs(u-v) for u,v in zip(p,q))>3:
            for i,f in zip(r,match([F[i] for i in r],F[r[0]],F[0])): F[i]=shift(f,0,S*FOOT-foot(f))
    for i in range(1,16):                                                        # some sheets drift sideways from picture to picture: line each one up on its own
        p,q=box(F[i]),box(F[0])
        if i>3 and (abs(p[2]-q[2])>3 and abs(p[3]-q[3])>3): F[i]=shift(F[i],(q[2]+q[3]-p[2]-p[3])/2,0)
    for x,y in SUB.get(a,{}).items(): F[x]=F[y]
    e=still(F,[4,5,6,7,8,9]); m=still(F,[10,11,12,13,14]) if a not in LONG else 0; B=F[0]; b=still(F,[0,10]) if a not in LONG else 0
    E=(cv2.GaussianBlur(np.abs(F[4][...,:3]-F[0][...,:3]).max(2),(0,0),2.2)>26).astype(np.uint8); w=cv2.GaussianBlur(cv2.dilate(cv2.morphologyEx(E,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)),np.ones((19,19),np.uint8)).astype(np.float32),(0,0),4)[...,None]
    for i in (5,6,7,8,9): F[i]=F[i]*w+F[0]*(1-w)                               # looks and blinks change the eyes and nothing else
    def seqs(name,path,n,loop=0,hold={}):
        out=[path[0]]; q=[]; w=[]
        for i in range(len(path)-1):
            q+=[len(out)-1]*(1+hold.get(i,0))
            for j in range(1,n): o,s=mid(path[i],path[i+1],j/n); out.append(o); q.append(len(out)-1); w.append(s)
            out.append(path[i+1])
        if loop: out.pop()
        else: q+=[len(out)-1]
        no={x-1 for f in fixes(a,name) if f[0]=='bad' for x in f[1:]}                # pictures looked at and turned down
        if no: good=[i for i in range(len(out)) if i not in no]; q=[min(good,key=lambda g:abs(g-x)) for x in (q or range(len(out)))] if q else q; new={g:n for n,g in enumerate(good)}; q=[new[x] for x in q]; out=[out[g] for g in good]
        J[name]=save(a,name,out,q,loop); R.append(dict(name=name,frames=len(out),seconds=round(len(q)/FPS,2),worst=[max(w) if w else 0]))
    if not only:
        seqs('blink',[F[0],F[5],F[4],F[5],F[0]],2)
        seqs('look',[F[6],F[0],F[7]],4); seqs('look_up_down',[F[8],F[0],F[9]],4)
        # breathing is one picture bent very gently: feet still, chest fills, head rides up. In-between drawing is too coarse for a move this small.
        y0,y1,x0,x1=box(F[0]); H=y1-y0; n=84; X,Y=np.meshgrid(np.arange(S,dtype=np.float32),np.arange(S,dtype=np.float32)); cx=(x0+x1)/2; u=np.clip((y1-Y)/H,0,1); sm=lambda q:q*q*(3-2*q); B_=[]
        for i in range(n//2+1):
            v=(1-math.cos(2*math.pi*i/n))/2; up=sm(np.clip(u/.45,0,1))*.016*H*v; wide=1+.018*v*np.exp(-((u-.28)/.16)**2); B_.append(F[0] if i==0 else cv2.remap(F[0],(cx+(X-cx)/wide).astype(np.float32),(Y+up).astype(np.float32),cv2.INTER_CUBIC).clip(0,255))
        J['breathe']=save(a,'breathe',B_,list(range(n//2+1))+list(range(n//2-1,0,-1)),1); R.append(dict(name='breathe',frames=n//2+1,seconds=round(n/FPS,2),worst=[0]))
    # mouth: always through the small open shape, so a closed mouth never melts straight into a round one; a long beak opens step by step
    seqs('talk',[F[i] for i in ((10,11,13,12,11,10,11,14,11,12,11,10) if a not in STEP else (10,11,12,13,12,11,10,11,12,11,10))],3 if a not in STEP else 2,1)
def run(a,only=None):
    J={}; R=[]; p=f'{HD}/moves/{a}/{a}.json'
    if os.path.exists(p): J=json.load(open(p))['moves']; R=[r for r in json.load(open(f'{HD}/moves/{a}/report.json'))]
    if (not only or 'rest' in only) and os.path.exists(f'{HD}/raw/{a}-rest.webp'): R=[r for r in R if r['name'] not in('blink','look','look_up_down','breathe','talk')]; rest(a,J,R)
    if only and 'talk' in only: R=[r for r in R if r['name']!='talk']; rest(a,J,R,'talk')
    for s in list(NAMES)+[f'act{i+1}' for i in range(len(ACT[a]))]:
        if not os.path.exists(f'{HD}/raw/{a}-{s}.webp') or (only and s not in only): continue
        K=keys(a,s)
        for name,r in split(a,s):
            if name in WAY and f'{a}-{s}' not in OLD:
                o,q,rep=there_and_back(a,name,K,keys(a,'rest')[0]); J[name]=save(a,name,o,q,name=='clap'); rep['sheet']=s; R=[x for x in R if x['name']!=name]+[rep]; print(rep,flush=True); continue
            X=[K[i] for i in r]
            if name.split(':')[0] not in('follow','point','clap') and os.path.exists(f'{HD}/raw/{a}-rest.webp'): e=keys(a,'rest')[0]; X[0]=e; X[-1]=e          # starts and ends on exactly the resting picture
            o,q,rep=smooth(a,name,X); J[name]=save(a,name,o,q,T[name.split(':')[0]][1]); rep['sheet']=s; R=[x for x in R if x['name']!=name]+[rep]; print(rep,flush=True)
    os.makedirs(f'{HD}/moves/{a}',exist_ok=True); json.dump(dict(id=a,size=OUT,foot='x and y are measured from the point between the feet',moves=J),open(p,'w')); json.dump(R,open(f'{HD}/moves/{a}/report.json','w'),indent=0)
if __name__=='__main__': run(sys.argv[1],sys.argv[2:] or None)
