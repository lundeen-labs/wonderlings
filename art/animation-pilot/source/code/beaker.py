from anim import *
FPS=24
raw={k:load('beaker_'+k) for k in ['neutral','hands','lup','rup']}
off={'neutral':(0,0),'hands':(11,0),'lup':(3,-2),'rup':(10,-4)}
P={k:np.pad(shift(raw[k],*off[k]),((60,0),(0,0),(0,0))) for k in raw}
sh=P['neutral'].shape; CXs=293; F=517+60; NK=335+60
yy,xx=np.mgrid[:sh[0],:sh[1]].astype(np.float32)
# tail weight: grows with distance from the tail's root, only right of the coat
tail=(np.clip((xx-385)/18,0,1)*np.clip((yy-(320+60))/10,0,1)*np.clip((560-yy)/20,0,1)*np.clip((np.hypot(xx-372,yy-(470+60))-14)/90,0,1)).astype(np.float32)
ban=load('p_banana'); bas=load('p_basket')
# basket front half drawn over the bananas inside it
bh,bw=bas.shape[:2]; ry=ellipse(bas.shape,bw/2,55,bw/2-32,30,2)
front=bas.copy(); front[:62]*=0; 
rim=bas.copy()
W,H=640,760; S=.86; CX=350; GY=735
def pt(x,y): return CX+(x-CXs)*S, GY-(517-y)*S   # sprite coordinates (unpadded) to canvas
def draw(c,pose,tr=0,**k):
    k['bumps']=[(x,y+60,r,dx,dy) for x,y,r,dx,dy in k.get('bumps',[])]
    im=puppet(P[pose],CXs,F,NK,rots=[(372,530,tr,tail)] if abs(tr)>.01 else (),**k); return place(c,im,CX,GY,S,anchor=(CXs/600,F/660))
BX,BY,BSc=92,GY-62,.60
def banana(c,x,y,r,s=.36): return place(c,ban,x,y,s,rot=r)
def basket_back(c,sq=1): return place(c,bas,BX,GY,BSc,anchor=(.5,1),sx=1/math.sqrt(sq),sy=sq)
fm=np.clip((np.mgrid[:bh,:bw][0]-(58+34*np.sqrt(np.clip(1-((np.mgrid[:bh,:bw][1]-bw/2)/(bw/2-24))**2,0,1))))/2,0,1)[...,None].astype(np.float32)
def basket_front(c,sq=1): return place(c,bas*fm,BX,GY,BSc,anchor=(.5,1),sx=1/math.sqrt(sq),sy=sq)
IN=[(BX-36,GY-104,-35),(BX+4,GY-112,-10),(BX+40,GY-102,20)]  # bananas resting in the basket
HL=(226,404); HR=(361,404)
T0=18; PER=42; N=120; JE=74; TC=96     # circle juggle: high arc left to right, low pass back
def bob(side,f): return 12*math.cos(2*math.pi*((f-T0)-(0 if side=='L' else 2)+3)/14)
def hand(side,f): return bob(side,f)*ease((f-8)/8)*(1-ease((f-92)/6))
def palm(side,f):
    p=HL if side=='L' else HR; x,y=pt(*p); return x,y+hand(side,f)*S-15
def arc(a,b,u,h,bul=0): 
    s=smooth(u); return a[0]+(b[0]-a[0])*s+bul*math.sin(2*math.pi*u), a[1]+(b[1]-a[1])*u-4*h*u*(1-u)
def tailpos(tr):
    a=math.radians(tr); dx,dy=(452-372),(352-470); return pt(372+dx*math.cos(a)-dy*math.sin(a),470+dx*math.sin(a)+dy*math.cos(a))
SPIN=[0,50,110]
def high(i,f,t0): return (*arc(palm('L',t0),palm('R',t0+26),(f-t0)/26,392,-92),SPIN[i]+360*(f-t0)/26)
def low(i,f,t0): return (*arc(palm('R',t0),palm('L',t0+8),(f-t0)/8,26),SPIN[i])
FIRST=[5,10,30]; LAND=[15,18,42]; TO=['L','R','L']
def ball(i,f,tr):
    """returns x,y,rot,in_air(False = resting in the basket)"""
    if f<FIRST[i]: return (*IN[i],False)
    if f<LAND[i]:
        u=(f-FIRST[i])/(LAND[i]-FIRST[i]); b=palm(TO[i],LAND[i]); x,y=arc(IN[i][:2],b,u,60 if i<2 else 40); return x,y,IN[i][2]*(1-u)+(SPIN[i])*u,True
    t0=T0+14*i
    if f<t0:
        if i==1:
            if f<20: return (*palm('R',f),SPIN[i],True)
            if f<28: return (*low(i,f,20),True)
        return (*palm('L',f),SPIN[i],True)
    # ending
    if i==1 and f>=74:
        if f<TC: x,y=arc(palm('L',74),tailpos(0),(f-74)/(TC-74),400,-80); return x,y,SPIN[i]+400*(f-74)/(TC-74),True
        if f<101: x,y=tailpos(tr); return x,y-8,SPIN[i]+400,True
        if f<115: u=(f-101)/14; x,y=arc(tailpos(0),IN[i][:2],u,400); return x,y,(SPIN[i]+400)*(1-u)+(IN[i][2]+360)*u,True
        return (*IN[i],False)
    st=None
    if i==2 and f>=84: st=98; h='L'
    if i==0 and f>=86: st=100; h='R'
    if st:
        if f<st: return (*palm(h,f),SPIN[i],True)
        if f<st+9: u=(f-st)/9; x,y=arc(palm(h,st),IN[i][:2],u,40); return x,y,SPIN[i]*(1-u)+(IN[i][2]-360*(i==2)*0)*u,True
        return (*IN[i],False)
    r=(f-t0)%PER; s=f-r
    if r<26: return (*high(i,f,s),True)
    if r<30: return (*palm('R',f),SPIN[i],True)
    if r<38: return (*low(i,f,s+30),True)
    return (*palm('L',f),SPIN[i],True)
