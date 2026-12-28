import sys; sys.path.insert(0,'/tmp/q')
from hole import *
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
X0,Y0,WW,HH=660,40,360,430
S=4
paint=painting('town')[Y0:Y0+HH,X0:X0+WW]
def poly(p,soft=0):
    im=Image.new('L',(WW*S,HH*S)); ImageDraw.Draw(im).polygon([tuple(q) for q in p],fill=255)
    return np.asarray(im.resize((WW,HH),1),np.float32)/255
ex=np.zeros((HH,WW),bool)
def add(p):
    global ex; ex|=poly(p)>.3
add([(1340,1380),(1405,1430),(1400,1462),(1330,1420)]); add([(610,720),(700,690),(790,740),(835,800),(835,900),(812,975),(700,930),(600,900)]); add([(835,700),(868,735),(868,908),(830,908)]); add([(828,698),(850,698),(938,780),(912,808),(828,730)])
hub=ex.copy(); g=lambda n:nd.binary_dilation(mask(0)[Y0:Y0+HH,X0:X0+WW]|ex,iterations=n)
thin=g(4); hole=g(5); know=~g(6)
def flood(img,region,known,near=None):
    """Smooth colour inside a region from what is known in it; nothing leaks in from outside."""
    out=img.copy(); un=region&~known; ids=-np.ones(region.shape,int); ys,xs=np.nonzero(un); n=len(ys)
    if not n: return out
    ids[ys,xs]=np.arange(n); r=[];c=[];v=[]; b=np.zeros((n,img.shape[2])); deg=np.zeros(n)
    for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)):
        y,x=ys+dy,xs+dx; ok=(y>=0)&(y<region.shape[0])&(x>=0)&(x<region.shape[1]); k=np.nonzero(ok)[0]; y,x=y[k],x[k]
        k2=region[y,x]; k,y,x=k[k2],y[k2],x[k2]; deg[k]+=1
        u=ids[y,x]>=0; r+=list(k[u]); c+=list(ids[y,x][u]); v+=[-1]*u.sum(); np.add.at(b,k[~u],img[y,x][~u])
    deg+=1e-6; b+=1e-6*img[region&known].mean(0) if (region&known).any() else 0
    A=coo_matrix((np.r_[v,deg],(np.r_[r,np.arange(n)],np.r_[c,np.arange(n)])),(n,n)).tocsc()
    for i in range(img.shape[2]): out[ys,xs,i]=spsolve(A,b[:,i])
    return out
def layer(base,region,colour): return base*(1-region[...,None])+colour*region[...,None]
def lines(base,ls,col,width,alpha):
    im=Image.new('L',(WW*S,HH*S)); d=ImageDraw.Draw(im)
    for p in ls: d.line([tuple(q) for q in p],fill=255,width=width,joint='curve')
    a=np.asarray(im.resize((WW,HH),1),np.float32)[...,None]/255*alpha
    return base*(1-a)+np.array(col,float)*a
def quad(a,m,b,n=40):
    k=np.array([[p[0]**2,p[0],1] for p in (a,m,b)],float); c=np.linalg.solve(k,[a[1],m[1],b[1]]); x=np.linspace(a[0],b[0],n); return list(zip(x,np.polyval(c,x)))
