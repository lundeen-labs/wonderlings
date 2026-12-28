from common import *
import sys
def rect(cx,cy,ux,uy,a0,a1,b0,b1):
    """rectangle along direction (ux,uy) from a0..a1 and across b0..b1"""
    vx,vy=-uy,ux; return [(cx+ux*a+vx*b,cy+uy*a+vy*b) for a,b in((a0,b0),(a1,b0),(a1,b1),(a0,b1))]
def gear(c, n):
    """front face, side, hub; each 124 px, radius 60"""
    S=4; N=124*S; o=N/2; col=lambda k: tuple(int(min(255,v*k)) for v in c)+(255,)
    def outline(R,r,w0,w1):
        p=[]
        for i in range(n):
            t=2*math.pi*i/n
            for q,d in((r,-w0),(R*.985,-w1),(R,-w1*.6),(R,w1*.6),(R*.985,w1),(r,w0)): p.append((o+q*S*math.cos(t+d),o+q*S*math.sin(t+d)))
        return p
    w=math.pi/n; ln=tuple(int(v*.34) for v in c)+(255,); ci=lambda d,r,**k: d.ellipse([o-r*S,o-r*S,o+r*S,o+r*S],**k)
    def body(grow,fill): im=Image.new('RGBA',(N,N),(0,0,0,0)); d=ImageDraw.Draw(im); d.polygon(outline(60-1.2+grow,49+grow,.62*w+grow*.012,.46*w+grow*.014),fill=fill); ci(d,50+grow,fill=fill); return im,d
    im,d=body(0,ln); im2,d2=body(-1.5,col(1.1)); im.alpha_composite(im2); d=ImageDraw.Draw(im)
    ci(d,40.5,fill=ln); ci(d,39.8,outline=col(1.22),width=int(2.2*S)); ci(d,37.4,fill=(0,0,0,0)); 
    for i in range(6):
        t=math.pi*i/3+.2; ux,uy=math.cos(t),math.sin(t); q=lambda r,h:(o+(ux*r-uy*h)*S,o+(uy*r+ux*h)*S)
        d.polygon([q(8,-6.2),q(39,-5),q(39,5),q(8,6.2)],fill=ln); d.polygon([q(8,-4.9),q(39.5,-3.7),q(39.5,3.7),q(8,4.9)],fill=col(1.)); d.polygon([q(8,-4.9),q(39.5,-3.7),q(39.5,-1.9),q(8,-2.6)],fill=col(1.1))
    fin=lambda m:m.resize((124,124),Image.LANCZOS); bk,_=body(0,ln); b2,_=body(-1.2,col(.55)); bk.alpha_composite(b2); [ci(ImageDraw.Draw(z),38.5,fill=(0,0,0,0)) for z in(bk,b2)]
    hb=Image.new('RGBA',(N,N),(0,0,0,0)); d=ImageDraw.Draw(hb); ci(d,15,fill=ln); ci(d,13.7,fill=col(.95)); ci(d,11.5,outline=col(1.25),width=int(1.4*S)); ci(d,7,fill=ln); ci(d,6,fill=col(.7)); d.ellipse([o-4*S,o-4.5*S,o+1*S,o+.5*S],fill=col(1.35)); return fin(im),fin(bk),fin(b2),fin(hb)
def gear_disc():
    r=np.hypot(*np.meshgrid(np.arange(124)-61.5,np.arange(124)-61.5)); a=np.clip((52-r)/1.5,0,1); k=.75+.25*np.clip(r/50,0,1); return Image.fromarray(np.dstack([u8(np.stack([.23*k,.125*k,.075*k],-1)),u8(a)]),'RGBA')
def gear_shade():
    x,y=np.meshgrid((np.arange(124)-61.5)/60,(np.arange(124)-61.5)/60); r=np.hypot(x,y); a=np.clip(((x+y)*.32-.04)*1.1,0,.32)*np.clip((.86-r)*12,0,1); return Image.fromarray(np.dstack([np.full((124,124,3),(46,20,14),np.uint8),u8(a)]),'RGBA')
