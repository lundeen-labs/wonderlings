from landkit import *; import sprites as sp, math
L='waterfall'; M=load(f'{UP}/{L}.png'); I=ids('wf_id0.png')
def register(raw, ref):
    a=cv2.imread(raw); a=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA); g=lambda x: cv2.GaussianBlur(x,(0,0),2).astype(np.float32)/255
    A=g(cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)); B=g(cv2.cvtColor((ref[...,::-1]*255).astype(np.uint8),cv2.COLOR_BGR2GRAY)); m=np.eye(2,3,dtype=np.float32)
    cc,m=cv2.findTransformECC(B,A,m,cv2.MOTION_AFFINE,(3,80,1e-6),None,5); print('ecc',cc,m.round(3).tolist())
    a=cv2.warpAffine(a,m,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE); return a[...,::-1].astype(np.float32)/255
P=register('wf_plate_raw.png',M)
sm=nd.binary_dilation((P.max(-1)<.06)&(np.abs(np.arange(H)-464)[:,None]<9),iterations=3); P=cv2.inpaint(u8(P),u8(sm.astype(float)),5,cv2.INPAINT_TELEA).astype(np.float32)/255
yy,xx=np.mgrid[0:H,0:W]
wat=I['blue'].copy(); fall=I['red'].copy(); wht=I['white']
# the repaint dropped the little spill on the boulder and the puddles: keep the painting's own there
spill=poly([(1120,520),(1420,520),(1420,600),(1280,800),(1300,870),(1120,880)])*(xx+yy*.0<1420); slide=poly([(1215,780),(1225,730),(1300,690),(1440,560),(1540,440),(1650,470),(1650,540),(1300,840),(1220,820)])
keep=nd.gaussian_filter((spill*(1-slide)>.5).astype(np.float32),2)
rep=np.clip(wat+fall+nd.maximum_filter(wht,7)*1.6,0,1)*(1-keep)
rep=np.maximum(rep,poly([(740,360),(745,470),(800,440),(830,520),(700,575),(560,560),(585,380)])*.9*(nd.gaussian_filter(I['green'],2)<.1))
base=feather(match(P,M,rep),M,rep,grow=5,soft=2)
# calm the falls a little more: the flow brings its own streaks
fs=np.stack([nd.gaussian_filter(base[...,c]*fall,(16,5))/(nd.gaussian_filter(fall,(16,5))+1e-3) for c in range(3)],-1)
fa=nd.gaussian_filter(np.clip(fall*1.0,0,1),1.2)[...,None]; base=base*(1-fa)+fs*fa
wa=(wat*(1-keep))[...,None]; ws=calm(base,wat,9); wa=nd.gaussian_filter(wa[...,0],1.0)[...,None]*.8; base=base*(1-wa)+ws*wa
# the white foam sits on water or falls: let the flow run under it
near_f=nd.gaussian_filter(fall,10); near_w=nd.gaussian_filter(wat,10); fw=wht*(near_f>near_w*1.1)*(near_f>.12); ww=wht*(near_w>.12)*(1-(fw>0))
fall=np.clip(fall+fw,0,1); wat=np.clip(wat+ww,0,1)
fall=tidy(fall,900); wat=tidy(wat,160)
fall=np.maximum(fall,nd.grey_closing(fall,9)*(nd.gaussian_filter(I['black']+I['green'],1)<.35)); wat=np.maximum(wat,nd.grey_closing(np.clip(wat+fall,0,1),7)*(fall<.02)*(wat>.02))
fall=nd.gaussian_filter(fall,.8); wat=np.clip(wat,0,1-fall)
strokes=[([(0,12),(120,10),(210,8)],26),([(40,50),(78,110),(100,250),(112,300)],24),([(120,18),(165,90),(192,230)],26),([(200,8),(236,70),(262,190)],24),
 ([(500,262),(590,300),(612,345)],34),([(590,330),(618,400),(640,545)],26),([(655,296),(692,360),(722,525)],26),([(955,235),(950,280),(946,320),(945,490)],24),
 ([(1118,300),(1097,380),(1090,520)],24),([(1185,345),(1160,420),(1148,530)],24),([(1310,262),(1290,300),(1283,350)],24),([(1470,275),(1486,310),(1492,375)],20),
 ([(330,812),(440,745),(520,715)],34),([(420,775),(470,840),(505,930)],24),([(520,770),(560,850),(592,930)],24),([(575,745),(620,830),(648,930)],24),
 ([(1575,470),(1480,570),(1400,690),(1290,785),(1235,790)],34),([(1330,560),(1240,600),(1222,640),(1215,720)],14),([(1350,600),(1345,665)],8),
 ([(620,205),(690,235),(735,215)],50),([(1090,205),(1010,205),(958,250)],50),([(1590,385),(1420,380),(1260,320),(1140,300)],38),
 ([(650,565),(745,590),(775,650),(790,740)],44),([(1095,560),(1000,590),(970,650),(955,740)],44),([(870,520),(870,600),(872,740),(880,840),(900,930)],50),([(790,740),(810,840),(840,930)],40),([(955,740),(940,840),(930,930)],40),([(650,900),(780,890),(880,930)],40),([(1080,920),(960,880),(900,930)],40)]
