from anim import *
from scipy import ndimage as ndi
FPS=24; N=128
PAD=60
def L(k): return np.pad(load('luna_'+k),((PAD,0),(0,60),(0,0)))
R={k:L(k) for k in ['base','blink','look','notail','paw','wrap_rej']}
sh=R['base'].shape; yy,xx=np.mgrid[:sh[0],:sh[1]].astype(np.float32); yy-=PAD
def el(cx,cy,rx,ry,f=8): return ellipse(sh,cx,cy+PAD,rx,ry,f)
# body without the tail: drop the leftover loop line right of the haunch
hl,_=ndi.label(R['notail'][...,3]>.3)
line=np.zeros(sh[:2],bool); line[(xx>690)&(yy>430)]=True; line[(xx>676)&(yy>640)&(yy<800)]=True; line[(xx>655)&(yy>838)]=True; line[(xx>664)&(yy>815)]=True
line&=~((xx<722)&(yy<520))
body=R['notail'].copy(); body[line]=0
# tail alone: the base picture minus the body
am=body[...,3:]; near=cv2.dilate((am[...,0]>.05).astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)
tail=R['base'].copy(); tail[near]=0; tail[(xx<560)]=0
l,n=ndi.label(tail[...,3]>.4); sz=ndi.sum(np.ones_like(l),l,range(1,n+1)); k=int(np.argmax(sz))+1
keep=ndi.binary_dilation(l==k,iterations=2); tail[~keep]=0
# extend the tail under the body so turning it never opens a gap
solid=tail[...,3]>.97; idx=ndi.distance_transform_edt(~solid,return_distances=False,return_indices=True)
fill=tail[idx[0],idx[1]]; under=(near)&(ndi.distance_transform_edt(~(l==k))<40)&(yy>735)&(xx>600)
tail[under]=fill[under]; 
# the cheek hides part of the tail's tip in the painting: paint a round tip behind it
cap=np.zeros(sh,np.float32); o=el(757,531,98,93,3); i_=el(757,531,88,83,3); g=np.clip((yy-440)/190,0,1)[...,None]
lt=(tail[...,3]>.98)&(tail[...,:3].min(2)>.70)&(yy<640); ii=ndi.distance_transform_edt(~lt,return_distances=False,return_indices=True)
col=cv2.GaussianBlur(tail[ii[0],ii[1]][...,:3],(0,0),9)
cap[...,:3]=np.array([.20,.09,.09])*(o-i_)+col*i_; cap[...,3:]=o
hid=cv2.dilate((R['base'][...,3]>.05).astype(np.uint8)*(near&(yy<620)&(xx>600)).astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32)
hid=cv2.GaussianBlur(hid,(0,0),1.2)[...,None]; cap*=hid*(xx<800)[...,None]
tail=over(cap,tail)
em=np.maximum(el(308,380,92,84),el(560,380,92,84)); mm=el(436,520,76,42,8)
# take the stray whisker lines out of the 'look' picture
q=(R['look'][...,:3]*255).clip(0,255).astype(np.uint8); lum=q.astype(np.float32).mean(2); med=cv2.medianBlur(lum.astype(np.uint8),31).astype(np.float32)
wm_=((lum<med-7)&(yy>470)&(yy<565)&(((xx>285)&(xx<380))|((xx>494)&(xx<590)))).astype(np.uint8); wm_=cv2.dilate(wm_,np.ones((7,7),np.uint8))
R['look'][...,:3]=cv2.inpaint(q,wm_,5,cv2.INPAINT_TELEA).astype(np.float32)/255
def face(dst,src): m=np.maximum(em,mm); return mix(dst,R[src],m*(dst[...,3:]>.5))
B={'open':body,'blink':face(body,'blink'),'look':face(body,'look')}
wrap=R['wrap_rej']; WR={'open':wrap,'blink':face(wrap,'blink')}
ball_=load('p_snowball'); bank=load('p_bank')
W,H=820,600; S=.60; GY=575; LX=420   # canvas; body centre x=465 in the art
A=(465/sh[1],(885+PAD)/sh[0])
def pt(x,y): return LX+(x-465)*S, GY-(885-y)*S
def draw(c,pose,tr=0,tb=0,mx=0,**k):
    k['bumps']=[(x,y+PAD,r,dx,dy) for x,y,r,dx,dy in k.get('bumps',[])]
    if pose in B:
        t=puppet(tail,465,885+PAD,560+PAD,rots=[(668,800+PAD,tr,tw)],sq=k.get('sq',1)); c=place(c,t,LX+mx,GY,S,anchor=A)
        im=B[pose]
    else: im={'paw':R['paw'],'wrap':WR['open'],'wrapb':WR['blink']}[pose]
    im=puppet(im,465,885+PAD,590+PAD,nw=46,**k); return place(c,im,LX+mx,GY,S,anchor=A)