def sky():
    s=Land('sky','Sky Isles'); q=s.hsv; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); s.add  # petals out of the air
    blue=nd.binary_closing((q[...,0]>170)&(q[...,0]<225)&(q[...,1]>.3),iterations=14); warm=((q[...,0]<70)|(q[...,0]>285))&(q[...,1]>.32)&(q[...,2]>.6)
    land=poly([(270,240),(330,130),(480,130),(530,30),(620,30),(760,200),(660,280),(560,470),(300,330)],[(550,420),(700,330),(900,330),(1060,420),(1060,570),(960,680),(820,760),(560,560)],[(930,0),(1330,0),(1330,420),(930,420)],[(950,620),(1130,470),(1300,400),(1390,360),(1540,360),(1570,700),(1500,928),(1050,928)],[(100,510),(660,510),(660,830),(100,830)],[(1465,250),(1630,250),(1630,380),(1465,380)],[(780,290),(900,290),(900,430),(780,430)],[(530,280),(730,280),(730,460),(530,460)])
    P=[c for c in comps(nd.binary_opening(warm&(land<.5),iterations=1),40,1500)]; keep=[]
    A=np.zeros((H,W),np.float32)
    for k,c in enumerate(P):
        a,x,y=lift(s,c,f'petal{k}'); A=np.maximum(A,a); keep.append((k,x,y,c[0]))
    s.patch(A,3); big=[k for k,x,y,z in keep if z>150] or [0]; print('petals',len(P),len(big))
    sea=watermask(s.base,poly([(700,310),(960,310),(930,360),(700,350)],[(0,430),(240,400),(330,390),(480,470),(560,500),(480,560),(250,510),(110,640),(120,740),(0,700)],[(640,620),(820,760),(960,690),(1000,800),(880,760),(900,850),(1040,928),(380,928),(640,840),(560,760),(660,720)],[(1040,430),(1130,480),(1060,600),(1050,480)],[(1560,520),(1664,560),(1664,740),(1540,760),(1560,650)]),hue=(180,225),sat=.45,close=2,n=600)*(1-land*.0); s.water(sea,8,.7)
    fallm=nd.gaussian_filter(poly([(1326,748),(1408,752),(1422,790),(1420,928),(1366,928),(1364,800),(1332,772)]),1.2)*((q[...,0]>165)&(q[...,0]<225)); s.fall=nd.gaussian_filter(fallm.astype(np.float32),1); s.wat=s.wat*(1-s.fall)
    s.strokes=[([(0,600),(300,470),(560,480)],90),([(300,928),(700,800),(960,820)],90),([(1660,620),(1560,600)],60),([(700,330),(960,335)],40),([(1340,755),(1385,790),(1392,928)],30)]
    s.u.update(look=[.3,.06,.20,.0],sway=[6,8,1600,2.4],per=[7,5,1.4,1.0],fallc=[.95,.28,.5]); s.lam=(150,80)
    # isles rise and sink, each in its own time
    s.sw=dict(anchors=[],blobs=[(430,270,190,150,.4,3.2,0,.05),(380,690,300,160,.3,3.,0,.55),(810,540,215,160,.2,2.6,0,.3),(1255,680,280,200,.3,2.8,0,.75),(1140,330,170,110,.3,3.4,0,.15),(1170,110,140,130,3.0,3.2,0,.25),(1500,298,34,46,6,5,0,.6),(575,85,44,62,2,1.6,0,.8),(60,480,190,180,4,1,0,.3),(80,840,230,120,-4,1,0,.6),(1590,90,170,110,4,1,0,.8),(1560,850,220,90,-4,1,0,.1),(140,100,200,80,4,1,0,.45),(1600,460,90,60,3,1,0,.9)],
      flags=[(996,205,1046,210,36,8),(1294,218,1344,228,38,8),(809,324,878,326,40,9),(1134,500,1194,498,40,9),(1470,402,1528,404,40,9),(626,136,742,192,46,10,1.2),(1537,335,1622,358,50,10,1.2)],rustle=(s.veg*(land>.5)*(yy>180)*.8,1.4))
    s.motes(s.scatter(poly([(320,540),(560,540),(600,700),(200,700)]),10,40),'grass','fluff',sp.mist(34,(1,1,1),1.,4),8,-90,80,(.6,1.1),1.,.25)
    sk=((q[...,0]>165)&(q[...,0]<230)&(q[...,1]>.25)).astype(np.float32); sk=nd.binary_opening(nd.binary_closing(sk>.5,iterations=2),iterations=3).astype(np.float32); s.clip=nd.gaussian_filter(np.maximum(sk*(1-nd.gaussian_filter(land,3)*(1-sk)),0),2.5)
    c=grab(s.base,(494,755,722,866),poly([(520,846),(590,805),(620,775),(660,775),(690,782),(655,818),(600,840)]),6,16); s.add('cl',cut(s.base,c,(490,750,726,870))); s.patch(c,6)
    crossers(s,'cl',[(360,.95,40,.1),(430,.7,60,.55),(250,.6,60,.3),(850,1.25,40,.6),(740,1.05,60,.85),(130,.7,60,.05)],'clouds',a=.96)
    s.fallers(26,'petals',[f'petal{k}' for k in big],(9,14),(.55,1.05),260,.7,x=(-250,1600),sway=34,a=1)
    s.loops=[['clouds','Cloud sea drift'],['isles','Island and balloon bob'],['flags','Fluttering flags and kite tails'],['grass','Meadow puff-flowers'],['petals','Floating petals'],['fall','Waterfall and sea']]; s.parts=dict(isles=['sway'],flags=['flag'],fall=['fall','water']); s.write()