rnd=np.random.RandomState(4)
# --- the garden behind
roofR=[(860,520),(940,556),(1004,600),(1054,662),(1114,748),(1158,828)]; roofL=[(500,832),(553,755),(632,652),(700,592),(800,520)]
lip=quad((520,885),(830,962),(1138,888))
dome=[(800,520),(806,476),(852,476),(858,520),*roofR,(1150,866),*lip[::-1],(506,862),*roofL]
EL=lambda y:557-(y-950)*55/300; ER=lambda y:1088+(y-950)*47/245
body=[(EL(900),900),(ER(900),900),(ER(1700),1700),(EL(1700),1700)]
railM=[(344,1395),(400,1352),(486,1328),(486,1560),(344,1560)]
D,B=poly(dome),poly(body)
mill=(np.maximum(D,B)>.02)
axis=816
slab=poly([(0,1010),(208,1052),(198,1200),(0,1230)])>.5
grassTop=[(0,1235),(110,1222),(200,1236),(290,1268),(338,1318),(330,1372),(250,1418),(130,1452),(0,1500)]
cliff=[(0,1500),(130,1452),(250,1418),(312,1392),(300,1720),(0,1720)]
G=poly(grassTop); C=poly(cliff)
lft=np.zeros((HH,WW),bool); lft[:, :165]=1
rest=lft&~mill&(G<.5)&(C<.5)&~slab;  
out=paint.copy()
c=flood(paint,np.ones((HH,WW),bool),know&~nd.binary_dilation(mill,iterations=2)); out[hole]=c[hole]
sky=~mill; sky[:,:165]=0; sky[285:,280:]=0
bgk=know&~nd.binary_dilation(mill,iterations=2)
c=flood(paint,sky,bgk); out[sky]=c[sky]
c=flood(paint,rest,bgk); out[rest]=c[rest]
c=flood(paint,slab&lft,know); out[slab&lft]=c[slab&lft]
# bush tops in the shade, like the ones beside them
def bush(base,x,y,r,lit,dark):
    yy,xx=np.mgrid[0:HH,0:WW]*S; q=np.hypot(xx-x,(yy-y)*1.15)/r
    a=np.clip((1-q)*r/9,0,1)*np.clip(1.25-(yy-y+r)/(1.7*r),0,1); t=np.clip(.55-(xx-x)/r*.25-(yy-y)/r*.55,0,1)[...,None]
    return base*(1-.8*a[...,None])+.8*(np.array(dark)*(1-t)+np.array(lit)*t)*a[...,None]
for x,y,r in ((420,1060,46),(352,1090,52),(285,1112,58),(395,1170,60),(330,1200,62),(250,1190,52),(450,1210,44)):
    ref=out[int(min(y/S+4,HH-1)),int(x/S)]; b=bush(out,x,y,r,np.clip(ref*1.0+[26,34,6],0,255),ref*[.86,.95,.98])
    m=(rest&hole)[...,None]; out=np.where(m,b,out)
s0=np.stack([nd.gaussian_filter(out[...,k],1.3) for k in range(3)],-1); out=np.where((rest&hole)[...,None],s0,out)
reg=(C>.5)&lft; ext=nd.binary_dilation(reg,iterations=2)&lft; c=flood(paint,ext,know&nd.binary_erosion(reg,iterations=1)); m=(C*lft*hole)[...,None]; out=out*(1-m)+c*m
yy,xx=np.mgrid[0:HH,0:WW]*S
edge=np.interp(xx,[0,130,250,330,345],[1500,1452,1418,1372,1318]); t=np.clip((edge-yy)/95,0,1); t=t*t*(3-2*t)
far=np.clip((xx-40)/320,0,1)[...,None]
t=t[...,None]; dk=np.array([70,128,40.]); lt=np.array([160,196,62.])*(1-far)+np.array([112,172,74.])*far
gr=dk*(1-t)+lt*t; ga=nd.gaussian_filter(G,1.2)*np.clip((yy-1215)/50,0,1)
q=(G>.3)&lft; gr=gr+flood(paint-gr,q,know&(G>.95)&lft)*q[...,None]; m=(ga*lft*hole)[...,None]; out=out*(1-m)+gr*m
# grass blades on the lit edge, and streaks down the cliff
gl=[]; 
for i in range(0):
    t=rnd.rand(); e=np.array(grassTop[5:9],float); s=t*(len(e)-1); k=int(s); p=e[k]+(e[min(k+1,len(e)-1)]-e[k])*(s-k); p=p+[rnd.uniform(-14,4),rnd.uniform(-2,16)]; h=rnd.uniform(8,18); gl.append([(p[0],p[1]),(p[0]+rnd.uniform(-5,5),p[1]-h)])