D=direction(strokes,[(1406,235,120)])
lamA=np.where(half(fall)>.4,210,120).astype(np.float32); lamB=np.where(half(fall)>.4,120,66).astype(np.float32)
lamA,lamB=[nd.gaussian_filter(x,5) for x in(lamA,lamB)]
C1=wave(D,lamA,1.35,1,.9); C2=wave(D,lamB,1.0,2,.9)
anch=[(495,135,95,3.2),(605,115,60,3),(692,118,60,3),(1222,120,95,3.2),(60,375,120,3),(500,500,120,3),(1170,540,95,3),(1430,512,50,3.5),(800,440,60,3),(845,475,40,2),
 (95,880,170,2.6),(285,820,48,3),(205,905,70,2.6),(1640,370,110,2.8),(1640,275,90,2.8),(1580,890,170,2.6),(30,590,140,2),(372,500,50,3),(400,95,40,3),(1475,760,40,3),(1640,650,60,2.5),(20,215,45,3),
 (800,330,1,0),(880,330,1,0),(1000,300,1,0),(1540,130,60,.2),(1230,240,60,.2),(1400,330,80,.2),(1560,280,60,.2),(545,365,60,.2),(640,720,90,.5),(1280,420,110,.3),(780,290,80,.4)]
V,Ph=sway(I['green'],anch)
# hanging moss swings from its top
for x,y,r in[(776,312,70),(806,318,70),(840,315,40),(876,318,100),(990,292,70),(1008,292,55),(1030,290,30)]:
    pass