def space():
    s=Land('space','Starlit Space'); q=s.hsv; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    st=nd.binary_opening((q[...,0]>32)&(q[...,0]<62)&(q[...,1]>.45)&(q[...,2]>.75),iterations=1); no=poly([(230,50),(800,50),(800,400),(440,440),(700,560),(870,700),(700,928),(0,928),(0,540),(230,380)],[(920,190),(1420,20),(1540,30),(1320,330),(1420,470),(920,430)],[(910,430),(1540,430),(1540,860),(910,860)],[(900,20),(1664,20),(1664,340),(1420,340),(960,180)])
    C=[c for c in comps(st&(no<.5),45,2600)]+[c for c in comps(st&(ell((1428,775,30,30))>.5),45,2600)]+[c for c in comps(st&(poly([(1300,440),(1470,440),(1480,560),(1300,560)])>.5),45,2600)]; A=np.zeros((H,W),np.float32); L=[]
    for k,c in enumerate(C): a,x,y=lift(s,c,f'star{k}',3); A=np.maximum(A,a); L.append((k,x,y))
    s.patch(A,5); print('stars',len(C))
    for k,x,y in L: s.p(f'star{k}',x,y,.5,.5,1.,sc=[osc('sin',.10,3,k*.37),osc('sin',.05,6,k*.2)],rot=[osc('sin',9,6,k*.29)],a=[['k',1]],loop='stars')
    s.add('halo',sp.orb(90,(1,.86,.4),.35))
    for k,x,y in L: s.p('halo',x,y,.5,.5,.9,a=[['ease',.5,3,round((k*.37+.25)%1,3)]],add=1,loop='stars')
    s.glints([(117,72),(890,625),(1048,540),(1316,884),(1185,50),(874,826),(157,283),(1463,178),(1620,440),(318,70),(828,80),(700,120),(60,200),(860,150)]+s.scatter(poly([(0,20),(330,20),(200,300),(0,330)],[(820,20),(1640,20),(1640,300),(1420,300),(1000,180),(860,240)],[(880,600),(1540,870),(900,900)]),22,60),'stars',(.4,.95),(3,6,6),(.85,.95,1))
    # nebula
    for i,c in enumerate([(.86,.42,.95),(.55,.5,1),(.35,.75,1)]): s.add(f'neb{i}',sp.mist(256,c,.55,50+i))
    dark=((q[...,2]<.62)&(q[...,0]>185)&(q[...,0]<330)).astype(np.float32); dk=nd.gaussian_filter(nd.binary_opening(nd.binary_closing(dark>.5,iterations=4),iterations=5).astype(np.float32),4)*(1-nd.gaussian_filter(poly([(150,560),(400,530),(660,560),(700,700),(600,820),(160,800)],[(0,380),(440,380),(440,560),(0,700)],[(980,430),(1540,430),(1540,860),(910,860)]),5)); s.clip=np.clip(dk,0,1)
    for k,(x,y,z,dx,p) in enumerate([(280,130,1.3,120,0),(920,110,1.1,130,.3),(1540,270,1.5,110,.5),(960,780,1.5,120,.7),(1370,800,1.3,120,.1),(700,470,1.2,100,.4),(1620,560,1.2,90,.8),(80,420,1.1,90,.6)]):
        for r in(0,.5): s.p(f'neb{k%3}',x-dx/2,y,.5,.5,z,dx=[osc('saw',dx,24,p+r)],rot=[osc('sin',10,24,p)],a=[['ease',.62,24,round((p+r)%1,3)]],add=.55,clip=1,loop='nebula')
    # the galaxy turns: its light streams run round the centre
    g=np.hypot((xx-845)/200,(yy-490)/92); arm=nd.gaussian_filter(np.clip((1.15-g)*3,0,1),4)*np.clip((s.M.mean(-1)-.16)*4,0,1); s.wat=nd.gaussian_filter(arm*(1-poly([(400,440),(700,500),(760,560),(660,600),(400,560)])),2).astype(np.float32)*.9
    for r in(.3,.55,.8,1.05): s.strokes.append(([(845+200*r*math.cos(t),490+92*r*math.sin(t)) for t in np.linspace(0,2*math.pi,33)],16))
    s.lam=(84,46); s.u.update(look=[.12,.24,.30,0],hi=[.86,.78,1],per=[3,2,1.5,1],sway=[5,8,900,2],glow=[6,.3],glowc=[.8,.8,1])
    s.glow=np.clip(halo((845,488),70)+halo((1190,240),70)*.6,0,1)
    fl=[(92,694,70),(130,856,75),(258,804,52),(335,842,28),(147,607,28),(228,547,22),(345,510,20),(382,512,20),(510,836,28),(556,812,26),(598,793,20),(649,750,28),(700,707,28),(701,640,24),(288,903,38),(365,877,22),(452,882,22),(181,778,20),(193,577,16),(733,681,15)]
    s.veg=np.maximum(s.veg*(yy>200),nd.gaussian_filter(ell(*[(x,y,r,r) for x,y,r in fl]),3)); s.sw=dict(anchors=[(x,y+r*1.7,r*2.0,4.2 if r<60 else 3.) for x,y,r in fl]+[(165,570,150,.8),(88,610,130,.9),(265,540,75,1),(720,290,70,1),(745,300,50,1),(1025,300,75,1),(985,320,60,1),(1340,390,80,1),(1378,390,75,1),(780,928,90,2),(1590,928,180,.6)],
      blobs=[(512,225,262,150,.6,3.,0,.2)],flags=[(1215,215,1500,70,120,7,1.4),(990,155,1180,40,60,6,1.3),(1460,318,1610,215,46,6,1.3),(1475,236,1560,180,24,4,1.),(855,346,930,308,18,3,1.),(1450,765,1600,655,30,5,1.2),(1000,70,1065,30,14,3,1.)])
    # sparks shed by the comet, light running round the ring, dust rising
    s.add('spark',sp.orb(20,(1,.9,.6),.35))
    for k in range(16): z=k/16; u=s.rng.normal(0,1); s.p('spark',1230+u*8,212+u*14,.5,.5,s.rng.uniform(.4,.9),dx=[osc('saw',250,4,z)],dy=[osc('saw',-132+u*40,4,z),osc('sin',6,2,z)],a=[['fade',.95,4,round(z,3)]],add=.8,loop='comet')
    t=math.radians(-20.5); 
    for k in range(7):
        for amp,lay in((1.,0),):
            z=k/7; R,r=286,62; X=[osc('cos',R*math.cos(t),12,z),osc('sin',-r*math.sin(t),12,z)]; Y=[osc('cos',R*math.sin(t),12,z),osc('sin',r*math.cos(t),12,z)]
            s.p('halo',517,225,.5,.5,.42,dx=X,dy=Y+[osc('sin',0,6,0)],a=[['half',1,12,round(z,3)],['ease',.95,6,round(z*2%1,3)]],add=1,loop='planet')
    s.motes([(int(a),int(b)) for a,b in zip(s.rng.uniform(40,1620,34),s.rng.uniform(300,920,34))],'motes','dust',sp.orb(20,(.8,.88,1),.3),9,-110,50,(.35,.85),.85,.7)
    s.loops=[['stars','Star twinkle field'],['nebula','Nebula and galaxy drift'],['planet','Lights running round the ring'],['comet','Comet tail ripple'],['flowers','Moon flowers and planet bob'],['motes','Stardust motes']]; s.parts=dict(nebula=['water','glow'],flowers=['sway'],comet=['flag']); s.write()