m=hole&lft&~slab&~mill
g1=lines(out,gl[::2],(150,196,48),3,.4); g1=lines(g1,gl[1::2],(74,142,40),3,.35); out=np.where(m[...,None],g1,out)
st=[[(x,1430+rnd.uniform(0,30)),(x+rnd.uniform(-6,6),1520+rnd.uniform(0,60))] for x in rnd.uniform(20,300,26)]
g1=lines(out,st,(70,44,32),6,.28); out=np.where((m&(C>.5)&(G<.3))[...,None],g1,out)
# right garden: grass and the path
rt=np.zeros((HH,WW),bool); rt[285:,280:]=1
path=poly([(1140,1282),(1205,1226),(1440,1303),(1440,1440),(1385,1432),(1290,1378),(1140,1345)])
hill=poly([(1100,1262),(1180,1196),(1300,1130),(1440,1050),(1440,1720),(1100,1720)])
hz=rt&~mill&(hill<.5); c=flood(paint,hz,bgk); out[hz]=c[hz]
grass=rt&~mill&(hill>.5); below=grass&(path<.5)
up=below&(np.mgrid[0:HH,0:WW][0]*S<1290); lo=below&~up
cl=poly([(1290,1528),(1440,1560),(1440,1720),(1290,1720)])>.5
for reg in (up,lo&~cl,lo&cl,grass&(path>.5)):
    c=flood(paint,reg,bgk&nd.binary_erosion(reg,iterations=1)); m=reg&hole; out[m]=c[m]
m=hole&rt&~mill; s=nd.gaussian_filter(out,(.8,.8,0)); out=np.where(m[...,None],s,out)
# --- the wall, panel by panel
b1=lambda y:(603-(y-955)*76/545, 643-(y-955)*75/555); b2=lambda y:(823+(y-950)*15/580,861+(y-950)*21/580); b3=lambda y:(1018+(y-935)*77/575,1049+(y-935)*89/575)
def strip(l,r): return poly([(l(900),900),(r(900),900),(r(1720),1720),(l(1720),1720)])
edges=[(EL,lambda y:b1(y)[0]),(lambda y:b1(y)[1],lambda y:b2(y)[0]),(lambda y:b2(y)[1],lambda y:b3(y)[0]),(lambda y:b3(y)[1],ER)]
yy,xx=np.mgrid[0:HH,0:WW]*S
floor=1520; wall=paint.copy()
belowlip=yy>np.interp(xx,*zip(*lip))+8
railL=np.interp(xx,[345,486,560,816,1070,1146,1290],[1400,1330,1500,1545,1500,1330,1400])
for l,r in edges:
    reg=(strip(l,r)>.5); ok=know&nd.binary_erosion(reg,iterations=1)&belowlip&(yy<1500)
    big=nd.binary_dilation(reg,iterations=1)&(yy>880)&(yy<1620); c=flood(paint,big,ok); wall[big]=c[big]
bl=[]
for y in (1012,1062,1112,1162,1212,1262,1312,1362,1416,1472): bl.append([(b2(y)[1],y+6),(960,y+2),(b3(y)[0],y-8)])
for i,y in enumerate((962,1012,1062,1112,1162,1212,1262,1312,1362,1416)): 
    for x in (935+(i%2)*38,1010+(i%2)*34): bl.append([(x,y+3),(x+3,y+52)])