glow=np.clip(I['black']*0,0,1); hsv=cv2.cvtColor(M,cv2.COLOR_RGB2HSV)
rb=(hsv[...,1]>.32)*(poly([(860,0),(1000,0),(1190,130),(1190,180),(1130,180),(1010,90),(870,60)])+poly([(820,600),(860,480),(960,390),(1090,350),(1090,430),(1000,480),(930,600)]))
glow=np.maximum(glow,nd.gaussian_filter(np.clip(rb,0,1).astype(np.float32),5)*.9)
clip=1-poly([(146,300),(150,258),(170,232),(215,206),(270,188),(330,178),(410,176),(452,190),(470,215),(470,330),(200,360)])
save(L,base,wat,fall,C1,C2,V,Ph,glow=glow,clip=nd.gaussian_filter(clip,1.2))
# ---- pieces
A=Atlas(); rng=np.random.default_rng(7); PC=[]
for i in range(4): A.add(f'puff{i}',sp.puff(110,seed=11+i,shade=(.80,.94,.97),soft=9,flat=True))
for i in range(3): A.add(f'mist{i}',sp.mist(128,seed=20+i))
A.add('drop',sp.drop(14)); A.add('glint',sp.glint(40)); A.add('bub',sp.bubble(30)); b,w=sp.dragonfly(); A.add('dfb',b); A.add('dfw',w)
def splash(x0,y0,x1,y1,n,s,drops,mist=2,up=1.,loop='falls',clip=None):
    """foam heap along the foot of a fall: puffs that swell and settle, drops that jump, mist that lifts"""
    for k in range(mist):
        u=(k+.5)/mist; per=[6,8,7][k%3]; X,Y=x0+(x1-x0)*u,y0+(y1-y0)*u
        for q in(0,.5): PC.append(piece(f'mist{k%3}',X,Y-6*s,.5,.6,s*1.25,dx=[osc('sin',9*s,per,u)],dy=[osc('saw',-46*s*up,per,q+u)],sc=[osc('saw',.5,per,q+u)],a=[['ease',.62,per,round((q+u)%1,3)]],loop='mist',clip=clip))
    for k in range(n):
        u=(k+.5)/n; j=rng.normal(0,.16); X=x0+(x1-x0)*u+rng.normal(0,5*s); Y=y0+(y1-y0)*u+rng.normal(0,4*s); big=(.55+.5*math.sin(math.pi*u))*s*(.52+rng.uniform(-.07,.09)); per=[1.6,2,2.4][k%3]
        PC.append(piece(f'puff{k%4}',X,Y,.5,.72,big,dy=[osc('ease',-7*s,per,u*2.3)],sc=[osc('ease',.26,per,u*2.3)],dx=[osc('sin',3*s,per*2,u)],rot=[osc('sin',4,per*2,u*3)],a=[['k',.95]],flip=int(k%2),loop=loop,clip=clip))
    for k in range(drops):
        u=rng.random(); per=rng.choice([.9,1.,1.2,1.4]); q=rng.random(); hx=rng.normal(0,24*s); PC.append(piece('drop',x0+(x1-x0)*u,y0+(y1-y0)*u-6*s,.5,.5,s*rng.uniform(.38,.8),dx=[osc('saw',hx,per,q)],dy=[osc('par',-rng.uniform(26,64)*s*up,per,q)],a=[['fade',1,round(per,2),round(q,3)]],loop=loop,clip=clip))
splash(112,272,300,172,9,1.0,10,clip=1); splash(105,300,140,315,3,.6,3,1,clip=1); splash(615,558,775,560,9,1.05,14,3); splash(918,494,985,498,4,.46,6,1); splash(1015,548,1110,556,5,.8,8,2); splash(1225,346,1312,360,5,.58,7,1); splash(1462,378,1528,382,4,.5,6,1); splash(590,926,690,905,5,.95,9,2); splash(1204,712,1226,716,2,.28,3,0); splash(1235,800,1275,812,3,.34,3,0)
# the spring: a bouncing crown of drops, small heap, bubbles that pop
for k in range(30):
    q=k/30*3.1; per=rng.choice([1.2,1.4,1.6]); a=rng.normal(0,1); PC.append(piece('drop',1408+a*4,222,.5,.5,rng.uniform(.5,1.15),dx=[osc('saw',a*52,per,q)],dy=[osc('par',-rng.uniform(50,140)*math.exp(-abs(a)*.30),per,q)],a=[['fade',1,float(per),round(q%1,3)]],loop='spring'))
for k in range(5): PC.append(piece(f'puff{k%4}',1376+k*15,230+(k%2)*4,.5,.75,[.20,.28,.34,.28,.20][k],sc=[osc('ease',.35,1.6,k*.31)],dy=[osc('ease',-6,1.6,k*.31)],a=[['k',.95]],loop='spring'))
for k in range(9):
    per=3.2; q=k/9; X=1300+rng.uniform(0,190); Y=250+rng.uniform(-20,22); PC.append(piece('bub',X,Y,.5,.5,rng.uniform(.35,.7),dy=[osc('saw',-26,per,q)],dx=[osc('sin',3,1.6,q)],sc=[osc('saw',.3,per,q)],a=[['fade',1,per,round(q,3)]],loop='spring'))