tw=np.clip((np.hypot(xx-668,yy-800)-10)/60,0,1)*.55+np.clip((np.hypot(xx-668,yy-800)-60)/220,0,1)*.45; tw=tw.astype(np.float32)
BKX,BKS=106,.56; bh=163*BKS
SLOT=[(BKX-62,GY-bh*.80-14),(BKX-2,GY-bh-20),(BKX+58,GY-bh*.80-16)]; r0=.215
def snow(c,x,y,s,rot): return place(c,ball_,x,y,s,rot=rot)
XR=pt(760,0)[0]+34   # where the tail stops the ball
def ball(f):
    """x,y(centre),scale,rot,front?"""
    x0,y0=SLOT[2]
    if f<30: return x0,y0,r0,0
    if f<38: u=(f-30)/8; x=x0+52*u; s=r0+.03*u; y=y0+(GY-112*s-y0)*u-26*4*u*(1-u); return x,y,s,90*u
    if f<68:
        u=(f-38)/30; e=u*(1.25-.25*u); x=(x0+52)+(XR-(x0+52))*e; s=.245+.175*ease(u*1.05); hop=5*abs(math.sin(u*9))*(1-u)
        return x,GY-111*s-hop+6,s,90+ (x-x0-52)/ (111*.33)*57
    if f<82: t=f-68; x=XR-9*math.exp(-t/4)*abs(math.sin(t*.7)); return x,GY-111*.42+6,.42,90+(XR-x0-52)/(111*.33)*57+(x-XR)
    if f<102:
        u=(f-82)/20; e=ease(u*.92)/ease(.92); x=XR+(x0+52-XR)*e; s=.42-.175*e; return x,GY-111*s+6,s,90+(x-x0-52)/(111*.33)*57
    if f<109: u=(f-102)/7; x=x0+52*(1-u); s=.245-.03*u; y=(GY-111*s+6)+(y0-(GY-111*s+6))*u-48*4*u*(1-u)*.8; return x,y,s,90*(1-u)
    return x0,y0,r0,0
def frame(f):
    c=np.zeros((H,W,4),np.float32); sw=7*math.sin(2*math.pi*f/32); br=1+.012*math.sin(2*math.pi*f/32)
    bx,by,bs,brt=ball(f)
    bk=1
    if f>=109: u=f-109; bk=1-.08*math.exp(-u/2.5)*math.cos(u*1.1)
    if 28<=f<40: u=f-28; bk=1-.05*math.exp(-u/2.5)*math.cos(u*1.1)
    # snowballs that stay on the bank
    c=place(c,bank,BKX,GY+4,BKS,anchor=(.5,1),sx=1/math.sqrt(bk),sy=bk)
    for i in (0,1): c=snow(c,SLOT[i][0],SLOT[i][1]+(1-bk)*bh,r0,i*40)
    behind = 82<=f<102 and False
    if f<20:
        t=f; c=draw(c,'blink' if 8<=f<11 else 'open',sw,sq=br*(1-.07*math.sin(math.pi*seg(f,14,21))),hr=-3*ease((f-10)/8))
    elif f<38:
        t=f-20; pat=math.sin(math.pi*seg(f,24,30)); pat2=.5*math.sin(math.pi*seg(f,31,36))
        c=draw(c,'paw',mx=-34*(pat+.5*pat2),sq=1+.05*math.exp(-t/3)*math.cos(t*.9),hr=-2-2*pat,hdx=-4*pat,bumps=[(170,545,95,-26*(pat+pat2),62*(pat+pat2))])
    elif f<68:
        u=seg(f,38,68); t=f-38; c=draw(c,'look',sw*.5+ (12*ease((f-54)/12)),sq=br*(1-.05*math.exp(-t/2.5)*math.cos(t)),hr=-6+13*ease(u),hdx=-6+14*ease(u))
    elif f<82:
        t=f-68; k=math.exp(-t/5)*math.cos(t*.8); c=draw(c,'open' if t<9 or t>11 else 'blink',12+9*k,sq=1-.05*math.exp(-t/3)*math.cos(t*1.1),hr=7*(1-ease(t/14)),hdx=8*(1-ease(t/14)))
    elif f<100:
        u=seg(f,82,100); c=draw(c,'look',12-26*ease(seg(f,82,87))+14*ease(seg(f,88,98)),sq=br,hr=7*(1-ease(u*2))-6*ease(u),hdx=6-12*ease(u))
    elif f<124:
        t=f-100; pur=.6*math.sin(f*2.4) if 108<f<121 else 0
        c=draw(c,'wrap' if t<6 else 'wrapb',sq=1-.07*math.exp(-t/2.8)*math.cos(t*.9)+.012*math.sin(2*math.pi*t/20),hr=4*math.sin(t*.26),hdx=pur,hdy=2*ease(t/8))
    else:
        t=f-124; c=draw(c,'blink' if t<2 else 'open',sw,sq=1-.05*math.exp(-t/2)*math.cos(t*1.0))
    c=snow(c,bx,by+(0 if 30<=f<109 else (1-bk)*bh),bs,brt)
    # effects
    if 28<=f<37:
        u=(f-28)/9
        for j in range(4): a=math.radians(-120+j*40); c=star(c,SLOT[2][0]+math.cos(a)*(26+38*u),SLOT[2][1]+math.sin(a)*(26+34*u),10*math.sin(math.pi*min(1,u+.15)),(.75,.9,1),1,rot=f*7,outline=(.25,.36,.5))
    if 68<=f<79:
        u=(f-68)/11
        for j in range(5): a=math.radians(-170+j*36); c=star(c,XR+math.cos(a)*(56+44*u),GY-52+math.sin(a)*(56+40*u),13*math.sin(math.pi*min(1,u+.12)),(1,.88,.4),1,rot=f*7+j*20)
    for j,(h0,x) in enumerate([(105,235),(110,655),(115,300)]):
        u=(f-h0)/13
        if 0<=u<1: hx,hy=pt(x,215); c=heart(c,hx+8*math.sin(u*6),hy-60*u,15*back(min(1,u*2.5)),1-ease((u-.65)/.35))
    return c
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(4) as p: fr=p.map(frame,range(N))
    fr=[to8(c) for c in fr]; np.save('/tmp/w/luna.npy',np.stack(fr)); print(save_set('luna',fr,FPS,'/tmp/w/out'))
    contact(fr,4,8,'/tmp/w/c_luna.png',scale=.29)