wall=lines(wall,[[(x+1,y+4) for x,y in q] for q in bl],(190,172,176),4,.16); wall=lines(wall,bl,(88,68,82),5,.42)
def beam(f,known):
    """A beam's colours, read across it where it shows and carried along its length."""
    N=28; R=np.zeros((HH,N,3)); K=np.zeros((HH,N),bool)
    for j in range(HH):
        a,b=f(j*S); x=(a+(b-a)*(np.arange(N)+.5)/N)/S
        for k in range(3): R[j,:,k]=np.interp(x,np.arange(WW),paint[j,:,k])
        K[j]=known[j][np.clip(x.round().astype(int),0,WW-1)]
    R=nd.uniform_filter1d(R,3,axis=0)
    for u in range(N):
        js=np.nonzero(K[:,u])[0]
        for k in range(3): R[:,u,k]=np.interp(np.arange(HH),js,nd.uniform_filter1d(R[js,u,k],7))
    o=np.zeros((HH*S,WW*S,4),np.float32)
    for j in range(230*S,1640):
        a,b=f(j); x=np.arange(int(a),int(b)+1); u=np.clip((x-a)/(b-a)*N-.5,0,N-1)
        for k in range(3): o[j,x,k]=np.interp(u,np.arange(N),R[j//S,:,k])
        o[j,x,3]=1
    o=o.reshape(HH,S,WW,S,4).mean((1,3)); return o[...,:3]/np.maximum(o[...,3:],1e-3),o[...,3]
kb=know&(yy<1500)&(yy>975)
for f in (b1,b2,b3):
    col,a=beam(f,kb); sh=nd.shift(a,(0,1.5)); wall=wall*(1-.18*np.clip(sh-a,0,1)[...,None]); wall=layer(wall,a,col)
pan=strip(lambda y:b3(y)[1],ER)*np.clip((yy-1150)/260,0,1)*.16; wall=wall*(1-pan[...,None]*np.array([1,1,.9]))
shade=np.clip(1-(yy-np.interp(xx,*zip(*lip)))/46,0,1)*.10; wall=wall*(1-shade[...,None])
m=(B*nd.gaussian_filter(hole.astype(np.float32),.6))[...,None]; out=out*(1-m)+wall*m
# --- the railing's far end is the near end turned round
mir=nd.map_coordinates
def flip(a): return np.stack([nd.map_coordinates(a[...,k],[np.mgrid[0:HH,0:WW][0],2*axis/S-np.mgrid[0:HH,0:WW][1]],order=1,mode='nearest') for k in range(3)],-1)
M=flip(paint)
bar=np.asarray(Image.open('/tmp/q/rail.png').convert('L'),np.float32)/255 if len(sys.argv)>1 else None
xm=2*axis-xx; front=np.interp(xm,[342,372,420,486,560,640],[1392,1440,1478,1500,1512,1518])
wood=(M[...,0]>M[...,1]*1.12)&(M[...,1]>M[...,2]*1.05)&(yy>np.interp(xm,[344,372,420,486],[1390,1364,1338,1322]))&(xm<EL(yy)-2)&(xm>343)
wood=nd.binary_opening(wood,np.ones((2,2)))|((yy>front-2)&(xm<600)&(xm>np.interp(yy,[1392,1500,1560,1640],[345,343,350,400])))
w=np.clip((nd.gaussian_filter(nd.median_filter((wood&(xx>axis+300)).astype(np.float32),5),1.1)-.5)*1.6+.5,0,1); 
lum=lambda a: np.log(np.stack([nd.gaussian_filter(a[...,k],2) for k in range(3)],-1)+8)
rr=nd.binary_dilation(wood&(xx>1040),iterations=2)&(yy<1660); ok=rr&wood&~g(1)&(yy>1490); q=np.where(ok[...,None],np.clip(lum(paint)-lum(M),-.9,.1),0)
gain=np.exp(np.where(rr[...,None],flood(q,rr,ok),0)); gain=np.stack([nd.gaussian_filter(gain[...,k],1.5) for k in range(3)],-1)
thinr=np.clip(nd.gaussian_filter(g(2).astype(float),.7)*1.25,0,1); w=w*np.where(yy>1480,thinr,hole); hole2=yy>1480; out=np.where((hole&(yy>1480)&(xx>1040)&(xx<1290)&~g(2))[...,None],paint,out); m=w[...,None]; far_=M*gain; t_=np.clip((yy-1440)/110,0,1)[...,None]*.75; far_=far_*(1-t_)+far_.mean(-1,keepdims=True)/88*np.array([92,48,52.])*t_; out=out*(1-m)+far_*m
# --- the roof
R=D>.5; tiles=poly([*roofL[::1],(800,520),(860,520),*roofR,*quad((1152,842),(830,907),(503,838))])>.5
lp=R&~tiles
clean=np.stack([nd.grey_closing(paint[...,k],5) for k in range(3)],-1)
roof=paint.copy()
for reg in (tiles,lp):
    q=reg&know&nd.binary_erosion(reg,iterations=1); F=lambda m_:np.c_[np.ones(m_.sum()),xx[m_]/800,yy[m_]/800,(xx[m_]/800)**2,(xx*yy)[m_]/640000,(yy[m_]/800)**2]
    fit=np.linalg.lstsq(F(q),clean[q],rcond=None)[0]; base=np.zeros_like(clean); base[reg]=F(reg)@fit; res=clean-base
    c=base+flood(res,reg,q); c=np.stack([nd.gaussian_filter(np.where(reg,c[...,k],0),2)/np.maximum(nd.gaussian_filter(reg.astype(float),2),1e-3) for k in range(3)],-1); roof[reg]=c[reg]
rows=[((742,560),(830,568),(935,560)),((690,607),(830,630),(995,610)),((637,650),(830,688),(1048,665)),((595,703),(830,750),(1080,712)),((553,757),(830,803),(1105,752)),((525,800),(830,857),(1132,800)),((503,838),(830,907),(1152,842))]
rl=[quad(*r) for r in rows]; arr=[np.array(q) for q in rl]; ml=[]
half=lambda y:np.interp(y,[520,560,607,655,707,757,800,840],[30,96,152,205,243,276,303,324])
for i in range(len(rows)-1):
    st_=(36,28,22,18,15,15)[i]
    for th in np.arange(-90+st_/2*(1+i%2),89,st_):
        s=np.sin(np.radians(th)); p=[]
        for q in (arr[i],arr[i+1]):
            x=830+s*(q[-1,0]-q[0,0])/2; p.append((x,np.interp(x,q[:,0],q[:,1])))
        ml.append(p)
# every tile has its own shade, a lit top and a shadow at its foot, as the painted ones do
tone=np.zeros((HH*2,WW*2),np.float32)
for i in range(len(rows)-1):
    st_=(36,28,22,18,15,15)[i]; k0=[m for m in ml if abs(m[0][1]-np.interp(m[0][0],arr[i][:,0],arr[i][:,1]))<.5 and abs(m[1][1]-np.interp(m[1][0],arr[i+1][:,0],arr[i+1][:,1]))<.5]
    k0=[((arr[i][0,0],arr[i][0,1]),(arr[i+1][0,0],arr[i+1][0,1]))]+k0+[((arr[i][-1,0],arr[i][-1,1]),(arr[i+1][-1,0],arr[i+1][-1,1]))]
    for (a0,a1),(b0,b1_) in zip(k0[:-1],k0[1:]):
        im=Image.new('L',(WW*2,HH*2)); ImageDraw.Draw(im).polygon([tuple(np.array(p)/2) for p in (a0,b0,b1_,a1)],fill=255); q=np.asarray(im)>0
        ys=np.nonzero(q.any(1))[0]
        if not len(ys): continue
        v=(np.mgrid[0:HH*2,0:WW*2][0]-ys[0])/max(len(ys)-1,1); tone[q]=(rnd.uniform(-.075,.075)+.10*np.clip(.45-v,0,1)-.34*np.clip(v-.66,0,1))[q]
tone=nd.gaussian_filter(tone,1.1).reshape(HH,2,WW,2).mean((1,3))
roof=roof*(1+tone[...,None])
rl=[[(x,y+rnd.uniform(-2.2,2.2)) for x,y in q[::3]]+[q[-1]] for q in rl]; ml=[[(x+rnd.uniform(-2,2),y) for x,y in q] for q in ml]
lit=lines(roof,[[(x,y+6) for x,y in q] for q in rl[:-1]],(255,206,190),5,.16)
dark=lines(lit,rl,(58,22,44),6,.62); roof=lines(dark,ml,(66,26,48),5,.5)
sm=np.stack([nd.gaussian_filter(roof[...,k],.55) for k in range(3)],-1); roof=np.where((tiles)[...,None],sm,roof)
allt=np.clip(nd.gaussian_filter(nd.binary_erosion(R&(yy>545),iterations=2).astype(np.float32),1.2)*1.1,0,1)
m=np.maximum(D*nd.gaussian_filter(hole.astype(np.float32),.6),allt)[...,None]; out=out*(1-m)+roof*m
# a soft dark lower edge under the roof
und=lines(out,[[(x,y+1) for x,y in lip]],(52,22,34),6,.6); m=hole&(np.maximum(D,B)>.3); out=np.where(m[...,None],und,out)
full=painting('town'); soft=np.maximum(np.where(g(1),1,nd.gaussian_filter(g(3).astype(np.float32),.7)*thin),allt)[...,None]; keep=out*soft+paint*(1-soft)
Image.fromarray(np.clip(keep,0,255).astype(np.uint8)).resize((1440,1720),3).save('x.png'); np.save('mill.npy',keep); Image.fromarray(np.clip(keep,0,255).astype(np.uint8)).save('m1.png')