def frame(f):
    c=np.zeros((H,W,4),np.float32); tr=5*math.sin(2*math.pi*f/30); bsq=1
    for h0 in FIRST+[107,109,115]:
        u=f-h0
        if 0<=u<9: bsq*=1-.07*math.exp(-u/2.5)*math.cos(u*1.2)
    return c,tr,None,None,bsq
def full(f):
    c,tr,balls,inside,bsq=frame(f); out=[]
    if f>=TC: tr=tr*(1-ease((f-TC)/2)*.6)+13*math.exp(-(f-TC)/4)*math.cos((f-TC)*.9)
    if TC-3<=f<TC: tr+=-6*ease((f-TC+3)/3)
    bs=[ball(i,f,tr) for i in range(3)]; inside=[b[:3] for b in bs if not b[3]]; out=[(*b[:3],i) for i,b in enumerate(bs) if b[3]]
    c=basket_back(c,bsq)
    for x,y,r in inside: c=banana(c,x,y,r)
    c=basket_front(c,bsq)
    br=math.sin(2*math.pi*f/28)
    if f<7: c=draw(c,'neutral',tr,sq=1-.07*math.sin(math.pi*seg(f,1,8)),hr=-4*ease(f/6))
    elif f<101:
        b=[(HL[0],HL[1],30,0,hand('L',f)),(HR[0],HR[1],30,0,hand('R',f))] if f>=8 else []
        s=1+.02*math.cos(2*math.pi*(f-T0)/14) if f>=T0-4 else 1-.05*math.exp(-(f-7)/2.5)*math.cos(f-7)
        w=ease((f-14)/8)*(1-ease((f-92)/8)); c=draw(c,'hands',tr,sq=s,hr=w*3.2*math.sin(2*math.pi*(f-T0)/28)-4*(1-ease((f-7)/6)),bumps=b,hdy=2.5*w*math.cos(2*math.pi*(f-T0)/14))
    elif f<115:
        t=f-101; hop=0
        c2=np.zeros_like(c); c2=draw(c2,'rup',tr,sq=1-.08*math.exp(-t/2.5)*math.cos(t*1.0),hr=3*math.sin(t*.55),bumps=[(458,215,40,8*math.sin(t*1.1),0)]); hop=-26*max(0,math.sin(math.pi*seg(f,105,113)))
        c=over(c,shift(c2,0,hop) if hop else c2)
        if hop>-1 and False: pass
    else:
        t=f-115; c=draw(c,'neutral',tr,sq=1-.05*math.exp(-t/1.8)*math.cos(t*1.2))
    for b in sorted([b for b in out],key=lambda b:b[3]): c=banana(c,b[0],b[1],b[2])
    if TC<=f<TC+9:
        u=(f-TC)/9; x,y=tailpos(0)
        for j in range(5): a=math.radians(-160+j*36); c=star(c,x+math.cos(a)*(34+40*u),y+math.sin(a)*(34+40*u),12*math.sin(math.pi*min(1,u+.15)),(1,.88,.4),1,rot=j*20+f*6)
    for k,h0 in enumerate([107,109,115]):
        u=(f-h0)/7
        if 0<=u<1:
            for j in (-1,1): c=star(c,BX+j*(50+35*u),GY-125-22*u,9*math.sin(math.pi*min(1,u+.1)),(1,.88,.4),1,rot=f*8)
    return c
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(4) as p: fr=p.map(full,range(N))
    fr=[to8(c) for c in fr]; np.save('/tmp/w/beaker.npy',np.stack(fr)); print(save_set('beaker',fr,FPS,'/tmp/w/out')); 0
    contact(fr,3,10,'/tmp/w/c_beaker.png',scale=.3)
