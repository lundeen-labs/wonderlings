from eng import *
def clips():
    C=[]; a=C.append
    # bluebell
    a(Clip('bluebell','idle',[B(.5,1),B(.9,1,hop=(2,34),x=(0,-46)),B(.9,4,tilt=(0,6),x=-46),B(.7,1,x=0,blink=.2),B(.7,6,pulse=(2,.02)),B(.9,5,sway=(1,3)),B(.5,1)],
      props=[P('cloud',[(0,150,0),(1.5,150,0),(1.9,150,0),(2.3,205,0,dict(arc=40)),(2.9,150,0,dict(arc=20))],s=.62,z=-1)],fx=[('notes',3.75,110,270,dict(n=3,d=1.1,r=15,gap=36))],W=560))
    h=[(-150,'a'),(0,'b'),(140,'c')]; cb=[]
    for i,(x,_) in enumerate(h): tb=1.0+i*.55; cb.append(P('cloud',[(0,x-60,390,dict(a=0)),(.5,x,372),(tb,x,355),(tb+.75,215,62*i,dict(arc=50)),(4.6,215,62*i),(5,215,62*i,dict(a=0))],s=.5,z=-1,bob=None) ) 
    for p in cb: p.pop('bob')
    a(Clip('bluebell','signature',[B(.45,1),B(.35,4,tilt=(0,-5)),B(.55,3,hop=(1,42),x=(0,-150),ez='lin'),B(.55,3,hop=(1,42),x=0,ez='lin'),B(.55,3,hop=(1,42),x=100,ez='lin'),B(1.05,4,x=90,nod=(3,7)),B(1.0,5,pulse=(3,.02),x=90),B(.5,1,x=0)],props=cb,
      fx=[('sparkle',1.05,-150,350,dict(n=5)),('sparkle',1.6,0,350,dict(n=5)),('sparkle',2.15,140,350,dict(n=5)),('twinkle',3.6,215,110,dict(R=60,Ry=90,n=10,d=1.1,r=12)),('notes',3.6,30,330,dict(n=3,d=1,r=15,gap=36))],W=680,H=500))
    # albert
    a(Clip('albert','idle',[B(1.0,2,sway=(1,2)),B(.5,1),B(1.2,3,rot=(0,3),pulse=(2,.012)),B(.8,1,rot=0,nod=(1,9)),B(1.1,6,pulse=(1,.03)),B(.6,2)],props=[P('post',[(0,-175,0)],s=.85,z=-1)],W=740))
    lp=[(i/12) for i in range(13)]
    kk=[(0,-190,250,dict(r=-8)),(.9,-190,262,dict(r=6)),(1.5,-120,300)]+[(1.5+2.2*u,-120+170*math.sin(2*math.pi*u)*1.0-0,300+70*math.sin(2*math.pi*u*1.0),dict(e='lin',r=20*math.cos(2*math.pi*u))) for u in lp[1:]]+[(4.4,-190,262),(5.2,-190,250,dict(r=-8))]
    a(Clip('albert','signature',[B(.5,1),B(.6,6),B(.4,3,y=(0,30)),B(2.2,4,ez='lin',loop=(150,62,1),bob=(3,6),pop=.4),B(.4,3,y=0),B(.6,1,nod=(1,22)),B(.5,2)],props=[P('post',[(0,-190,0)],s=.85,z=-1),P('kite',kk,s=.8,z=-1,an=(.5,.5))],fx=[('puff',4.05,0,0,dict(col=SNOW,n=6)),('speed',1.9,0,190,dict(n=3,L=70,on=1)),('sparkle',4.4,0,300,dict(n=6,R=90))],W=860,H=570,ps={'4':1.18},off={'4':(0,20)}))
    # hummy (always flapping)
    fl=dict(alt=(2,11),pop=0,breathe=0)
    a(Clip('hummy','idle',[B(.45,1,x=(0,0),y=(40,40),bob=(1,3),**fl),B(.3,4,x=(0,-110),y=(40,70)),B(.3,4,x=110,flip=True,y=50),B(.35,4,x=0,y=60),B(.5,1,y=40,bob=(1,5),**fl),B(.5,5,y=(20,0),x=0),B(.5,5,squash=.95,blink=None),B(.4,1,y=40,**fl)],props=[P('wicker',[(0,0,-46)],s=.0)],fx=[('sparkle',.75,-60,170,dict(n=5,r=8)),('sparkle',1.05,60,170,dict(n=5,r=8)),('sparkle',1.35,0,170,dict(n=5,r=8))],W=620,g=40))
    bl=[]; cx0=[(-230,150),(-130,240),(0,290),(130,240),(230,150)]
    for i,(x,y) in enumerate(cx0): q=(i-2); bl.append(P('balloon',[(0,x,y),(1.0+.1*i,x,y),(1.9,90+q*27,190+22*(2-abs(q))),(2.5,90+q*30,215+24*(2-abs(q)),dict(r=q*9)),(3.6,90+q*30,215+24*(2-abs(q)),dict(r=q*9)),(4.2,x,y)],s=.62,z=-1,an=(.5,1),bob=(4,5),ph=i*.2))
    a(Clip('hummy','signature',[B(.4,1,y=(60,60),x=(-150,-150),**fl),B(.35,4,x=(-150,-200),y=120),B(.4,4,x=0,y=170,flip=True),B(.4,4,x=190,y=110,flip=True),B(.35,4,x=60,y=60),B(.35,4,x=140,y=100,flip=True),B(.45,1,x=-120,y=60,**fl),B(.5,1,spin=1,y=80,**fl),B(.6,3,y=60,bob=(1,4),pop=0,alt=(3,1)),B(.4,1,x=-150,**fl)],props=[P('wicker',[(0,90,0),(1.9,90,0),(2.1,90,16),(2.4,90,0)],s=1.0,z=-1)]+bl,fx=[('ring',2.0,90,185,dict(R=70,col=GOLD)),('sparkle',2.1,90,200,dict(n=8,R=110,r=11)),('sparkle',2.9,-120,190,dict(n=8,R=120,r=11))],W=700,H=520,ps={k:.72 for k in '123456'},g=44))
    # gus
    a(Clip('gus','idle',[B(.4,1),B(.8,3,x=(0,-60),walk=3),B(.7,4,x=-60,nod=(1,5)),B(.6,5,alt=(1,4),pop=.3),B(.7,5,pulse=(2,.03)),B(.8,3,x=0,walk=3,flip=True),B(.4,1,blink=.1)],fx=[('notes',2.6,60,290,dict(n=2,r=15,gap=40))],W=620))
    a(Clip('gus','signature',[B(.4,1,x=(-150,-150)),B(.5,6,x=-140,tilt=(0,4)),B(1.3,3,x=60,walk=5,flip=True,ez='lin'),B(.7,6,x=60,flip=True,pop=1),B(1.1,5,pulse=(3,.025)),B(.9,3,x=-150,walk=4),B(.1,1)],props=[P('sundial',[(0,-268,0)],s=.82,z=-1),P('cloudclock',[(0,215,180)],s=.92,z=-1,bob=(2,5)),P(sh='glow',r=95,keys=[(0,215,265,dict(a=0)),(2.4,215,265,dict(a=0)),(2.7,215,265,dict(a=.75)),(4.0,215,265,dict(a=0))],z=1)],fx=[('ring',2.35,120,8,dict(R=46,sy=.35,col=GOLD)),('notes',2.9,215,320,dict(n=3,d=1.1,r=14)),('sparkle',2.9,60,240,dict(R=130,n=9,r=11))],W=800))
    for c in C: c.props.sort(key=lambda p:p.get('z',0))
    return C
