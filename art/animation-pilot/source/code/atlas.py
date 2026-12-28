from anim import *
FPS=24; N=112
raw={k:load('atlas_'+k) for k in ['neutral','wide','thump','up','look','thumb','happy']}
off={'neutral':(0,0),'wide':(1,0),'thump':(0,3),'up':(-2,1),'look':(-1,0),'thumb':(0,4),'happy':(-1,5)}
P={k:shift(raw[k],*off[k]) for k in raw}
sh=P['neutral'].shape
fm=ellipse(sh,293,226,98,66,9)
P['blink']=mix(P['neutral'],shift(raw['happy'],1,13),fm)
P['wideo']=mix(P['wide'],shift(raw['thump'],0,12),fm)
fmT=ellipse(sh,293,216,98,66,9)
P['thumpblink']=P['thump']
hp=poly(sh,[(60,0),(540,0),(540,255),(446,262),(424,284),(392,303),(350,322),(293,333),(236,322),(194,304),(163,285),(141,262),(60,255)],1.0)
fl=shift(P['thump'][:,::-1].copy(),-13,0)
head=P['thump']*hp; body=fl*(1-hp*0)
P['thumpL']=over(fl*(1-hp),head)
def headonly(k): return P[k]
bam=load('p_bamboo'); leaf=load('p_leaf')
W,H=720,600; S=.88; CX=238; GY=572
def draw(c,pose,**k):
    k['bumps']=[(x,y+60,r,dx,dy) for x,y,r,dx,dy in k.get('bumps',[])]; im=puppet(np.pad(P[pose],((60,0),(0,0),(0,0))),293,606,382,**k); return place(c,im,CX,GY,S,anchor=(293/600,606/660))
TX=590; BS=.76; bh=151*BS*.80
def tower(c,n,sq=1,sway=0):
    for i in range(n):
        c=place(c,bam,TX+(4 if i%2 else -4)+sway*i,GY-4-(i*bh+bh/2)*sq,BS,anchor=(.5,.5),sx=1/math.sqrt(sq),sy=sq,rot=(1.5 if i%2 else -1.5))
    return c