def mill_back(s, sails):
    """What the painted sails hid: sky and hills, the tiled cap, the tower and the end of the balcony."""
    sails=np.maximum(sails,ell((853,240,9,20))); hole=nd.binary_dilation(sails>.12,iterations=5); O=s.base.copy(); m=lambda p:(740+p[0]/4,140+p[1]/4); P=lambda *q:[m(p) for p in q]
    cap=P((478,128),(484,74),(532,70),(538,124),(556,128),(640,170),(730,262),(790,350),(832,432),(826,486),(740,522),(620,548),(480,556),(330,540),(240,522),(186,470),(178,425),(240,340),(316,238),(400,160)); tw=P((232,515),(330,540),(480,556),(620,548),(770,520),(806,760),(836,1010),(842,1110),(700,1150),(480,1160),(260,1120),(138,1060),(190,850)); solid=np.maximum(poly(cap),poly(tw)); deck=poly(P((965,1000),(925,962),(822,930),(820,1110),(746,1140),(746,1250),(880,1230),(960,1120)))
    al=(sails*0+hole).astype(np.float32); near=nd.binary_dilation(np.maximum(solid,deck)>.5,iterations=4); up=np.zeros((H,W),bool); up[:215]=1
    s.patch(al*up*~near,0,src=~near&~hole&(np.mgrid[0:H,0:W][0]<300),extra=(hole&up&~(solid>.5)).astype(np.float32))
    gy,gx=np.mgrid[0:H,0:W]; rest=hole&~up&~(np.maximum(solid,deck)>.5); hh,ss_,vv=s.hsv[...,0],s.hsv[...,1],s.hsv[...,2]; ok=~near&~nd.binary_dilation(sails>.12,iterations=7)&(hh>np.where(gy>318,48,62))&(hh<205)&(ss_>.25)&(vv>.25)&~((gx<705)&(gy>232)&(gy<330))
    s.patch((rest&(gx<820)).astype(np.float32),0,src=nd.binary_opening(ok,iterations=2)); s.patch((rest&(gx>=820)).astype(np.float32),0,src=~near&~hole,mode='shift')
    # soft far bushes over the smooth fill, copied from the hillside on the right
    for x0,y0,x1,y1,tx,ty,fl in[(952,262,1012,318,716,268,1),(955,300,1015,345,752,318,0)]:
        c=O[y0:y1,x0:x1]; c=c[:,::-1] if fl else c; h_,w_=c.shape[:2]; Yg,Xg=np.mgrid[0:h_,0:w_]; e=np.clip((1-np.hypot((Xg-w_/2)/(w_/2),(Yg-h_/2)/(h_/2)))*2.2,0,1)*rest[ty:ty+h_,tx:tx+w_]*(gx[ty:ty+h_,tx:tx+w_]<820); L=lambda a:np.stack([nd.gaussian_filter(a[...,k],14) for k in range(3)],-1); t=s.base[ty:ty+h_,tx:tx+w_]; s.base[ty:ty+h_,tx:tx+w_]=np.clip(t+(c-L(c))*nd.gaussian_filter(e,1.5)[...,None],0,1)
    s.patch((rest&(gx<820)&(gy>399)).astype(np.float32),0,src=~near&~hole&(gy>404)&(hh<62)&(vv<.55)&(gx<776)); s.patch(ell((774,217,20,9))*(1-solid),1,src=~near&(gy<240))
    # tiled cap: colour fitted to the tiles that show, rows and joints drawn over it
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X,Y=(xx-740)*4,(yy-140)*4; rows=[(128,.0,0),(165,150,6),(215,225,12),(275,280,18),(335,325,22),(400,355,26),(455,365,30),(490,352,34)]; ex=505.
    L=np.interp(yy[:,0]*4-560,[70,128,160,238,340,425,470,522],[478,470,400,316,240,178,186,240]); Rr=np.interp(yy[:,0]*4-560,[70,128,170,262,350,432,486,522],[532,560,640,730,790,832,826,740]); U=(X-(L+Rr)[:,None]/2)/((Rr-L)[:,None]/2)
    capm=poly(cap)>.5; vis=capm&~nd.binary_dilation(sails>.05,iterations=6)&(nd.binary_erosion(capm,iterations=3)); T=(Y-128)/400
    B=lambda u,t: np.stack([np.ones_like(u),u,t,u*t,u*u,t*t,u**3,np.tanh((u-.15)*6),np.tanh((u-.15)*6)*t],-1); w=np.linalg.lstsq(np.nan_to_num(B(U[vis],T[vis])),O[vis],rcond=None)[0]; cc=np.clip(np.nan_to_num(B(np.clip(U,-1,1),T))@w,0.05,1).astype(np.float32); cc*=1.04
    im=Image.new('L',(W*4//4*1,H),0); big=Image.new('L',(260*4,400*4),0); d=ImageDraw.Draw(big); sag=lambda u,k:(1-u*u)*k; yr=[128,165,215,272,332,392,447,492]; bnd=lambda y:(float(np.interp(y,yy[:,0]*4-560,L)),float(np.interp(y,yy[:,0]*4-560,Rr)))
    def pt(u,y,k): l,r=bnd(y); return ((l+r)/2+u*(r-l)/2, y+sag(u,k))
    us=np.linspace(-1,1,40)
    for i,y in enumerate(yr[1:]): d.line([pt(u,y-8,20+i*3) for u in us],fill=235,width=8,joint='curve')
    for i in range(7):
        n=5+i
        for j in range(1,2*n): 
            if (j+i)%2: 
                u=math.sin(math.pi/2*(j/n-1)); d.line([pt(u,yr[i]-8,17+i*3),pt(u,yr[i+1]-8,20+i*3)],fill=190,width=6)
    ln=np.zeros((H,W),np.float32); ln[140:540,740:1000]=np.asarray(big.resize((260,400),Image.LANCZOS)).astype(np.float32)/255
    hi=np.clip(np.roll(ln,1,0)-ln,0,1); cc=cc*(1-.55*ln[...,None])*(1+.16*hi[...,None]); cc=np.where(((Y>505+sag(np.clip(U,-1,1),38)))[...,None],cc*0+np.array([.36,.13,.12])*(1.1-.25*U[...,None].clip(-1,1)),cc)
    # tower: plaster in four shades, three beams, faint courses
    big=Image.new('RGB',(1040,1600),(0,0,0)); d=ImageDraw.Draw(big); smp=lambda x,y,r=5:tuple(int(v*255) for v in np.median(O[int(140+y/4)-r//2:int(140+y/4)+r//2+1,int(740+x/4)-r//2:int(740+x/4)+r//2+1].reshape(-1,3),0)); d.rectangle([0,0,1040,1600],fill=(216,192,164))
    a0,a1=np.array([226,196,152]),np.array(smp(420,1040)); b0,b1=np.array([140,122,130]),np.array([150,128,130])
    for y in range(480,1200,4):
        k=(y-540)/560; f=lambda a,b:tuple(int(v) for v in np.clip(a+(b-a)*np.clip(k,0,1),0,255)); xb=508+(y-540)*.04; xr=695+(y-540)*.16
        d.rectangle([0,y,1040,y+4],fill=f(a0,a1)); d.rectangle([xb,y,1040,y+4],fill=f(b0,b1)); d.rectangle([xr,y,1040,y+4],fill=tuple(int(v*.93) for v in f(b0,b1)))
    for y in range(870,1150,46): d.line([(540,y+8),(770,y-10)],fill=(112,92,98),width=3)
    for (x0,y0,x1,y1,wd,c) in[(700,540,790,1115,38,smp(722,640,3)),(286,560,226,1110,40,smp(236,1000,3)),(528,540,546,1140,40,(126,66,30))]: d.line([(x0,y0),(x1,y1)],fill=(66,38,28),width=wd+7); d.line([(x0,y0),(x1,y1)],fill=c,width=wd); d.line([(x0-wd*.3,y0),(x1-wd*.3,y1)],fill=tuple(int(v*1.22) for v in c),width=6)
    tc=np.zeros((H,W,3),np.float32); tc[140:540,740:1000]=np.asarray(big.resize((260,400),Image.LANCZOS)).astype(np.float32)/255
    shd=np.clip(1-(Y-540-sag(np.clip(U,-1,1),20))/70,0,1)*.16; tc*=(1-shd[...,None])
    # balcony end: the painted left end, turned round
    mir=cv2.remap(O,(2*863.2-xx).astype(np.float32),yy,cv2.INTER_LINEAR)*.86
    hs=nd.gaussian_filter(hole.astype(np.float32),.9)
    for c,mm in((tc,poly(tw)),(cc,poly(cap)),(mir,deck)): k=(hs*nd.gaussian_filter(mm,.6))[...,None]; s.base=s.base*(1-k)+c*k
def town():
    s=Land('town','Storybook Town'); q=s.hsv; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); hx,hy=830.5,243.5; k=math.sqrt(.5)
    # one clean sail, turned four ways
    ul=poly([(709,56),(824,180),(806,204),(828,232),(820,246),(796,218),(782,222),(673,96)]); ur=poly([(965,62),(1011,108),(893,238),(872,222),(842,250),(828,238),(860,200)]); ll=poly([(781,257),(800,268),(822,242),(840,254),(812,290),(710,417),(673,376)]); lr=poly([(878,274),(1008,398),(972,436),(846,306),(850,290),(826,254),(838,240)])
    x0,y0,x1,y1=660,46,842,256; blu=(q[...,0]>165)&(q[...,0]<225)&(q[...,1]>.16)&(ul>.5); core=nd.binary_erosion(ul>.5,iterations=7); alpha=nd.gaussian_filter(nd.binary_erosion((ul>.5)&~(nd.binary_dilation(blu&~core,iterations=1)),iterations=1).astype(np.float32),.7); sail=cut(s.base,alpha,(x0,y0,x1,y1)); s.add('sail',sail); hub=nd.gaussian_filter(ell((830.5,243.5,14,14)),.7); s.add('hub',cut(s.base,hub,(812,225,849,262)))
    mill_back(s,np.maximum.reduce([ul,ur,ll,lr,ell((830.5,243.5,19,19))]))
    for n in range(4): s.p('sail',hx,hy,(hx-x0)/(x1-x0),(hy-y0)/(y1-y0),1.,r=90*n,rot=[osc('saw',360,12,0)],loop='mill')
    s.p('hub',hx,hy,.5,.5,1.,rot=[osc('saw',360,12,0)],loop='mill')
    for i,(b,inn) in enumerate([((1054,462,1160,534),poly([(1056,522),(1072,472),(1105,480),(1150,464),(1158,480),(1140,514),(1106,533)])),((878,716,1030,824),poly([(880,768),(925,718),(962,755),(1026,762),(1000,806),(980,822),(915,800)]))]):
        g=grab(s.base,b,inn,5); s.cutout(f'book{i}',g,(b[0]-3,b[1]-3,b[2]+3,b[3]+3),4); cx,cy=(b[0]+b[2])/2,(b[1]+b[3])/2; s.p(f'book{i}',cx,cy,.5,.5,1.,dy=[osc('sin',9,5,i*.4)],dx=[osc('sin',5,10,i*.3)],rot=[osc('sin',4,5,i*.4+.2)],loop='pages')
    # a loose page with big round lines
    S=sp.S; im=sp._c(46,56); d=ImageDraw.Draw(im); d.rounded_rectangle([3*S,3*S,43*S,53*S],5*S,fill=(124,84,54,255)); d.rounded_rectangle([5*S,5*S,41*S,51*S],4*S,fill=(255,248,226,255))
    for y,w in((14,26),(23,20),(32,27),(41,14)): d.rounded_rectangle([10*S,(y-2)*S,(10+w)*S,(y+2)*S],2*S,fill=(176,150,120,255))
    s.add('page',sp._d(im,46,56)); s.add('leafpage',sp._d(im,46,56).resize((34,30),Image.LANCZOS))
    for n,(y,z,p) in enumerate([(560,.95,0),(330,.7,.37),(760,1.1,.7)]): s.p('page',-60,y,.5,.5,z,dx=[osc('saw',1800,20,p)],dy=[osc('sin',46,10,p),osc('saw',-90,20,p)],rot=[osc('sin',26,5,p)],sx=[['cos',1,10/3,round(p,3)]],loop='pages')
    # lamps
    lm=[(212,262),(404,316),(666,228),(1019,266),(193,478),(685,466),(919,504),(1088,640)]; s.add('lamp',sp.orb(170,(1,.84,.42),.34))
    for n,(x,y) in enumerate(lm): s.p('lamp',x,y,.5,.5,1.05 if y>400 else .85,sc=[osc('ease',.22,4,n*.13)],a=[['ease',.62,4,round(n*.13%1,3)]],add=.9,loop='lamps')
    s.p('lamp',1345,690,.5,.5,1.3,a=[['ease',.4,5,0]],add=.9,loop='library')
    for n in range(3): s.p('leafpage',1346,694,.0,.95,1.,sx=[['cos',.98,5,round(n/3,3)]],dy=[osc('ease',-7,2.5,n/3*2)],a=[['half',1,5,round(n/3,3)],['fade',1,2.5,round(n/3*2%1,3)]],loop='library')
    fl=[(568,112,632,130,44,9),(473,440,552,450,48,10),(602,418,662,428,40,9),(567,528,658,540,56,11),(985,556,1052,566,50,10),(767,626,824,634,46,9)]
    tri=[(664,652),(702,674),(744,694),(780,706),(817,718),(868,734),(520,494),(538,490),(553,484),(568,478),(585,470)]
    s.sw=dict(anchors=[(60,640,170,.9),(500,200,150,.9),(1075,220,90,1),(1580,300,170,.8),(425,150,100,1),(275,420,60,1.6),(1290,700,60,0),(1120,900,75,1.6),(630,900,90,1.2),(710,910,70,1.3),(700,680,70,1.5),(740,540,50,1.6),(930,540,60,1.5),(1570,900,110,1),(515,800,75,1.4),(160,740,75,1.5),(915,690,55,1.6),(970,710,55,2.2),(1060,320,60,1.4),(505,560,60,1.6),(435,520,50,1.6),(55,790,70,1.6),(1200,900,60,2.4)],
      flags=fl+[(x,y-12,x+1,y+22,34 if x>600 else 18,5 if x>600 else 3,.5) for x,y in tri],steams=[(1487,60,1540,5,60,7),(1628,250,1645,155,55,7)])
    s.veg=s.veg*(1-poly([(740,150),(960,150),(985,600),(740,600)])*0); s.u.update(sway=[5,7,800,1.5],glow=[5,.2])
    steam_puffs(s,[(1487,60),(1628,250),(1445,398),(92,6)],'smoke',n=3,per=6,rise=92,size=.5,side=24,a=.9)
    sw=np.zeros((H,W),np.float32)
    s.loops=[['mill','Windmill sails turn'],['lamps','Lamp glow'],['flags','Bunting and flag flutter'],['pages','Page and book drift'],['smoke','Chimney puffs'],['library','Library book pages'],['leaves','Swaying trees and bushes']]; s.parts=dict(flags=['flag'],leaves=['sway']); s.write()
def grove():
    s=Land('grove','Discovery Grove'); q=s.hsv; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); A=np.zeros((H,W),np.float32)
    bf=[('bfA',(1080,130,1146,196)),('bfB',(898,488,988,578)),('bfC',(856,698,940,778))]
    for n,b in bf: g=grab(s.base,b,None,6,16); s.add(n,cut(s.base,g,(b[0]-3,b[1]-3,b[2]+3,b[3]+3))); A=np.maximum(A,g)
    lf=[(838,232,896,274),(953,174,1001,207),(938,130,986,151),(1200,115,1234,141),(1416,148,1442,192)]
    for k,b in enumerate(lf): g=grab(s.base,b,None,5,8); s.add(f'leaf{k}',cut(s.base,g,(b[0]-3,b[1]-3,b[2]+3,b[3]+3))); A=np.maximum(A,g)
    air=poly([(170,140),(210,140),(210,190),(170,190)],[(600,160),(850,160),(850,310),(630,240)]); pk=nd.binary_opening((q[...,0]>325)&(q[...,1]>.25)&(q[...,2]>.7)&(air>.5),iterations=1); P=comps(pk,40,1500)
    for k,c in enumerate(P): a,x,y=lift(s,c,f'petal{k}'); A=np.maximum(A,a)
    print('petals',len(P)); low=yy>400; s.patch(A*~low,4,extra=ell((1090,176,14,9),(1082,176,10,6),(840,262,6,6))); s.patch(A*low,4,extra=ell((976,532,14,16),(860,720,12,12),(940,722,10,10)),mode='shift')
    sky=poly([(130,90),(330,110),(420,60),(560,40),(700,0),(1260,0),(1340,120),(1540,150),(1540,240),(1100,240),(840,330),(660,240),(560,190),(520,130),(400,100),(320,180),(230,190),(130,170)])
    for n,p,b in[('clA',[(966,102),(985,80),(1024,66),(1040,50),(1066,44),(1080,24),(1104,14),(1140,20),(1158,44),(1190,50),(1206,74),(1236,84),(1256,100),(1200,106),(1020,108)],(958,6,1262,116)),('clB',[(630,126),(650,110),(670,104),(684,82),(710,71),(740,80),(756,98),(780,108),(802,126)],(624,64,808,132))]:
        g=grab(s.base,b,poly(p),5,10); s.add(n,cut(s.base,g,b)); s.patch(np.maximum(g,poly(p)),7)
    bl=((q[...,0]>175)&(q[...,0]<225)).astype(np.float32); s.clip=nd.gaussian_filter(sky*nd.binary_opening(nd.binary_closing(bl>.5,iterations=8),iterations=3),3)
    crossers(s,'clA',[(66,.95,80,.42),(120,.6,80,.9)],'clouds'); crossers(s,'clB',[(104,1.,40,.2),(40,.8,80,.66)],'clouds')
    s.butterflies([('bfA',1112,190,130,50,1.,12,.5),('bfB',900,520,150,60,1.,12,.6),('bfC',780,720,120,46,1.,12,.5)],'butter')
    s.fallers(20,'petals',[f'petal{k}' for k in range(len(P))] or ['leaf0'],(9,12),(.6,1.05),170,.6,x=(-150,1450),sway=40,y1=900); s.fallers(5,'petals',[f'leaf{k}' for k in range(5)],(12,16),(.8,1.),140,.4,x=(100,1500),sway=50,y1=880)
    pets=[(340,528,80,100),(200,565,60,75),(485,560,62,78),(118,665,54,56),(570,640,60,56),(212,745,62,36),(498,738,60,40),(364,780,75,28)]
    fw=[(711,352,22),(765,382,14),(985,344,20),(1107,265,24),(1232,175,20),(1274,192,14),(451,425,20),(485,448,16),(55,549,28),(216,855,36),(958,816,38),(881,894,26),(965,893,28),(1420,900,26),(360,330,12),(940,360,12)]
    s.veg=np.maximum(s.veg,nd.gaussian_filter(np.maximum(ell(*pets),ell(*[(x,y,r+3,r+3) for x,y,r in fw])),3)); wood=poly([(212,680),(230,640),(300,620),(400,620),(470,640),(490,690),(470,730),(400,748),(290,745),(225,720)]); s.veg*=1-nd.gaussian_filter(wood,3)
    s.sw=dict(anchors=[(352,690,300,1.3)]+[(x,y+r*2.,r*2.2,5) for x,y,r in fw]+[(180,60,330,.9),(1560,60,330,.9),(1450,150,250,.9),(255,290,130,2.6),(610,280,100,2.6),(1000,340,130,2.6),(1115,310,60,3),(1255,240,60,3),(1315,250,55,1.8),(1382,275,55,1.6),(1140,470,75,2),(1200,540,60,2),(1255,490,80,2),(1450,510,120,1.8),(1040,600,90,2),(1130,600,60,2),(1000,640,110,2),(1145,680,40,3),(1525,510,45,2.4),(60,840,170,2.2),(180,880,110,2.2),(720,928,150,2.4),(900,928,150,2.4),(1110,928,75,3),(1590,928,190,2.2),(1600,540,170,1.8),(1640,440,130,2),(190,440,110,1),(90,500,90,1.2),(40,470,120,2.2),(40,640,90,2.4),(420,490,60,2.6),(525,300,40,3),(398,340,50,3),(330,350,40,3),(130,810,120,1),(600,780,110,1.4),(1510,330,60,2.6)],rustle=(s.veg*(yy>260)*.8,1.8))
    s.u.update(sway=[6,8,700,3],glow=[8,.16],glowc=[1,.95,.6]); s.glow=np.clip(halo((515,95),120),0,1)
    s.glints([(176,419),(221,417),(107,492),(36,772),(88,854),(140,893),(840,573),(1031,490),(1106,827),(1290,880),(830,785),(1143,807),(963,637),(1590,598),(693,850),(665,893),(868,553),(1325,897),(1066,220),(911,181),(75,835)],'dew',(.4,.75),(5,5,5))
    s.loops=[['petals','Drifting petals and leaves'],['plants','Swaying trees, flowers and grass'],['butter','Fluttering butterflies'],['dew','Sparkling dew'],['clouds','Puffy cloud drift']]; s.parts=dict(plants=['sway'],dew=['glow']); s.write()
def canyon():
    s=Land('canyon','Tinker Canyon'); q=s.hsv; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    # gears: drawn whole, in the painted gears' places, sizes and colours, so they can turn
    G=[('gA',1052.5,286,42,52.5,(216,142,52),13,1,6),('gB',1106,331,21.5,27,(168,128,82),13,-1,3),('gC',1104,466,40,43,(200,124,42),12,-1,6),('gD',1139.5,500,35.5,48,(136,110,92),12,1,6),('gE',1056.5,534,48.5,60,(196,120,58),13,-1,8),('gF',1050,589,39,43.5,(182,100,44),13,1,4),('gG',1123.5,582,29.5,35.5,(84,150,192),12,-1,4),('gH',643,476,28,31,(176,96,42),12,1,4)]
    H0=ell(*[(x+5,y-1,a+7,b+4) for _,x,y,a,b,*_ in G]); s.patch(H0,1)
    s.add('gdisc',gear_disc()); s.add('gshade',gear_shade())
    for i,(nm,x,y,a,b,c,n,dr,per) in enumerate(G):
        f,bk,b2,hb=gear(c,n); s.add(nm+'s',b2); s.add(nm,f); s.add(nm+'b',bk); s.add(nm+'h',hb); z=round(b/60,4); sq=round(a/b,3); th=8*a/42
        s.p('gdisc',x+th*.6,y,.5,.5,z,qx=sq,loop='gears')
        for e in(1,.88,.76,.64,.52,.4,.28,.16): s.p(nm+('b' if e==1 else 's'),x+th*e,y,.5,.5,z,qx=sq,rot=[osc('saw',360*dr,per,.1*i)],loop='gears')
        s.p(nm,x,y,.5,.5,z,qx=sq,rot=[osc('saw',360*dr,per,.1*i)],loop='gears'); s.p('gshade',x,y,.5,.5,z,qx=sq,loop='gears'); s.p(nm+'h',x,y,.5,.5,z,qx=sq,loop='gears')
    s.add('gfog',sp.mist(150,(.80,.66,.50),.8,91))
    for x,y,z in[(1052,632,.62),(1120,622,.62),(1160,590,.45),(1090,640,.6)]: s.p('gfog',x,y,.5,.5,z,sy=[['k',.6]],a=[['k',.9]])
    s.add('glint',sp.glint(40)); 
    for i,(nm,x,y,a,b,*_,per) in enumerate(G[:7]): s.p('glint',x-a*.45,y-b*.55,.5,.5,.55,a=[['tw',.95,6,round(i*.17,3)]],add=.5,loop='gears')
    dust=[(500,470,1.4,120,0),(570,440,1.,90,.4),(940,670,1.3,110,.6),(1230,520,1.1,80,.2),(820,850,1.2,80,.8),(680,220,1.,60,.5)]
    for i in range(3): s.add(f'dust{i}',sp.mist(200,(.93,.76,.55),.5,80+i))
    for k,(x,y,z,dx,p) in enumerate(dust):
        for r0 in(0,.5): s.p(f'dust{k%3}',x-dx/2,y,.5,.5,z,sy=[['k',.7]],dx=[osc('saw',dx,16,p+r0)],dy=[osc('saw',-24,16,p+r0)],a=[['ease',.6,16,round((p+r0)%1,3)]],loop='beams')
    beam=poly([(430,0),(620,0),(760,250),(640,250)],[(420,90),(500,60),(690,300),(600,300)]); s.glow=np.clip(nd.gaussian_filter(beam,16)*.7*np.clip(1.1-yy/330,0,1)+halo((1512,180),60)*1.1+halo((1318,635),34)*1.1,0,1)
    s.motes(s.scatter(poly([(440,20),(620,20),(780,280),(620,420),(480,300)],[(250,280),(560,260),(540,380),(250,380)]),30,24),'beams','mote',sp.orb(18,(1,.88,.5),.32),8,-70,50,(.35,.9),.95,.7)
    s.add('lamp',sp.orb(260,(1,.78,.34),.33)); s.p('lamp',1512,180,.5,.5,1.35,sc=[osc('ease',.16,3,0),osc('sin',.03,.75,0)],a=[['ease',.65,3,0]],add=.9,loop='lantern'); s.p('lamp',1318,635,.5,.5,.6,sc=[osc('ease',.16,3,.4)],a=[['ease',.65,3,.4]],add=.9,loop='lantern')
    im,d=sp._blob((14,20),[('e',(3,7,11,18),(255,196,70,255)),('p',[(7,1),(10.4,10),(3.6,10)],(255,196,70,255))],(255,150,40,255),.8); d.ellipse([5*sp.S,10*sp.S,9*sp.S,17*sp.S],fill=(255,250,210,255)); s.add('flame',sp._d(im,14,20)); s.p('flame',1512,193,.5,.95,1.1,sy=[['k',.86],['ease',1.3,1.5,0]] if 0 else None,sc=[osc('sin',.10,.75,0)],sk=[osc('sin',.16,1.5,0)],rot=[osc('sin',6,.75,.2)],loop='lantern')
    s.sw=dict(anchors=[(1010,245,95,1.6),(985,630,75,1.6),(430,250,75,1.4),(560,250,45,1.8),(140,390,90,1.2),(235,600,70,2.4),(1455,460,70,1.5),(985,310,45,1.8),(445,560,40,3),(620,620,45,3),(60,730,75,2.6),(60,928,150,2.4),(1335,928,75,3),(560,900,75,3),(640,860,75,3),(715,760,75,2.6),(1258,705,22,3),(1062,712,18,3),(330,430,70,2),(255,640,30,3)],flags=[(1352+k*25,604+k*9,1349+k*25,640+k*9,32,9,.5) for k in range(7)],rustle=(s.veg*(yy>230)*.7,1.5))
    s.clip=nd.gaussian_filter(poly([(190,240),(560,240),(570,390),(190,390)]),12); s.u.update(heat=[215,385,2.2,4],sway=[5,7,640,2.5],glow=[3,.22],glowc=[1,.8,.4])
    gv=load(f'{UP}/grove.png')
    for nm,b in[('bfA',(1080,130,1146,196)),('bfB',(898,488,988,578))]: a=grab(gv,b,None,6,16); s.add(nm,cut(gv,a,(b[0]-3,b[1]-3,b[2]+3,b[3]+3)))
    s.butterflies([('bfA',700,400,170,60,.75,10,.5),('bfB',1240,600,130,50,.6,10,.5)],'butter')
    s.glints([(330,300),(450,290),(520,320),(270,340)],'heat',(.4,.6),(4,4,4))
    s.loops=[['beams','Dust in sunbeams'],['gears','Turning copper gears'],['lantern','Glowing cave lantern'],['heat','Heat shimmer over the Warm Ledge'],['plants','Swaying sagebrush'],['awning','Market awning flutter'],['butter','Drifting butterflies']]; s.parts=dict(lantern=['glow'],heat=['heat'],plants=['sway'],awning=['flag']); s.write()