# rainbow sparkles
for k,(x,y) in enumerate([(870,545),(905,470),(960,415),(1030,378),(935,560),(985,455),(1050,60),(1105,105),(985,32),(930,30)]): PC.append(piece('glint',x,y,.5,.5,rng.uniform(.35,.6),a=[['tw',1,6,round(k*.37%1,3)]],rot=[osc('sin',14,6,k*.2)],add=.6,loop='rainbow'))
# water sparkles
for k,(x,y) in enumerate([(660,190),(1060,195),(1330,215),(1480,225),(1400,385),(820,585),(960,615),(860,780),(930,850),(810,900),(470,745),(1540,395),(560,275)]): PC.append(piece('glint',x,y,.5,.5,rng.uniform(.3,.5),a=[['tw',.9,[4,5,6][k%3],round(k*.61%1,3)]],add=.5,loop='river'))
# drops gather at fern tips and fall
for k,(x,y,dy) in enumerate([(598,540,62),(402,512,52),(575,142,70),(1248,512,60),(1092,552,48),(150,400,60),(1300,130,60)]):
    per=5; q=k*.29; PC.append(piece('drop',x,y,.5,.1,.62,dy=[osc('saw',dy,per/5,q*5)],a=[['fade',1,per/5,round(q*5%1,3)],['tw',1,per,round(q%1,3)]],loop='ferns'))
# two dragonflies on lazy figure-eights
for k,(x,y,rx,ry,s,per) in enumerate([(840,330,150,46,.62,16),(1240,640,130,60,.74,12)]):
    ph=k*.4; bob=osc('sin',3,1.2,k*.5); ch=dict(dx=[osc('sin',rx,per,ph)],dy=[osc('sin',ry,per/2,ph),bob],rot=[osc('sin',7,per/2,ph+.2)])
    PC.append(piece('dfw',x+8*s,y-2*s,.18,.92,s,sy=[['abs',1,.16,0]],a=[['k',.8]],loop='mist',**ch)); PC.append(piece('dfb',x,y,.42,.5,s,loop='mist',**ch)); PC.append(piece('dfw',x+3*s,y+1*s,.18,.92,s,sy=[['abs',1,.16,.12]],a=[['k',.95]],loop='mist',**ch))
rings=[(1406,236,120,4.8),(770,850,70,4),(990,840,70,5),(690,205,60,6),(1050,200,60,5),(1270,362,70,3.2),(1495,386,70,4),(700,585,120,3.2),(1050,570,100,4),(945,510,60,3.2),(1214,722,40,2.4),(420,790,50,5)]
pos,sz=A.pack(f'out/{L}/atlas.webp')
json.dump(dict(id=L,name='Word Waterfall',atlas=pos,pieces=PC,loops=[['falls','Falling water ribbons'],['river','River current'],['rainbow','Rainbow mist shimmer'],['ferns','Dripping ferns'],['spring','Spring bubbles'],['mist','Drifting mist and dragonflies']],
 parts=dict(falls=['fall'],river=['water','rings'],rainbow=['glow'],ferns=['sway']),
 u=dict(per=[3.5,2.4,1.5,1.0],look=[.26,.12,.34,.22],hi=[.86,.96,.95],fallc=[.90,.34,.62],sway=[5,8,1400,2],glow=[6,.32],glowc=[1,1,1],heat=[0,0,0,1],shade=[0,1,1,0],caus=[0,1,0,1],rings=[list(r) for r in rings])),open(f'out/{L}/land.json','w'))
print(len(PC),sz)