def frame(f):
    c=np.zeros((H,W,4),np.float32); br=math.sin(2*math.pi*f/28)
    # tower
    tsq=1; n=2
    if f>=30: n=3
    if 30<=f<44: u=(f-30); tsq=1-.13*math.exp(-u/3.2)*math.cos(u*1.15)
    top_a=1
    if n==3 and f>=104:
        n=2
    c=tower(c,n,tsq)
    # bundle carried
    bx=by=None; bs=BS
    if f<6: bx,by=CX,GY-58; bs=BS*back(seg(f,0,5))
    # body
    if f<9:
        t=seg(f,2,9); sq=1-.10*math.sin(math.pi*min(t,1)); c=draw(c,'blink' if f in(0,1) else 'neutral',sq=sq,hdy=8*math.sin(math.pi*t)+1)
        if f>=6: bx,by=CX,GY-58-(f-6)*22
    elif f<24:
        t=f-9; s=1+.06*math.exp(-t/3)*math.cos(t*.9); 
        if f>=19: s*=1-.05*math.sin(math.pi*seg(f,19,23))
        lean=0
        c=draw(c,'up',sq=s,hr=2*math.sin(t*.35),hdy=-1,bumps=[(130,140,48,34*ease(t/3)*(1-ease((f-20)/3)),0),(465,140,48,-34*ease(t/3)*(1-ease((f-20)/3)),0)])
        hold=GY-(546-112)*S*s-34
        if f<20: by=hold+ (GY-114-hold)*(1-back(seg(f,8,13),1.2)); bx=CX
        else:
            u=seg(f,20,30); bx=CX+(TX-CX)*u; y1=GY-4-2.5*bh; by=hold+(y1-hold)*u-95*4*u*(1-u)*.6
    elif f<30:
        t=f-24; c=draw(c,'wide',sq=1.03-.02*t/6,hr=3*ease(t/6),hdx=3*ease(t/6))
        u=seg(f,20,30); hold=GY-(546-112)*S-40; bx=CX+(TX-CX)*u; y1=GY-4-2.5*bh; by=hold+(y1-hold)*u-95*4*u*(1-u)*.6
    elif f<46:
        t=f-30; s=1-.05*math.exp(-t/2.5)*math.cos(t*1.1)
        c=draw(c,'look' if t not in(9,10) else 'blink',sq=s,hr=5*ease(t/7)*(1 if t<12 else 1-ease((t-12)/4)),hdy=-3*ease(t/7))
    elif f<53:
        t=(f-46)/7; c=draw(c,'wide',sq=.95+.13*back(t),hdy=-4*t)
    elif f<87:
        t=f-53; k=t%14; cyc=t//14; s=1
        if k<5: pose='thump'; q=k
        elif k<7: pose='wideo'; q=None
        elif k<12: pose='thumpL'; q=k-7
        else: pose='wideo'; q=None
        if t>=33: pose='wideo'
        if q is not None: s=1.02-.07*math.exp(-q/1.4)*math.cos(q*1.2); 
        else: s=1.05
        side={'thump':1,'thumpL':-1}.get(pose,0)
        c=draw(c,pose,sq=s,hr=-3.0*side*(1 if q else .6),hdy=(10-12*min(1,t/3)) if t<3 else (3*math.exp(-q/1.5) if q is not None else -1),bumps=[(293,400,60,0,-2)] if q==0 else [])
    elif f<107:
        t=f-87; s=1-.09*math.exp(-t/2.6)*math.cos(t*1.0); 
        c=draw(c,'thumb',sq=s,hr=4*math.sin(t*.42)*math.exp(-t/14),bumps=[(235,345,34,0,-9*math.sin(math.pi*seg(f,88,94)))])
    else:
        t=f-107; c=draw(c,'blink' if t>=2 else 'neutral',sq=1-.05*math.exp(-t/2)*math.cos(t),hdy=-8*(1-ease(t/4)))
    if bx is not None:
        c=place(c,bam,bx,by,bs,rot=(-6*math.sin(f*.5) if f<20 else 360*0+12*math.sin(math.pi*seg(f,20,30))))
    if 30<=f<38:
        u=seg(f,30,38)
        for i,(dx,dy) in enumerate([(-1,-.3),(1,-.3),(-.8,.5),(.8,.5)]): c=star(c,TX+dx*(80+45*u),GY-2.5*bh+dy*(30+30*u),11*(1-u),(1,.86,.35),1-u*.4,rot=20*i)
    # chest rings
    for h0 in [53,60,67,74,81]:
        u=(f-h0)/11
        if 0<=u<1:
            yy=GY-(546-352)*S; xx=CX+(-14 if ((h0-53)//7)%2==0 else 14)
            c=ring(c,xx,yy,30+105*ease(u)**.8,7*(1-u)+1,(1,.88,.45),.85*(1-u)**1.2)
            for j in range(4):
                a=math.radians(-150+j*40+(h0%5)*7+(180 if False else 0)); r=60+110*ease(u); c=star(c,xx+math.cos(a)*r*1.15,yy+math.sin(a)*r*.9,12*math.sin(math.pi*min(1,u*1.05)),(1,.88,.4),1-u*.3,rot=j*30+f*6)
    # leaves drift
    for i,(x0,st,ph) in enumerate([(70,62,0),(400,66,1.7),(330,72,3.0),(500,58,4.2)]):
        t=f-st
        if 0<=t<44:
            y=-30+t*13.5; x=x0+34*math.sin(t*.22+ph); al=1-ease((t-36)/8)
            c=place(c,leaf,x,y,.17,rot=40*math.sin(t*.22+ph)+i*50,alpha=al)
    # tower's third bundle poofs so the loop closes
    if f>=100:
        u=seg(f,100,111); y1=GY-4-2.5*bh
        if 100<=f<104: pass
        for i in range(6):
            a=i*60+10; c=star(c,TX+math.cos(math.radians(a))*(30+75*u),y1+math.sin(math.radians(a))*(18+45*u),13*math.sin(math.pi*u),(1,.88,.4),1,rot=a+f*8)
    return c
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(4) as p: fr=p.map(frame,range(N))
    fr=[to8(c) for c in fr]; np.save('/tmp/w/atlas.npy',np.stack(fr)); print(save_set('atlas',fr,FPS,'/tmp/w/out'))
    contact(fr,4,7,'/tmp/w/c_atlas.png',scale=.36)
